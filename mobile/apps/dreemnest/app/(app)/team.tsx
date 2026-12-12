import { useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, RefreshControl, Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Text, palette } from "@dreem-nest/shared-ui";
import { adminApi, isOpen, slaState, type ApiUserFull, type ApiUserRole } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { errorText, useAppData } from "@/data";
import { Avatar, Btn, Choice, Empty, Fab, Field, FilterChips, Pill, Row, Screen, SearchBar, Sheet, ink } from "@/ui";

type Tab = "drivers" | "staff" | "all";
const ROLES: ApiUserRole[] = ["admin", "dispatch", "dfp", "warehouse", "driver", "merchant"];
const ZONE_ROLES: ApiUserRole[] = ["dfp", "dispatch", "driver"];

interface Draft {
  id?: string;
  fullName: string;
  email: string;
  password: string;
  role: ApiUserRole;
  zoneId: string;
  active: boolean;
}

/** People: drivers with live workload, staff, and full create / edit / deactivate / delete for admins. */
export default function Team(): React.JSX.Element {
  const { t } = useTranslation();
  const { token, user } = useSession();
  const { users, orders, zones, loading, refreshing, refresh, setUsers } = useAppData();
  const [tab, setTab] = useState<Tab>("drivers");
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [tried, setTried] = useState(false);
  const isAdmin = user?.role === "admin";

  const workload = useMemo(() => {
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

  const inTab = (u: ApiUserFull, k: Tab) => (k === "drivers" ? u.role === "driver" : k === "staff" ? u.role !== "driver" : true);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return users
      .filter((u) => inTab(u, tab))
      .filter((u) => !s || u.fullName.toLowerCase().includes(s) || u.email.toLowerCase().includes(s))
      .sort((a, b) => Number(b.active) - Number(a.active) || a.fullName.localeCompare(b.fullName));
  }, [users, tab, q]);
  const zoneName = (id: string | null) => zones.find((z) => z.id === id)?.name;

  const openNew = () => {
    setTried(false);
    setDraft({ fullName: "", email: "", password: "", role: tab === "drivers" ? "driver" : "dfp", zoneId: "", active: true });
  };
  const openEdit = (u: ApiUserFull) => {
    setTried(false);
    setDraft({ id: u.id, fullName: u.fullName, email: u.email, password: "", role: u.role, zoneId: u.zoneId ?? "", active: u.active });
  };

  const errors = draft
    ? {
        fullName: !draft.fullName.trim(),
        email: !draft.id && !/^\S+@\S+\.\S+$/.test(draft.email.trim()),
        password: (!draft.id && draft.password.length < 6) || (!!draft.id && draft.password.length > 0 && draft.password.length < 6),
      }
    : { fullName: false, email: false, password: false };

  async function save(): Promise<void> {
    if (!token || !draft) return;
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    setBusy("save");
    try {
      const zoneId = ZONE_ROLES.includes(draft.role) && draft.zoneId ? draft.zoneId : null;
      if (draft.id) {
        const updated = await adminApi.updateUser(token, draft.id, {
          fullName: draft.fullName.trim(),
          role: draft.role,
          zoneId,
          active: draft.active,
          ...(draft.password ? { password: draft.password } : {}),
        });
        setUsers(users.map((u) => (u.id === draft.id ? { ...u, ...updated } : u)));
      } else {
        const created = await adminApi.createUser(token, {
          fullName: draft.fullName.trim(),
          email: draft.email.trim().toLowerCase(),
          password: draft.password,
          role: draft.role,
          ...(zoneId ? { zoneId } : {}),
        });
        setUsers([...users, { ...created, active: created.active ?? true }]);
      }
      setDraft(null);
    } catch (err) {
      Alert.alert(t("ui.saveFailed"), errorText(err, t("live.loadError")));
    } finally {
      setBusy(null);
    }
  }

  function remove(): void {
    if (!token || !draft?.id) return;
    const target = draft;
    Alert.alert(t("ui.deleteUser"), t("ui.deleteUserBody", { name: target.fullName }), [
      { text: t("ui.close"), style: "cancel" },
      {
        text: t("ui.delete"),
        style: "destructive",
        onPress: () => {
          setBusy("delete");
          adminApi
            .deleteUser(token, target.id!)
            .then(() => {
              setUsers(users.filter((u) => u.id !== target.id));
              setDraft(null);
            })
            .catch((err) => Alert.alert(t("ui.saveFailed"), errorText(err, t("live.loadError"))))
            .finally(() => setBusy(null));
        },
      },
    ]);
  }

  function quickToggle(u: ApiUserFull): void {
    if (!token) return;
    const next = !u.active;
    setUsers(users.map((x) => (x.id === u.id ? { ...x, active: next } : x)));
    adminApi.setUserActive(token, u.id, next).catch((err) => {
      setUsers(users.map((x) => (x.id === u.id ? { ...x, active: u.active } : x)));
      Alert.alert(t("ui.saveFailed"), errorText(err, t("live.loadError")));
    });
  }

  const counts = { drivers: users.filter((u) => inTab(u, "drivers")).length, staff: users.filter((u) => inTab(u, "staff")).length, all: users.length };

  return (
    <Screen
      title={t("ui.tabTeam")}
      subtitle={t("ui.teamSub", { active: users.filter((u) => u.active).length, total: users.length })}
      scroll={false}
      fab={isAdmin ? <Fab label={t("ui.addUser")} icon="person-add" onPress={openNew} /> : undefined}
      headerExtra={
        <View style={{ gap: 8 }}>
          <SearchBar value={q} onChangeText={setQ} placeholder={t("ui.searchTeam")} />
          <FilterChips
            options={[
              { key: "drivers" as Tab, label: t("ui.drivers"), count: counts.drivers },
              { key: "staff" as Tab, label: t("ui.staff"), count: counts.staff },
              { key: "all" as Tab, label: t("ui.fAll"), count: counts.all },
            ]}
            value={tab}
            onChange={setTab}
          />
        </View>
      }
    >
      {loading ? (
        <ActivityIndicator color={palette.purple} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(u) => u.id}
          contentContainerStyle={{ padding: 12, gap: 6, paddingBottom: 96 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[palette.purple]} />}
          ListEmptyComponent={<Empty icon="people-outline" text={tab === "drivers" ? t("ui.noDriversAdd") : t("ui.noResults")} />}
          renderItem={({ item: u }) => {
            const w = workload.get(u.id);
            const zn = zoneName(u.zoneId);
            return (
              <View style={{ backgroundColor: "#fff", borderColor: ink.line, borderWidth: 1, borderRadius: 12, overflow: "hidden" }}>
                <Row
                  muted={!u.active}
                  leading={<Avatar name={u.fullName} size={34} t={u.role === "driver" ? "green" : u.role === "admin" ? "lime" : "purple"} />}
                  title={u.fullName}
                  subtitle={[t(`role.${u.role}`), zn, u.email].filter(Boolean).join(" · ")}
                  trailing={
                    <View style={{ alignItems: "flex-end", gap: 4 }}>
                      {u.role === "driver" ? (
                        <View style={{ flexDirection: "row", gap: 4 }}>
                          <Pill label={String(w?.active ?? 0)} t="blue" icon="cube-outline" />
                          {w?.late ? <Pill label={String(w.late)} t="red" icon="alarm-outline" /> : null}
                        </View>
                      ) : null}
                      {isAdmin && u.id !== user?.id ? (
                        <Switch value={u.active} onValueChange={() => quickToggle(u)} trackColor={{ true: "#3FA34D", false: ink.line }} thumbColor="#fff" style={{ transform: [{ scale: 0.85 }] }} />
                      ) : !u.active ? (
                        <Pill label={t("ui.inactive")} t="gray" />
                      ) : null}
                    </View>
                  }
                  onPress={isAdmin ? () => openEdit(u) : undefined}
                  last
                />
              </View>
            );
          }}
        />
      )}

      <Sheet
        visible={!!draft}
        title={draft?.id ? t("ui.editUser") : t("ui.addUser")}
        onClose={() => setDraft(null)}
        footer={
          <>
            {draft?.id && draft.id !== user?.id ? <Btn label={t("ui.delete")} kind="danger" icon="trash-outline" onPress={remove} loading={busy === "delete"} /> : null}
            <Btn label={draft?.id ? t("ui.saveChanges") : t("ui.create")} icon="checkmark" onPress={() => void save()} loading={busy === "save"} />
          </>
        }
      >
        {draft ? (
          <>
            <Field label={t("ui.fullName")} value={draft.fullName} onChangeText={(v) => setDraft({ ...draft, fullName: v })} error={tried && errors.fullName ? t("ui.required") : undefined} />
            <Field
              label={t("ui.email")}
              value={draft.email}
              editable={!draft.id}
              onChangeText={(v) => setDraft({ ...draft, email: v })}
              keyboardType="email-address"
              autoCapitalize="none"
              error={tried && errors.email ? t("ui.invalidEmail") : undefined}
            />
            <Field
              label={draft.id ? t("ui.newPasswordOptional") : t("ui.password")}
              value={draft.password}
              onChangeText={(v) => setDraft({ ...draft, password: v })}
              secureTextEntry
              autoCapitalize="none"
              error={tried && errors.password ? t("ui.passwordRule") : undefined}
            />
            <Choice label={t("ui.role")} value={draft.role} onChange={(r) => setDraft({ ...draft, role: r })} options={ROLES.map((r) => ({ key: r, label: t(`role.${r}`) }))} />
            {ZONE_ROLES.includes(draft.role) && zones.length > 0 ? (
              <Choice
                label={t("ui.zone")}
                value={draft.zoneId}
                onChange={(z) => setDraft({ ...draft, zoneId: z })}
                options={[{ key: "", label: t("ui.noZone") }, ...zones.map((z) => ({ key: z.id, label: z.name }))]}
              />
            ) : null}
            {draft.id && draft.id !== user?.id ? (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text variant="bodyStrong" style={{ fontSize: 14 }}>
                  {t("ui.active")}
                </Text>
                <Switch value={draft.active} onValueChange={(v) => setDraft({ ...draft, active: v })} trackColor={{ true: "#3FA34D", false: ink.line }} thumbColor="#fff" />
              </View>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
