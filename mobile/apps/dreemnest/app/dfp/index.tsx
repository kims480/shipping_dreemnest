import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { Card, SlaCountdownChip, Text, WorkOrderTypeChip, palette, useTheme } from "@dreem-nest/shared-ui";
import { ApiError, backendApi, isOpen, slaState, staffApi, type ApiUser, type ApiWorkOrder } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { slaLabel } from "@/sla";

/** DFP / operations queue: open work orders by SLA urgency, with the assigned driver. */
export default function DfpQueueScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  const { token, user, signOut } = useSession();
  const [orders, setOrders] = useState<ApiWorkOrder[] | null>(null);
  const [drivers, setDrivers] = useState<ApiUser[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) {
      router.replace("/");
      return;
    }
    try {
      const [all, d] = await Promise.all([backendApi.workOrders(token), staffApi.drivers(token).catch(() => [])]);
      setOrders(all.filter(isOpen).sort((a, b) => new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime()));
      setDrivers(d);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        router.replace("/");
        return;
      }
      setError(t("live.loadError"));
    }
  }, [token, signOut, t]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  async function onRefresh(): Promise<void> {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const driverName = (id?: string | null) => drivers.find((d) => d.id === id)?.fullName ?? t("live.unassigned");

  if (orders === null && !error) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.background }}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: theme.colors.background }}
      data={orders ?? []}
      keyExtractor={(o) => o.id}
      contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} colors={[theme.colors.primary]} />}
      ListHeaderComponent={
        <View style={{ gap: theme.spacing.xs }}>
          <Text variant="caption" color={theme.colors.textSecondary}>
            {t("live.dfpQueueSubtitle")}
          </Text>
          {user ? (
            <Text variant="caption" color={theme.colors.textSecondary}>
              {t("live.signedInAs", { name: user.fullName })}
            </Text>
          ) : null}
          {error ? (
            <Text variant="body" color={palette.danger}>
              {error}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        error ? null : (
          <Text variant="body" color={theme.colors.textSecondary}>
            {t("live.noQueue")}
          </Text>
        )
      }
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push(`/dfp/${item.id}`)}>
          <Card style={{ gap: theme.spacing.sm }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <WorkOrderTypeChip
                type={item.type === "return" ? "RETURN" : "NEW"}
                label={t(item.type === "return" ? "woType.RETURN" : "woType.NEW")}
              />
              <SlaCountdownChip state={slaState(item)} countdownLabel={slaLabel(item, t)} />
            </View>
            <Text variant="h2">{item.reference}</Text>
            <Text variant="body" color={theme.colors.textSecondary}>
              {item.endCustomer?.fullName} · {item.deliveryAddress?.city}
            </Text>
            <Text variant="caption" color={theme.colors.primary}>
              {item.currentStage ? t(`stage.${item.currentStage}`) : ""} · {t("live.driverLabel")}: {driverName(item.assignedDriverId)}
            </Text>
          </Card>
        </Pressable>
      )}
    />
  );
}
