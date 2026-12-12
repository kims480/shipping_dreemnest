import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, Modal, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Button, Text, TextField, palette, useTheme } from "@dreem-nest/shared-ui";
import { backendApi, isOpen, nextStage, slaState, staffApi, type ApiWorkOrder } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { useAppData } from "@/data";
import { slaLabel } from "@/sla";
import { StageList } from "@/StageList";
import { ActionButton, Avatar, InfoRow, Panel, Pill, type Tone } from "@/ui";

type Satisfaction = "satisfied" | "not_satisfied";
const SLA_TONE: Record<string, Tone> = { ON_TRACK: "green", AT_RISK: "amber", BREACHED: "red" };

/** Work-order detail for staff and drivers: customer, actions, driver, timeline and delivery sign-off. */
export default function OrderDetail(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { token, user } = useSession();
  const { orders, drivers, upsertOrder } = useAppData();
  const isDriver = user?.role === "driver";

  const [wo, setWo] = useState<ApiWorkOrder | null>(() => orders.find((o) => o.id === id) ?? null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<"advance" | "assign" | "signoff" | null>(null);
  const [picker, setPicker] = useState(false);
  const [receivedBy, setReceivedBy] = useState("");
  const [satisfaction, setSatisfaction] = useState<Satisfaction>("satisfied");
  const [remarks, setRemarks] = useState("");

  const load = useCallback(async () => {
    if (!token || !id) return;
    try {
      const fresh = await backendApi.workOrder(token, id);
      setWo(fresh);
      upsertOrder(fresh);
      setReceivedBy((prev) => prev || fresh.endCustomer.fullName);
      setError(false);
    } catch {
      setError(true);
    }
  }, [token, id, upsertOrder]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = (next: ApiWorkOrder) => {
    setWo(next);
    upsertOrder(next);
  };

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

  const back = (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} hitSlop={10} style={{ padding: 4 }}>
      <Ionicons name={i18n.dir() === "rtl" ? "arrow-forward" : "arrow-back"} size={24} color="#fff" />
    </Pressable>
  );

  if (!wo || !token) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.primary }} edges={["top"]}>
        <View style={{ padding: 16 }}>{back}</View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: theme.colors.background }}>
          {error ? (
            <>
              <Text variant="body">{t("live.loadError")}</Text>
              <Button label={t("live.retry")} variant="outline" onPress={() => void load()} />
            </>
          ) : (
            <ActivityIndicator color={theme.colors.primary} size="large" />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const open = isOpen(wo);
  const upcoming = nextStage(wo);
  const driver = drivers.find((d) => d.id === wo.assignedDriverId);
  const phone = wo.endCustomer.phone.replace(/[^\d+]/g, "");
  const address = [wo.deliveryAddress.addressLine, wo.deliveryAddress.city].filter(Boolean).join(", ");
  const mapsUrl =
    wo.deliveryAddress.lat != null && wo.deliveryAddress.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${wo.deliveryAddress.lat},${wo.deliveryAddress.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const dateFmt = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  const assign = (driverId: string | null) =>
    run(
      "assign",
      async () => {
        const updated = await staffApi.assignDriver(token, wo.id, driverId);
        update({ ...wo, assignedDriverId: updated.assignedDriverId ?? driverId });
        setPicker(false);
      },
      "live.advanceError"
    );

  const advance = () => run("advance", async () => update(await backendApi.advanceStage(token, wo.id)), "live.advanceError");

  const signOff = () =>
    run(
      "signoff",
      async () => {
        await backendApi.confirmDelivery(token, {
          workOrderId: wo.id,
          signedByName: receivedBy.trim() || wo.endCustomer.fullName,
          satisfactionAnswers: { overall: satisfaction },
          remarks: remarks.trim() || undefined,
        });
        update(nextStage(wo) === null ? await backendApi.advanceStage(token, wo.id) : wo);
        Alert.alert(t("live.signOffDone"));
      },
      "live.signOffError"
    );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.primary }} edges={["top"]}>
      <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 18, gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {back}
          <Text variant="h1" color="#fff" style={{ flex: 1 }}>
            {wo.reference}
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Pill label={t(wo.type === "return" ? "woType.RETURN" : "woType.NEW")} tone={wo.type === "return" ? "green" : "purple"} />
          {open ? (
            <Pill label={slaLabel(wo, t)} tone={SLA_TONE[slaState(wo)]} icon="time-outline" />
          ) : (
            <Pill label={t(`status.${wo.status}`)} tone={wo.status === "delivered" ? "green" : "gray"} />
          )}
          {wo.currentStage ? <Pill label={t(`stage.${wo.currentStage}`)} tone="blue" icon="git-commit-outline" /> : null}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load().finally(() => setRefreshing(false));
            }}
            colors={[theme.colors.primary]}
          />
        }
      >
        <Panel title={t("ui.customer")}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Avatar name={wo.endCustomer.fullName} tone="blue" />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{wo.endCustomer.fullName}</Text>
              <Text variant="caption" color={theme.colors.textSecondary}>
                {wo.endCustomer.phone}
              </Text>
            </View>
          </View>
          {address ? (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Ionicons name="location-outline" size={16} color={theme.colors.textSecondary} />
              <Text variant="caption" style={{ flex: 1 }}>
                {address}
              </Text>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <ActionButton icon="call-outline" label={t("live.call")} onPress={() => void Linking.openURL(`tel:${phone}`)} />
            <ActionButton icon="logo-whatsapp" label={t("ui.whatsapp")} tone="green" onPress={() => void Linking.openURL(`https://wa.me/${phone.replace(/^\+/, "")}`)} />
            <ActionButton icon="navigate-outline" label={t("ui.navigate")} tone="blue" onPress={() => void Linking.openURL(mapsUrl)} />
          </View>
        </Panel>

        {!isDriver ? (
          <Panel title={t("live.driverLabel")} action={open ? (driver ? t("ui.change") : t("ui.assignDriver")) : undefined} onAction={() => setPicker(true)}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              {driver ? <Avatar name={driver.fullName} size={36} tone="green" /> : <Ionicons name="alert-circle-outline" size={28} color={palette.warning} />}
              <Text variant="body" style={{ flex: 1 }}>
                {driver ? driver.fullName : t("live.unassigned")}
              </Text>
              {busy === "assign" ? <ActivityIndicator color={theme.colors.primary} /> : null}
            </View>
          </Panel>
        ) : null}

        <Panel title={t("ui.timeline")}>
          <StageList stages={wo.stages} currentStage={wo.currentStage} />
          {open && upcoming ? (
            <Button
              label={t("live.advanceTo", { stage: t(`stage.${upcoming}`) })}
              onPress={() =>
                Alert.alert(t("live.advanceTo", { stage: t(`stage.${upcoming}`) }), wo.reference, [
                  { text: t("ui.close"), style: "cancel" },
                  { text: t("ui.confirm"), onPress: () => void advance() },
                ])
              }
              loading={busy === "advance"}
              disabled={busy !== null}
            />
          ) : null}
        </Panel>

        <Panel title={t("ui.details")}>
          <InfoRow icon="storefront-outline" label={t("live.merchant")} value={wo.merchantName} />
          {wo.sourceChannel ? <InfoRow icon="link-outline" label={t("ui.source")} value={wo.sourceChannel === "salla" ? "Salla" : t("live.merchant")} /> : null}
          <InfoRow icon="alarm-outline" label={t("ui.deadline")} value={dateFmt.format(new Date(wo.slaDeadline))} />
          <InfoRow icon="calendar-outline" label={t("ui.created")} value={dateFmt.format(new Date(wo.createdAt))} />
        </Panel>

        {open ? (
          <Panel title={t("live.signOff")}>
            <TextField label={t("live.receivedBy")} value={receivedBy} onChangeText={setReceivedBy} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(["satisfied", "not_satisfied"] as Satisfaction[]).map((opt) => {
                const selected = satisfaction === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setSatisfaction(opt)}
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      gap: 6,
                      justifyContent: "center",
                      alignItems: "center",
                      borderRadius: 12,
                      borderWidth: 1.5,
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: selected ? theme.colors.primaryLight : theme.colors.surface,
                      paddingVertical: 12,
                    }}
                  >
                    <Ionicons name={opt === "satisfied" ? "happy-outline" : "sad-outline"} size={18} color={selected ? theme.colors.primary : theme.colors.textSecondary} />
                    <Text variant="caption" color={selected ? theme.colors.primary : theme.colors.textSecondary}>
                      {t(opt === "satisfied" ? "live.satisfied" : "live.notSatisfied")}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextField label={t("live.remarks")} value={remarks} onChangeText={setRemarks} multiline numberOfLines={3} style={{ minHeight: 70, textAlignVertical: "top" }} />
            <Button label={t("live.signOff")} variant="accent" onPress={() => void signOff()} loading={busy === "signoff"} disabled={busy !== null} />
          </Panel>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 12 }}>
            <Ionicons name="checkmark-circle" size={22} color={palette.success} />
            <Text variant="bodyStrong" color={palette.success}>
              {t("live.completed")}
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={picker} transparent animationType="slide" onRequestClose={() => setPicker(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)" }} onPress={() => setPicker(false)} />
        <View style={{ backgroundColor: theme.colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 6, maxHeight: "70%" }}>
          <Text variant="h2" style={{ marginBottom: 6 }}>
            {t("ui.chooseDriver")}
          </Text>
          <ScrollView contentContainerStyle={{ gap: 4 }}>
            {[{ id: null as string | null, fullName: t("live.unassigned") }, ...drivers].map((d) => {
              const selected = (wo.assignedDriverId ?? null) === d.id;
              return (
                <Pressable
                  key={d.id ?? "none"}
                  disabled={busy !== null}
                  onPress={() => void assign(d.id)}
                  style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: 12, backgroundColor: selected ? theme.colors.primaryLight : "transparent" }}
                >
                  {d.id ? <Avatar name={d.fullName} size={34} tone="green" /> : <Ionicons name="remove-circle-outline" size={30} color={palette.neutral400} />}
                  <Text variant="body" style={{ flex: 1 }}>
                    {d.fullName}
                  </Text>
                  {selected ? <Ionicons name="checkmark-circle" size={22} color={theme.colors.primary} /> : null}
                </Pressable>
              );
            })}
            {drivers.length === 0 ? (
              <Text variant="caption" color={theme.colors.textSecondary}>
                {t("ui.noDrivers")}
              </Text>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
