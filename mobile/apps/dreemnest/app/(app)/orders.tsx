import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { palette } from "@dreem-nest/shared-ui";
import { matchesFilter, matchesSearch, sortOrders, useAppData, type OrderFilter } from "@/data";
import { Empty, ErrorNote, Fab, FilterChips, Screen, SearchBar } from "@/ui";
import { OrderCard } from "@/OrderCard";

const FILTERS: OrderFilter[] = ["open", "late", "atRisk", "unassigned", "delivered", "cancelled", "all"];
const FILTER_LABEL: Record<OrderFilter, string> = {
  open: "ui.fOpen",
  late: "ui.fLate",
  atRisk: "ui.fAtRisk",
  unassigned: "ui.fUnassigned",
  delivered: "ui.fDelivered",
  cancelled: "ui.fCancelled",
  all: "ui.fAll",
};

/** All work orders with search, status filters (with counts) and pull to refresh. */
export default function Orders(): React.JSX.Element {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ f?: OrderFilter }>();
  const { orders, drivers, loading, refreshing, refresh, error } = useAppData();
  const [filter, setFilter] = useState<OrderFilter>(params.f ?? "open");
  const [q, setQ] = useState("");

  // Dashboard tiles open this tab with a preset filter.
  useEffect(() => {
    if (params.f && FILTERS.includes(params.f)) setFilter(params.f);
  }, [params.f]);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f, orders.filter((o) => matchesFilter(o, f)).length])) as Record<OrderFilter, number>,
    [orders]
  );
  const list = useMemo(() => sortOrders(orders.filter((o) => matchesFilter(o, filter) && matchesSearch(o, q))), [orders, filter, q]);

  return (
    <Screen
      title={t("ui.tabOrders")}
      subtitle={t("ui.count", { n: list.length })}
      scroll={false}
      fab={<Fab label={t("ui.newOrder")} onPress={() => router.push("/order/form")} />}
      headerExtra={
        <View style={{ gap: 10 }}>
          <SearchBar value={q} onChangeText={setQ} placeholder={t("ui.searchOrders")} />
          <FilterChips
            options={FILTERS.map((f) => ({ key: f, label: t(FILTER_LABEL[f]), count: counts[f] }))}
            value={filter}
            onChange={setFilter}
          />
        </View>
      }
    >
      {loading ? (
        <ActivityIndicator color={palette.purple} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: 12, gap: 7, paddingBottom: 96 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[palette.purple]} />}
          ListHeaderComponent={
            error ? <ErrorNote text={t("live.loadError")} /> : undefined
          }
          ListEmptyComponent={<Empty icon="file-tray-outline" text={t("ui.noResults")} />}
          renderItem={({ item }) => <OrderCard wo={item} drivers={drivers} onPress={() => router.push(`/order/${item.id}`)} />}
        />
      )}
    </Screen>
  );
}
