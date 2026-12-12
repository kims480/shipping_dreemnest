import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { Card, SlaCountdownChip, Text, WorkOrderTypeChip, palette, useTheme } from "@dreem-nest/shared-ui";
import { ApiError, backendApi, isOpen, slaState, type ApiWorkOrder } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { slaLabel } from "@/sla";

/** Live list of open work orders (pending / in progress), most urgent first. */
export default function MyJobsScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  const { token, user, signOut } = useSession();
  const [jobs, setJobs] = useState<ApiWorkOrder[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) {
      router.replace("/");
      return;
    }
    try {
      const all = await backendApi.workOrders(token);
      const open = all
        .filter(isOpen)
        .sort((a, b) => new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime());
      setJobs(open);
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

  if (jobs === null && !error) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.background }}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: theme.colors.background }}
      data={jobs ?? []}
      keyExtractor={(job) => job.id}
      contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} colors={[theme.colors.primary]} />}
      ListHeaderComponent={
        <View style={{ gap: theme.spacing.xs }}>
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
            {t("driver.noJobs")}
          </Text>
        )
      }
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push(`/driver/${item.id}`)}>
          <Card style={{ gap: theme.spacing.sm }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <WorkOrderTypeChip type={item.type === "return" ? "RETURN" : "NEW"} label={t(item.type === "return" ? "woType.RETURN" : "woType.NEW")} />
              <SlaCountdownChip state={slaState(item)} countdownLabel={slaLabel(item, t)} />
            </View>
            <Text variant="h2">{item.reference}</Text>
            <Text variant="body" color={theme.colors.textSecondary}>
              {item.endCustomer?.fullName} · {item.deliveryAddress?.city}
            </Text>
            <Text variant="caption" color={theme.colors.primary}>
              {item.currentStage ? t(`stage.${item.currentStage}`) : ""}
            </Text>
          </Card>
        </Pressable>
      )}
    />
  );
}
