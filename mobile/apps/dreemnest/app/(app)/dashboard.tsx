import { useMemo } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Text, palette } from "@dreem-nest/shared-ui";
import { isOpen, slaState } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { isToday, sortOrders, useAppData } from "@/data";
import { Avatar, BarRow, Empty, ErrorNote, HeaderButton, Panel, Screen, Stat, ink } from "@/ui";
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

/** Executive dashboard: hero band, dense KPIs, attention list, pipeline, trend and zones. */
export default function Dashboard(): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const { user } = useSession();
  const { orders, drivers, problems, analytics, loading, refreshing, refresh, lastLoaded, error } = useAppData();

  const s = useMemo(() => {
    const open = orders.filter(isOpen);
    const late = open.filter((o) => slaState(o) === "BREACHED");
    const atRisk = open.filter((o) => slaState(o) === "AT_RISK");
    const unassigned = open.filter((o) => !o.assignedDriverId);
    const deliveredToday = orders.filter((o) => o.status === "delivered" && isToday(o.updatedAt)).length;
    const byStage = STAGE_ORDER.map((st) => ({ stage: st, n: open.filter((o) => o.currentStage === st).length })).filter((x) => x.n > 0);
    const seen = new Set<string>();
    const attention = sortOrders([...late, ...atRisk, ...unassigned]).filter((o) => (seen.has(o.id) ? false : (seen.add(o.id), true))).slice(0, 5);
    const busyDrivers = new Set(open.map((o) => o.assignedDriverId).filter(Boolean)).size;
    return { open, late, atRisk, unassigned, deliveredToday, byStage, attention, busyDrivers };
  }, [orders]);

  const openProblems = problems.filter((p) => p.status !== "resolved").length;
  const sla = analytics ? Math.round(analytics.overview.slaComplianceRate) : null;
  const trend = analytics?.volumeTrend.slice(-7) ?? [];
  const trendMax = Math.max(1, ...trend.map((d) => d.count));
  const timeFmt = new Intl.DateTimeFormat(i18n.language, { hour: "2-digit", minute: "2-digit" });
  const dateFmt = new Intl.DateTimeFormat(i18n.language, { weekday: "short", day: "numeric", month: "short" });
  const dayFmt = new Intl.DateTimeFormat(i18n.language, { weekday: "narrow" });
  const go = (f: string) => router.push({ pathname: "/orders", params: { f } });

  return (
    <Screen
      title={t("ui.greeting", { name: user?.fullName.split(" ")[0] ?? "" })}
      subtitle={`${t(`role.${user?.role ?? "admin"}`)} · ${dateFmt.format(new Date())}${lastLoaded ? ` · ${t("ui.updatedAt", { time: timeFmt.format(lastLoaded) })}` : ""}`}
      right={
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <HeaderButton icon="add" label={t("ui.newOrder")} onPress={() => router.push("/order/form")} />
          <Avatar name={user?.fullName ?? ""} size={36} t="lime" />
        </View>
      }
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      headerExtra={
        loading ? null : (
          <View style={{ flexDirection: "row", gap: 10, backgroundColor: ink.heroSoft, borderRadius: 14, padding: 12 }}>
            <View style={{ flex: 1.1, gap: 2 }}>
              <Text variant="micro" color={ink.heroMuted} style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.6 }}>
                {t("ui.liveOps")}
              </Text>
              <Text variant="display" color="#fff" style={{ fontSize: 34, lineHeight: 38 }}>
                {s.open.length}
              </Text>
              <Text variant="micro" color={ink.heroMuted} style={{ fontSize: 12, fontWeight: "500" }}>
                {t("ui.kpiOpen")} · {t("ui.driversBusy", { n: s.busyDrivers, total: drivers.length })}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: ink.heroLine }} />
            <View style={{ flex: 1, gap: 6, justifyContent: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
                <Text variant="h1" color={sla !== null && sla < 80 ? "#FF8A8A" : ink.lime} style={{ fontSize: 26, lineHeight: 30 }}>
                  {sla ?? "—"}
                  {sla !== null ? "%" : ""}
                </Text>
              </View>
              <Text variant="micro" color={ink.heroMuted} style={{ fontSize: 11.5, fontWeight: "500" }}>
                {t("ui.slaCompliance")}
              </Text>
              <View style={{ height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.14)", overflow: "hidden" }}>
                <View style={{ width: `${sla ?? 0}%`, height: 5, backgroundColor: ink.lime }} />
              </View>
              <Text variant="micro" color={ink.heroMuted} style={{ fontSize: 11, fontWeight: "500" }}>
                {t("ui.avgCompletion")}: {analytics?.overview.avgCompletionHours != null ? t("ui.hours", { n: analytics.overview.avgCompletionHours.toFixed(1) }) : "—"}
              </Text>
            </View>
          </View>
        )
      }
    >
      {loading ? (
        <ActivityIndicator color={palette.purple} size="large" style={{ marginTop: 40 }} />
      ) : (
        <>
          {error ? <ErrorNote text={t("live.loadError")} /> : null}

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Stat icon="alarm-outline" value={s.late.length} label={t("ui.kpiLate")} t="red" onPress={() => go("late")} />
            <Stat icon="warning-outline" value={s.atRisk.length} label={t("ui.kpiAtRisk")} t="amber" onPress={() => go("atRisk")} />
            <Stat icon="person-add-outline" value={s.unassigned.length} label={t("ui.kpiUnassigned")} t="blue" onPress={() => go("unassigned")} />
            <Stat
              icon="checkmark-done-outline"
              value={analytics?.overview.deliveredToday ?? s.deliveredToday}
              label={t("ui.kpiDeliveredToday")}
              t="green"
              hint={analytics ? `${t("ui.deliveredWeek")}: ${analytics.overview.deliveredThisWeek}` : undefined}
              onPress={() => go("delivered")}
            />
            <Stat icon="chatbubble-ellipses-outline" value={openProblems} label={t("ui.kpiProblems")} t="purple" onPress={() => router.push("/problems")} />
            <Stat icon="layers-outline" value={analytics?.overview.total ?? orders.length} label={t("ui.kpiTotal")} t="gray" onPress={() => go("all")} />
          </View>

          <Panel title={t("ui.needsAttention")} action={t("ui.seeAll")} onAction={() => go("open")}>
            {s.attention.length === 0 ? (
              <Empty icon="checkmark-circle-outline" text={t("ui.allClear")} />
            ) : (
              <View style={{ gap: 6 }}>
                {s.attention.map((o) => (
                  <OrderCard key={o.id} wo={o} drivers={drivers} onPress={() => router.push(`/order/${o.id}`)} />
                ))}
              </View>
            )}
          </Panel>

          <View style={{ flexDirection: "row", gap: 10, alignItems: "stretch" }}>
            <Panel title={t("ui.pipeline")} style={{ flex: 1 }}>
              {s.byStage.length === 0 ? (
                <Text variant="caption" color={ink.sub}>
                  {t("live.noQueue")}
                </Text>
              ) : (
                s.byStage.map((x) => <BarRow key={x.stage} label={t(`stage.${x.stage}`)} value={x.n} max={Math.max(...s.byStage.map((b) => b.n))} />)
              )}
            </Panel>
          </View>

          {trend.length > 0 ? (
            <Panel title={t("ui.last7Days")}>
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: 92 }}>
                {trend.map((d) => {
                  const h = Math.max(4, (d.count / trendMax) * 64);
                  return (
                    <View key={d.date} style={{ flex: 1, alignItems: "center", gap: 3 }}>
                      <Text variant="micro" color={ink.sub} style={{ fontSize: 10 }}>
                        {d.count}
                      </Text>
                      <View style={{ width: "62%", height: h, borderRadius: 4, backgroundColor: "#E4DAF0", justifyContent: "flex-end", overflow: "hidden" }}>
                        <View style={{ height: d.count ? (d.delivered / d.count) * h : 0, backgroundColor: palette.purple }} />
                        {d.breached ? <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, backgroundColor: "#C93A3A" }} /> : null}
                      </View>
                      <Text variant="micro" color={ink.faint} style={{ fontSize: 10 }}>
                        {dayFmt.format(new Date(d.date))}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Legend color="#E4DAF0" label={t("ui.created")} />
                <Legend color={palette.purple} label={t("ui.delivered")} />
                <Legend color="#C93A3A" label={t("ui.breached")} />
              </View>
            </Panel>
          ) : null}

          {analytics && analytics.zonePerformance.length > 0 ? (
            <Panel title={t("ui.zones")} action={t("ui.manage")} onAction={() => router.push("/more")}>
              {analytics.zonePerformance.map((z) => {
                const rate = Math.round(z.slaBreachRate);
                return (
                  <BarRow
                    key={z.zoneId}
                    label={`${z.zoneName} · ${t("ui.zoneOrders", { n: z.woCount })}`}
                    value={z.woCount}
                    max={Math.max(...analytics.zonePerformance.map((x) => x.woCount))}
                    t={rate > 20 ? "red" : rate > 0 ? "amber" : "green"}
                    suffix={t("ui.lateRate", { n: rate })}
                  />
                );
              })}
            </Panel>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function Legend({ color, label }: { color: string; label: string }): React.JSX.Element {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
      <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: color }} />
      <Text variant="micro" color={ink.sub} style={{ fontSize: 10.5 }}>
        {label}
      </Text>
    </View>
  );
}
