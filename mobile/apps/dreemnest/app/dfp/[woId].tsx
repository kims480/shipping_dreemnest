import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Card, ScreenLayout, SlaCountdownChip, Text, TextField, WorkOrderTypeChip, useTheme } from "@dreem-nest/shared-ui";
import { backendApi, isOpen, nextStage, slaState, staffApi, type ApiUser, type ApiWorkOrder } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { slaLabel } from "@/sla";
import { StageList } from "@/StageList";

type Satisfaction = "satisfied" | "not_satisfied";

/** DFP work-order detail: assign a driver, advance stages, and confirm delivery with the recipient. */
export default function DfpWorkOrderScreen(): React.JSX.Element {
  const { woId } = useLocalSearchParams<{ woId: string }>();
  const { t } = useTranslation();
  const theme = useTheme();
  const { token } = useSession();
  const [wo, setWo] = useState<ApiWorkOrder | null>(null);
  const [drivers, setDrivers] = useState<ApiUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"advance" | "assign" | "signoff" | null>(null);
  const [receivedBy, setReceivedBy] = useState("");
  const [satisfaction, setSatisfaction] = useState<Satisfaction>("satisfied");
  const [remarks, setRemarks] = useState("");

  const load = useCallback(async () => {
    if (!token || !woId) return;
    try {
      const [order, d] = await Promise.all([backendApi.workOrder(token, woId), staffApi.drivers(token).catch(() => [])]);
      setWo(order);
      setDrivers(d);
      setReceivedBy((prev) => prev || order.endCustomer.fullName);
      setError(null);
    } catch {
      setError(t("live.loadError"));
    }
  }, [token, woId, t]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  async function run(kind: "advance" | "assign" | "signoff", fn: () => Promise<void>, failKey: string): Promise<void> {
    setBusy(kind);
    try {
      await fn();
    } catch {
      Alert.alert(t(failKey));
    } finally {
      setBusy(null);
    }
  }

  if (!wo || !token) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: theme.colors.background }}>
        {error ? (
          <>
            <Text variant="body">{error}</Text>
            <Button label={t("live.retry")} variant="outline" onPress={() => void load()} />
          </>
        ) : (
          <ActivityIndicator color={theme.colors.primary} size="large" />
        )}
      </View>
    );
  }

  const open = isOpen(wo);
  const upcoming = nextStage(wo);

  const assign = (driverId: string | null) =>
    run("assign", async () => {
      const updated = await staffApi.assignDriver(token, wo.id, driverId);
      setWo({ ...wo, assignedDriverId: updated.assignedDriverId ?? driverId });
    }, "live.advanceError");

  const advance = () =>
    run("advance", async () => setWo(await backendApi.advanceStage(token, wo.id)), "live.advanceError");

  const signOff = () =>
    run("signoff", async () => {
      await backendApi.confirmDelivery(token, {
        workOrderId: wo.id,
        signedByName: receivedBy.trim() || wo.endCustomer.fullName,
        satisfactionAnswers: { overall: satisfaction },
        remarks: remarks.trim() || undefined,
      });
      // Confirming at the last leg closes the work order.
      const fresh = nextStage(wo) === null ? await backendApi.advanceStage(token, wo.id) : wo;
      setWo(fresh);
      Alert.alert(t("live.signOffDone"));
    }, "live.signOffError");

  return (
    <ScreenLayout header={{ title: wo.reference, subtitle: `${t("live.merchant")}: ${wo.merchantName}` }}>
      <Card style={{ gap: theme.spacing.sm }}>
        <View style={{ flexDirection: "row", gap: theme.spacing.sm, flexWrap: "wrap" }}>
          <WorkOrderTypeChip type={wo.type === "return" ? "RETURN" : "NEW"} label={t(wo.type === "return" ? "woType.RETURN" : "woType.NEW")} />
          {open ? <SlaCountdownChip state={slaState(wo)} countdownLabel={slaLabel(wo, t)} /> : null}
        </View>
        <Text variant="bodyStrong">{wo.endCustomer.fullName}</Text>
        <Text variant="body" color={theme.colors.textSecondary}>
          {wo.deliveryAddress.addressLine}, {wo.deliveryAddress.city}
        </Text>
        <Button label={t("live.call")} variant="outline" onPress={() => void Linking.openURL(`tel:${wo.endCustomer.phone}`)} />
      </Card>

      <Card style={{ gap: theme.spacing.sm }}>
        <Text variant="bodyStrong">{t("live.driverLabel")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.sm }}>
          {[{ id: null as string | null, fullName: t("live.unassigned") }, ...drivers].map((d) => {
            const selected = (wo.assignedDriverId ?? null) === d.id;
            return (
              <Pressable
                key={d.id ?? "none"}
                disabled={!open || busy !== null}
                onPress={() => void assign(d.id)}
                style={{
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  borderRadius: 999,
                  borderWidth: 1.5,
                  borderColor: theme.colors.primary,
                  backgroundColor: selected ? theme.colors.primary : "transparent",
                  opacity: !open ? 0.5 : 1,
                }}
              >
                <Text variant="body" color={selected ? theme.colors.textOnPrimary : theme.colors.primary}>
                  {d.fullName}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={{ gap: theme.spacing.xs }}>
        <Text variant="bodyStrong">{t("live.progress")}</Text>
        <StageList stages={wo.stages} currentStage={wo.currentStage} />
        {open && upcoming ? (
          <Button
            label={t("live.advanceTo", { stage: t(`stage.${upcoming}`) })}
            variant="outline"
            onPress={() => void advance()}
            loading={busy === "advance"}
            disabled={busy !== null}
          />
        ) : null}
      </Card>

      {open ? (
        <Card style={{ gap: theme.spacing.md }}>
          <Text variant="bodyStrong">{t("live.signOff")}</Text>
          <TextField label={t("live.receivedBy")} value={receivedBy} onChangeText={setReceivedBy} />
          <View style={{ flexDirection: "row", gap: theme.spacing.sm }}>
            {(["satisfied", "not_satisfied"] as Satisfaction[]).map((opt) => {
              const selected = satisfaction === opt;
              return (
                <Pressable key={opt} onPress={() => setSatisfaction(opt)} style={{ flex: 1 }}>
                  <View
                    style={{
                      borderRadius: theme.radii.sm,
                      borderWidth: 1.5,
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: selected ? theme.colors.primaryLight : theme.colors.surface,
                      paddingVertical: theme.spacing.md,
                      alignItems: "center",
                    }}
                  >
                    <Text variant="bodyStrong" color={selected ? theme.colors.primary : theme.colors.textSecondary}>
                      {t(opt === "satisfied" ? "live.satisfied" : "live.notSatisfied")}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <TextField
            label={t("live.remarks")}
            value={remarks}
            onChangeText={setRemarks}
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, textAlignVertical: "top" }}
          />
          <Button label={t("live.signOff")} onPress={() => void signOff()} loading={busy === "signoff"} disabled={busy !== null} />
        </Card>
      ) : (
        <Text variant="bodyStrong" color={theme.colors.primary} style={{ textAlign: "center" }}>
          {t("live.completed")}
        </Text>
      )}
    </ScreenLayout>
  );
}
