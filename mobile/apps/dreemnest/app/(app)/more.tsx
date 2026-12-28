import { useState } from "react";
import { Alert, Linking, Switch, View } from "react-native";
import { router } from "expo-router";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Text, palette } from "@dreem-nest/shared-ui";
import { API_CONFIG, adminApi, type ApiDfp, type ApiZone } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { errorText, isStaff, useAppData } from "@/data";
import { LanguagePicker } from "@/LanguagePicker";
import { Avatar, Btn, Choice, Field, InfoRow, Panel, Pill, Row, Screen, Sheet, ink } from "@/ui";

type DfpDraft = { id?: string; name: string; phone: string; kind: ApiDfp["kind"]; zoneId: string; active: boolean };

/** Profile, language, zones and DFPs (admin), app info, sign out. */
export default function More(): React.JSX.Element {
  const { t } = useTranslation();
  const { token, user, signOut } = useSession();
  const { zones, dfps, setZones, setDfps, refresh, refreshing } = useAppData();
  const admin = user?.role === "admin";
  const staff = isStaff(user?.role);
  const version = Constants.expoConfig?.version ?? "—";

  const [zone, setZone] = useState<{ id: string; name: string; sla: string } | null>(null);
  const [dfp, setDfp] = useState<DfpDraft | null>(null);
  const [busy, setBusy] = useState(false);

  const logout = () =>
    Alert.alert(t("ui.logoutConfirm"), "", [
      { text: t("ui.close"), style: "cancel" },
      { text: t("common.logout"), style: "destructive", onPress: () => void signOut().then(() => router.replace("/")) },
    ]);

  async function saveZone(): Promise<void> {
    if (!token || !zone) return;
    setBusy(true);
    try {
      const updated = await adminApi.updateZone(token, zone.id, { name: zone.name.trim(), defaultSlaHours: Number(zone.sla) || undefined });
      setZones(zones.map((z) => (z.id === zone.id ? { ...z, ...updated } : z)));
      setZone(null);
    } catch (err) {
      Alert.alert(t("ui.saveFailed"), errorText(err, t("live.loadError")));
    } finally {
      setBusy(false);
    }
  }

  async function saveDfp(): Promise<void> {
    if (!token || !dfp) return;
    if (!dfp.name.trim() || dfp.phone.replace(/\D/g, "").length < 8 || !dfp.zoneId) {
      Alert.alert(t("ui.required"), t("ui.dfpRequired"));
      return;
    }
    setBusy(true);
    try {
      if (dfp.id) {
        const updated = await adminApi.updateDfp(token, dfp.id, { name: dfp.name.trim(), phone: dfp.phone.trim(), kind: dfp.kind, active: dfp.active });
        setDfps(dfps.map((d) => (d.id === dfp.id ? { ...d, ...updated } : d)));
      } else {
        const created = await adminApi.createDfp(token, { name: dfp.name.trim(), phone: dfp.phone.trim(), kind: dfp.kind, zoneId: dfp.zoneId });
        setDfps([...dfps, created]);
      }
      setDfp(null);
    } catch (err) {
      Alert.alert(t("ui.saveFailed"), errorText(err, t("live.loadError")));
    } finally {
      setBusy(false);
    }
  }

  const zoneName = (id: string) => zones.find((z) => z.id === id)?.name ?? "—";

  return (
    <Screen title={t("ui.tabMore")} refreshing={refreshing} onRefresh={() => void refresh()}>
      <Panel>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Avatar name={user?.fullName ?? ""} size={46} t="lime" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong" style={{ fontSize: 16 }}>
              {user?.fullName}
            </Text>
            <Text variant="micro" color={ink.sub} style={{ fontSize: 12.5, fontWeight: "400" }}>
              {user?.email}
            </Text>
          </View>
          {user ? <Pill label={t(`role.${user.role}`)} t="purple" /> : null}
        </View>
      </Panel>

      <Panel title={t("live.language")}>
        <LanguagePicker />
      </Panel>

      {staff ? (
        <Panel title={t("ui.zones")} dense>
          {zones.map((z: ApiZone, i) => (
            <Row
              key={z.id}
              leading={<Ionicons name="map-outline" size={20} color={palette.purple} />}
              title={z.name}
              subtitle={`${t("ui.slaDefault", { n: z.defaultSlaHours })} · ${t("ui.dfpCount", { n: dfps.filter((d) => d.zoneId === z.id).length })}`}
              onPress={admin ? () => setZone({ id: z.id, name: z.name, sla: String(z.defaultSlaHours) }) : undefined}
              last={i === zones.length - 1}
            />
          ))}
        </Panel>
      ) : null}

      {staff ? (
        <Panel title={t("ui.dfps")} action={admin ? t("ui.add") : undefined} onAction={() => setDfp({ name: "", phone: "", kind: "in_house", zoneId: zones[0]?.id ?? "", active: true })} dense>
          {dfps.length === 0 ? (
            <Text variant="caption" color={ink.sub} style={{ padding: 12 }}>
              {t("ui.noDfps")}
            </Text>
          ) : (
            dfps.map((d, i) => (
              <Row
                key={d.id}
                muted={!d.active}
                leading={<Avatar name={d.name} size={30} t="blue" />}
                title={d.name}
                subtitle={`${zoneName(d.zoneId)} · ${t(`dfpKind.${d.kind}`)} · ${d.phone}`}
                trailing={!d.active ? <Pill label={t("ui.inactive")} t="gray" /> : null}
                onPress={admin ? () => setDfp({ id: d.id, name: d.name, phone: d.phone, kind: d.kind, zoneId: d.zoneId, active: d.active }) : undefined}
                last={i === dfps.length - 1}
              />
            ))
          )}
        </Panel>
      ) : null}

      <Panel>
        <InfoRow icon="information-circle-outline" label={t("ui.appVersion")} value={version} />
        <InfoRow icon="server-outline" label={t("ui.server")} value={API_CONFIG.BASE_URL.replace(/^https?:\/\//, "")} />
      </Panel>

      <Btn label={t("live.privacy")} kind="outline" icon="shield-checkmark-outline" onPress={() => void Linking.openURL(API_CONFIG.PRIVACY_URL)} />
      <Btn label={t("common.logout")} kind="danger" icon="log-out-outline" onPress={logout} />

      <Sheet
        visible={!!zone}
        title={t("ui.editZone")}
        onClose={() => setZone(null)}
        footer={<Btn label={t("ui.saveChanges")} icon="checkmark" onPress={() => void saveZone()} loading={busy} />}
      >
        {zone ? (
          <>
            <Field label={t("ui.name")} value={zone.name} onChangeText={(v) => setZone({ ...zone, name: v })} />
            <Field label={t("ui.slaHours")} value={zone.sla} onChangeText={(v) => setZone({ ...zone, sla: v.replace(/\D/g, "") })} keyboardType="number-pad" />
          </>
        ) : null}
      </Sheet>

      <Sheet
        visible={!!dfp}
        title={dfp?.id ? t("ui.editDfp") : t("ui.addDfp")}
        onClose={() => setDfp(null)}
        footer={<Btn label={dfp?.id ? t("ui.saveChanges") : t("ui.create")} icon="checkmark" onPress={() => void saveDfp()} loading={busy} />}
      >
        {dfp ? (
          <>
            <Field label={t("ui.name")} value={dfp.name} onChangeText={(v) => setDfp({ ...dfp, name: v })} />
            <Field label={t("ui.phone")} value={dfp.phone} onChangeText={(v) => setDfp({ ...dfp, phone: v })} keyboardType="phone-pad" placeholder="+9665…" />
            <Choice
              label={t("ui.kind")}
              value={dfp.kind}
              onChange={(k) => setDfp({ ...dfp, kind: k })}
              options={[
                { key: "in_house", label: t("dfpKind.in_house") },
                { key: "subcontractor", label: t("dfpKind.subcontractor") },
              ]}
            />
            {!dfp.id ? <Choice label={t("ui.zone")} value={dfp.zoneId} onChange={(z) => setDfp({ ...dfp, zoneId: z })} options={zones.map((z) => ({ key: z.id, label: z.name }))} /> : null}
            {dfp.id ? (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text variant="bodyStrong" style={{ fontSize: 14 }}>
                  {t("ui.active")}
                </Text>
                <Switch value={dfp.active} onValueChange={(v) => setDfp({ ...dfp, active: v })} trackColor={{ true: "#3FA34D", false: ink.line }} thumbColor="#fff" />
              </View>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
