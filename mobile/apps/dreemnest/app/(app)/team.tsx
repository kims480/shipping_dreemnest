import { useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, RefreshControl, Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Text, palette, useTheme } from "@dreem-nest/shared-ui";
import { adminApi, isOpen, slaState, type ApiUserFull } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { useAppData } from "@/data";
import { Avatar, Empty, FilterChips, Pill, Screen, SearchBar } from "@/ui";

type Tab = "drivers" | "users";

/** Drivers with their live workload, and all users (admins can switch accounts on or off). */
export default function Team(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  const { token, user } = useSession();
  const { users, orders, loading, refreshing, refresh, setUsers } = useAppData();
  const [tab, setTab] = useState<Tab>("drivers");
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const isAdmin = user?.role === "admin";

  const load = useMemo(() => {
    const m = new Map<string, { active: number; late: number }>();
    for (const o of orders) {
      if (!o.assignedDriverId || !isOpen(o)) continue;
      const cur = m.get(o.assignedDriverId) ?? { active: 0, late: 0 };
      cur.active += 1;
      if (slaState(o) === "BREACHED") cur.late += 1;
      m.set(o.assignedDriverId, cur);
    }
    return m;
  }, [orders]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return users
      .filter((u) => (tab === "drivers" ? u.role === "driver" : true))
      .filter((u) => !s || u.fullName.toLowerCase().includes(s) || u.email.toLowerCase().includes(s))
      .sort((a, b) => Number(b.active) - Number(a.active) || a.fullName.localeCompare(b.fullName));
  }, [users, tab, q]);

  const driverCount = users.filter((u) => u.role === "driver").length;

  function toggle(u: ApiUserFull): void {
    if (!token) return;
    Alert.alert(t("ui.toggleActiveConfirm"), u.fullName, [
      { text: t("ui.close"), style: "cancel" },
      {
        text: t("ui.confirm"),
        onPress: () => {
          setSaving(u.id);
          adminApi
            .setUserActive(token, u.id, !u.active)
            .then(() => setUsers(users.map((x) => (x.id === u.id ? { ...x, active: !u.active } : x))))
            .catch(() => Alert.alert(t("live.advanceError")))
            .finally(() => setSaving(null));
        },
      },
    ]);
  }

  return (
    <Screen
      title={t("ui.tabTeam")}
      subtitle={`${t("ui.drivers")}: ${driverCount} · ${t("ui.users")}: ${users.length}`}
      scroll={false}
      headerExtra={
        <View style={{ gap: 10 }}>
          <SearchBar value={q} onChangeText={setQ} placeholder={t("ui.searchTeam")} />
          <FilterChips
            options={[
              { key: "drivers" as Tab, label: t("ui.drivers"), count: driverCount },
              { key: "users" as Tab, label: t("ui.users"), count: users.length },
            ]}
            value={tab}
            onChange={setTab}
          />
        </View>
      }
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(u) => u.id}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[theme.colors.primary]} />}
          ListEmptyComponent={<Empty icon="people-outline" text={tab === "drivers" ? t("ui.noDrivers") : t("ui.noResults")} />}
          renderItem={({ item: u }) => {
            const w = load.get(u.id);
            return (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  backgroundColor: theme.colors.surface,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  padding: 12,
                  opacity: u.active ? 1 : 0.6,
                }}
              >
                <Avatar name={u.fullName} tone={u.role === "driver" ? "green" : "purple"} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {u.fullName}
                  </Text>
                  <Text variant="caption" color={theme.colors.textSecondary} numberOfLines={1}>
                    {u.email}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <Pill label={t(`role.${u.role}`)} tone="purple" />
                    {u.role === "driver" ? <Pill label={t("ui.activeJobs", { n: w?.active ?? 0 })} tone="blue" icon="cube-outline" /> : null}
                    {w?.late ? <Pill label={t("ui.lateJobs", { n: w.late })} tone="red" icon="alarm-outline" /> : null}
                    {!u.active ? <Pill label={t("ui.inactive")} tone="gray" /> : null}
                  </View>
                </View>
                {isAdmin && u.id !== user?.id ? (
                  saving === u.id ? (
                    <ActivityIndicator color={theme.colors.primary} />
                  ) : (
                    <Switch value={u.active} onValueChange={() => toggle(u)} trackColor={{ true: palette.success, false: palette.neutral200 }} thumbColor="#fff" />
                  )
                ) : null}
              </View>
            );
          }}
        />
      )}
    </Screen>
  );
}
