import { useMemo } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Text, palette, useTheme } from "@dreem-nest/shared-ui";
import { isOpen, slaState } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { isToday, sortOrders, useAppData } from "@/data";
import { Avatar, BarRow, Empty, Kpi, Panel, Screen } from "@/ui";
import { OrderCard } from "@/OrderCard";

const STAGE_ORDER = [
  "wo_created",
  "pickup_from_store",
  "pickup_from_customer",
  "warehouse_inbound",
  "warehouse_outbound",
  "out_for_delivery",
  "out_for_delivery_to_store",
] as const;

/** Executive dashboard: live KPIs, SLA, pipeline, zones, 7-day trend and what needs attention. */
export default function Dashboard(): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { user } = useSession();
  const { orders, drivers, analytics, loading, refreshing, refresh, lastLoaded, error } = useAppData();

  const s = useMemo(() => {
    const open = orders.filter(isOpen);
    const late = open.filter((o) => slaState(o) === "BREACHED");
    const atRisk = open.filter((o) => slaState(o) === "AT_RISK");
    const unassigned = open.filter((o) => !o.assignedDriverId);
    const deliveredToday = orders.filter((o) => o.status === "delivered" && isToday(o.updatedAt)).length;
    const byStage = STAGE_ORDER.map((st) => ({ stage: st, n: open.filter((o) => o.currentStage === st).length })).filter((x) => x.n > 0);
    const attention = sortOrders([...late, ...atRisk.filter((o) => !late.includes(o)), ...unassigned.filter((o) => !late.includes(o) && !atRisk.includes(o))]).slice(0, 4);
    return { open, late, atRisk, unassigned, deliveredToday, byStage, attention };
  }, [orders]);

  const sla = analytics ? Math.round(analytics.overview.slaComplianceRate) : null;
  const trend = analytics?.volumeTrend.slice(-7) ?? [];
  const trendMax = Math.max(1, ...trend.map((d) => d.count));
  const openProblems = analytics ? Object.entries(analytics.problemAnalytics.byStatus).filter(([k]) => k !== "resolved" && k !== "closed").reduce((a, [, v]) => a + v, 0) : 0;
  const timeFmt = new Intl.DateTimeFormat(i18n.language, { hour: "2-digit", minute: "2-digit" });
  const dateFmt = new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" });
  const dayFmt = new Intl.DateTimeFormat(i18n.language, { weekday: "narrow" });

  return (
    <Screen
      title={t("ui.greeting", { name: user?.fullName.split(" ")[0] ?? "" })}
      subtitle={`${t(`role.${user?.role ?? "admin"}`)} · ${dateFmt.format(new Date())}`}
      right={<Avatar name={user?.fullName ?? ""} tone="purple" />}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <>
          {error ? (
            <Text variant="caption" color={palette.danger}>
              {t("live.loadError")}
            </Text>
          ) : null}

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <Kpi icon="cube-outline" value={s.open.length} label={t("ui.kpiOpen")} tone="purple" onPress={() => router.push({ pathname: "/orders", params: { f: "open" } })} />
            <Kpi icon="alarm-outline" value={s.late.length} label={t("ui.kpiLate")} tone="red" onPress={() => router.push({ pathname: "/orders", params: { f: "late" } })} />
            <Kpi icon="warning-outline" value={s.atRisk.length} label={t("ui.kpiAtRisk")} tone="amber" onPress={() => router.push({ pathname: "/orders", params: { f: "atRisk" } })} />
            <Kpi icon="checkmark-done-outline" value={analytics?.overview.deliveredToday ?? s.deliveredToday} label={t("ui.kpiDeliveredToday")} tone="green" onPress={() => router.push({ pathname: "/orders", params: { f: "delivered" } })} />
            <Kpi icon="person-add-outline" value={s.unassigned.length} label={t("ui.kpiUnassigned")} tone="blue" onPress={() => router.push({ pathname: "/orders", params: { f: "unassigned" } })} />
            <Kpi icon="chatbubble-ellipses-outline" value={openProblems} label={t("ui.kpiProblems")} tone="gray" />
          </View>

          {analytics ? (
            <Panel title={t("ui.slaCompliance")}>
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12 }}>
                <Text variant="display" color={sla !== null && sla < 80 ? palette.danger : palette.success}>
                  {sla}%
                </Text>
                <View style={{ flex: 1, gap: 2, paddingBottom: 6 }}>
                  <Text variant="caption" color={theme.colors.textSecondary}>
                    {t("ui.avgCompletion")}: {analytics.overview.avgCompletionHours != null ? t("ui.hours", { n: analytics.overview.avgCompletionHours.toFixed(1) }) : "—"}
                  </Text>
                  <Text variant="caption" color={theme.colors.textSecondary}>
                    {t("ui.deliveredWeek")}: {analytics.overview.deliveredThisWeek}
                  </Text>
                </View>
              </View>
              <View style={{ height: 10, borderRadius: 5, backgroundColor: palette.dangerTint, overflow: "hidden" }}>
                <View style={{ width: `${sla ?? 0}%`, height: 10, backgroundColor: palette.success }} />
              </View>
            </Panel>
          ) : null}

          <Panel title={t("ui.needsAttention")} action={t("ui.seeAll")} onAction={() => router.push({ pathname: "/orders", params: { f: "open" } })}>
            {s.attention.length === 0 ? (
              <Empty icon="checkmark-circle-outline" text={t("ui.allClear")} />
            ) : (
              <View style={{ gap: 8 }}>
                {s.attention.map((o) => (
                  <OrderCard key={o.id} wo={o} drivers={drivers} onPress={() => router.push(`/order/${o.id}`)} />
                ))}
              </View>
            )}
          </Panel>

          <Panel title={t("ui.pipeline")}>
            {s.byStage.length === 0 ? (
              <Text variant="caption" color={theme.colors.textSecondary}>
                {t("live.noQueue")}
              </Text>
            ) : (
              s.byStage.map((x) => <BarRow key={x.stage} label={t(`stage.${x.stage}`)} value={x.n} max={Math.max(...s.byStage.map((b) => b.n))} />)
            )}
          </Panel>

          {trend.length > 0 ? (
            <Panel title={t("ui.last7Days")}>
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, height: 110 }}>
                {trend.map((d) => (
                  <View key={d.date} style={{ flex: 1, alignItems: "center", gap: 4 }}>
                    <Text variant="micro" color={theme.colors.textSecondary}>
                      {d.count}
                    </Text>
                    <View style={{ width: "70%", height: Math.max(4, (d.count / trendMax) * 70), borderRadius: 4, backgroundColor: palette.purple100, justifyContent: "flex-end", overflow: "hidden" }}>
                      <View style={{ height: d.count ? (d.delivered / d.count) * Math.max(4, (d.count / trendMax) * 70) : 0, backgroundColor: theme.colors.primary }} />
                    </View>
                    <Text variant="micro" color={theme.colors.textSecondary}>
                      {dayFmt.format(new Date(d.date))}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 14 }}>
                <Legend color={palette.purple100} label={t("ui.created")} />
                <Legend color={theme.colors.primary} label={t("ui.delivered")} />
              </View>
            </Panel>
          ) : null}

          {analytics && analytics.zonePerformance.length > 0 ? (
            <Panel title={t("ui.zones")}>
              {analytics.zonePerformance.map((z) => {
                const rate = Math.round(z.slaBreachRate);
                return (
                  <BarRow
                    key={z.zoneId}
                    label={`${z.zoneName} · ${t("ui.zoneOrders", { n: z.woCount })}`}
                    value={z.woCount}
                    max={Math.max(...analytics.zonePerformance.map((x) => x.woCount))}
                    tone={rate > 20 ? "red" : rate > 0 ? "amber" : "green"}
                    suffix={t("ui.lateRate", { n: rate })}
                  />
                );
              })}
            </Panel>
          ) : null}

          {lastLoaded ? (
            <Text variant="micro" color={theme.colors.textSecondary} style={{ textAlign: "center" }}>
              {t("ui.updatedAt", { time: timeFmt.format(lastLoaded) })}
            </Text>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function Legend({ color, label }: { color: string; label: string }): React.JSX.Element {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />
      <Text variant="micro" color={theme.colors.textSecondary}>
        {label}
      </Text>
    </View>
  );
}
