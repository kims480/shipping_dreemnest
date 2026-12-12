import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Card, ScreenLayout, SlaCountdownChip, Text, WorkOrderTypeChip, useTheme } from "@dreem-nest/shared-ui";
import { backendApi, isOpen, nextStage, orderedStages, slaState, type ApiWorkOrder } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { slaLabel } from "@/sla";

function mapsUrl(wo: ApiWorkOrder): string {
  const a = wo.deliveryAddress;
  if (a.lat != null && a.lng != null) {
    return Platform.OS === "ios"
      ? `http://maps.apple.com/?daddr=${a.lat},${a.lng}`
      : `geo:${a.lat},${a.lng}?q=${a.lat},${a.lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.addressLine}, ${a.city}`)}`;
}

/** Live job detail: recipient, address, stage progress, and "advance to next stage". */
export default function JobDetailScreen(): React.JSX.Element {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const { t } = useTranslation();
  const theme = useTheme();
  const { token } = useSession();
  const [job, setJob] = useState<ApiWorkOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token || !jobId) return;
    try {
      setJob(await backendApi.workOrder(token, jobId));
      setError(null);
    } catch {
      setError(t("live.loadError"));
    }
  }, [token, jobId, t]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  async function advance(): Promise<void> {
    if (!token || !job) return;
    setBusy(true);
    try {
      setJob(await backendApi.advanceStage(token, job.id));
    } catch {
      Alert.alert(t("live.advanceError"));
    } finally {
      setBusy(false);
    }
  }

  if (!job) {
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

  const upcoming = nextStage(job);
  const stages = orderedStages(job);
  const open = isOpen(job);

  return (
    <ScreenLayout header={{ title: job.reference, subtitle: `${t("live.merchant")}: ${job.merchantName}` }}>
      <Card style={{ gap: theme.spacing.sm }}>
        <View style={{ flexDirection: "row", gap: theme.spacing.sm, flexWrap: "wrap" }}>
          <WorkOrderTypeChip type={job.type === "return" ? "RETURN" : "NEW"} label={t(job.type === "return" ? "woType.RETURN" : "woType.NEW")} />
          {open ? <SlaCountdownChip state={slaState(job)} countdownLabel={slaLabel(job, t)} /> : null}
        </View>
        <Text variant="caption" color={theme.colors.textSecondary}>
          {t("live.currentStage")}
        </Text>
        <Text variant="h2">{job.currentStage ? t(`stage.${job.currentStage}`) : "—"}</Text>
      </Card>

      <Card style={{ gap: theme.spacing.xs }}>
        <Text variant="bodyStrong">{t("live.recipient")}</Text>
        <Text variant="body">{job.endCustomer.fullName}</Text>
        <Text variant="body" color={theme.colors.textSecondary}>
          {job.endCustomer.phone}
        </Text>
        {job.endCustomer.preferredTimeWindow ? (
          <Text variant="caption" color={theme.colors.textSecondary}>
            {t("live.timeWindow", { window: job.endCustomer.preferredTimeWindow })}
          </Text>
        ) : null}
        <Button label={t("live.call")} variant="outline" onPress={() => void Linking.openURL(`tel:${job.endCustomer.phone}`)} />
      </Card>

      <Card style={{ gap: theme.spacing.xs }}>
        <Text variant="bodyStrong">{t("live.address")}</Text>
        <Text variant="body">{job.deliveryAddress.label}</Text>
        <Text variant="body" color={theme.colors.textSecondary}>
          {job.deliveryAddress.addressLine}, {job.deliveryAddress.city}
        </Text>
        <Button label={t("live.openMap")} variant="outline" onPress={() => void Linking.openURL(mapsUrl(job))} />
      </Card>

      <Card style={{ gap: theme.spacing.xs }}>
        <Text variant="bodyStrong">{t("live.progress")}</Text>
        {stages.map((s) => {
          const done = !!s.completedAt || (job.currentStage === "delivered" && s.name === "delivered");
          const current = s.name === job.currentStage && !done;
          return (
            <Text
              key={s.id}
              variant={current ? "bodyStrong" : "body"}
              color={done ? theme.colors.textSecondary : current ? theme.colors.primary : undefined}
            >
              {done ? "✓ " : current ? "● " : "○ "}
              {t(`stage.${s.name}`)}
            </Text>
          );
        })}
      </Card>

      {open ? (
        <Button
          label={upcoming ? t("live.advanceTo", { stage: t(`stage.${upcoming}`) }) : t("live.finish")}
          onPress={() => void advance()}
          loading={busy}
          disabled={busy}
        />
      ) : (
        <Text variant="bodyStrong" color={theme.colors.primary} style={{ textAlign: "center" }}>
          {t("live.completed")}
        </Text>
      )}
    </ScreenLayout>
  );
}
