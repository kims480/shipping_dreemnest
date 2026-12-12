import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Text, palette, useTheme } from "@dreem-nest/shared-ui";
import { isOpen, slaState } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { isToday, sortOrders, useAppData } from "@/data";
import { Avatar, Empty, FilterChips, Kpi, Screen } from "@/ui";
import { OrderCard } from "@/OrderCard";

type Tab = "active" | "done";

/** Driver home: today's numbers, then assigned jobs (most urgent first) or completed ones. */
export default function Jobs(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user } = useSession();
  const { orders, loading, refreshing, refresh, error } = useAppData();
  const [tab, setTab] = useState<Tab>("active");

  const active = useMemo(() => sortOrders(orders.filter(isOpen)), [orders]);
  const done = useMemo(() => sortOrders(orders.filter((o) => !isOpen(o))), [orders]);
  const late = active.filter((o) => slaState(o) === "BREACHED").length;
  const doneToday = done.filter((o) => isToday(o.updatedAt)).length;
  const list = tab === "active" ? active : done;

  return (
    <Screen
      title={t("ui.greeting", { name: user?.fullName.split(" ")[0] ?? "" })}
      subtitle={t("role.driver")}
      right={<Avatar name={user?.fullName ?? ""} />}
      scroll={false}
      headerExtra={
        <FilterChips
          options={[
            { key: "active" as Tab, label: t("ui.assigned"), count: active.length },
            { key: "done" as Tab, label: t("ui.history"), count: done.length },
          ]}
          value={tab}
          onChange={setTab}
        />
      }
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[theme.colors.primary]} />}
          ListHeaderComponent={
            <View style={{ gap: 10, marginBottom: 4 }}>
              {error ? (
                <Text variant="caption" color={palette.danger}>
                  {t("live.loadError")}
                </Text>
              ) : null}
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Kpi icon="cube-outline" value={active.length} label={t("ui.assigned")} tone="purple" />
                <Kpi icon="alarm-outline" value={late} label={t("ui.kpiLate")} tone="red" />
                <Kpi icon="checkmark-done-outline" value={doneToday} label={t("ui.doneToday")} tone="green" />
              </View>
            </View>
          }
          ListEmptyComponent={<Empty icon={tab === "active" ? "sunny-outline" : "time-outline"} text={tab === "active" ? t("ui.noJobs") : t("ui.noHistory")} />}
          renderItem={({ item }) => <OrderCard wo={item} showDriver={false} onPress={() => router.push(`/order/${item.id}`)} />}
        />
      )}
    </Screen>
  );
}
