import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Text, palette } from "@dreem-nest/shared-ui";
import { adminApi, backendApi, isOpen, nextStage, slaState, staffApi, type ApiProblem, type ApiWorkOrder } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { errorText, isStaff, useAppData } from "@/data";
import { slaLabel } from "@/sla";
import { StageList } from "@/StageList";
import { SLA_TONE } from "@/OrderCard";
import { ActionButton, Avatar, Btn, Choice, Field, HeaderButton, InfoRow, Panel, Pill, Row, Sheet, ink } from "@/ui";

type Satisfaction = "satisfied" | "not_satisfied";
type Busy = "advance" | "assign" | "signoff" | "cancel" | "delete" | "problem" | null;

/** Work-order detail for staff and drivers, with full admin controls. */
export default function OrderDetail(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { token, user } = useSession();
  const { orders, drivers, problems, setProblems, upsertOrder, removeOrder } = useAppData();
  const staff = isStaff(user?.role);
  const admin = user?.role === "admin";

  const [wo, setWo] = useState<ApiWorkOrder | null>(() => orders.find((o) => o.id === id) ?? null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [sheet, setSheet] = useState<"driver" | "signoff" | "problem" | "menu" | null>(null);
  const [receivedBy, setReceivedBy] = useState("");
  const [satisfaction, setSatisfaction] = useState<Satisfaction>("satisfied");
  const [remarks, setRemarks] = useState("");
  const [pCategory, setPCategory] = useState("");
  const [pText, setPText] = useState("");

  const load = useCallback(async () => {
    if (!token || !id) return;
    try {
      const fresh = await backendApi.workOrder(token, id);
      setWo(fresh);
      upsertOrder(fresh);
      setReceivedBy((prev) => prev || fresh.endCustomer.fullName);
      setError(false);
    } catch {
      setError(true);
    }
  }, [token, id, upsertOrder]);

  useEffect(() => {
    void load();
  }, [load]);

  // Pick up edits made on the form screen.
  const cached = orders.find((o) => o.id === id);
  useEffect(() => {
    if (cached && wo && cached.updatedAt !== wo.updatedAt) setWo(cached);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cached?.updatedAt]);

  const update = (next: ApiWorkOrder) => {
    setWo(next);
    upsertOrder(next);
  };

  async function run(kind: Busy, fn: () => Promise<void>): Promise<void> {
    setBusy(kind);
    try {
      await fn();
    } catch (err) {
      Alert.alert(t("ui.saveFailed"), errorText(err, t("live.advanceError")));
    } finally {
      setBusy(null);
    }
  }

  const back = (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} hitSlop={10} style={{ padding: 2 }}>
      <Ionicons name={i18n.dir() === "rtl" ? "arrow-forward" : "arrow-back"} size={22} color="#fff" />
    </Pressable>
  );

  if (!wo || !token) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: ink.hero }} edges={["top"]}>
        <View style={{ padding: 14 }}>{back}</View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: ink.bg }}>
          {error ? (
            <>
              <Text variant="body">{t("live.loadError")}</Text>
              <Btn label={t("live.retry")} kind="outline" onPress={() => void load()} />
            </>
          ) : (
            <ActivityIndicator color={palette.purple} size="large" />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const open = isOpen(wo);
  const upcoming = nextStage(wo);
  const driver = drivers.find((d) => d.id === wo.assignedDriverId);
  const phone = wo.endCustomer.phone.replace(/[^\d+]/g, "");
  const address = [wo.deliveryAddress.addressLine, wo.deliveryAddress.city].filter(Boolean).join(", ");
  const mapsUrl =
    wo.deliveryAddress.lat != null && wo.deliveryAddress.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${wo.deliveryAddress.lat},${wo.deliveryAddress.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const dateFmt = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const linked = problems.filter((p) => p.workOrderId === wo.id);

  const assign = (driverId: string | null) =>
    run("assign", async () => {
      const updated = await staffApi.assignDriver(token, wo.id, driverId);
      update({ ...wo, assignedDriverId: updated.assignedDriverId ?? driverId });
      setSheet(null);
    });

  const advance = () => run("advance", async () => update(await backendApi.advanceStage(token, wo.id)));

  const signOff = () =>
    run("signoff", async () => {
      await backendApi.confirmDelivery(token, {
        workOrderId: wo.id,
        signedByName: receivedBy.trim() || wo.endCustomer.fullName,
        satisfactionAnswers: { overall: satisfaction },
        remarks: remarks.trim() || undefined,
      });
      update(nextStage(wo) === null ? await backendApi.advanceStage(token, wo.id) : wo);
      setSheet(null);
      Alert.alert(t("live.signOffDone"));
    });

  const confirm = (title: string, body: string, destructive: boolean, fn: () => void) =>
    Alert.alert(title, body, [
      { text: t("ui.close"), style: "cancel" },
      { text: t("ui.confirm"), style: destructive ? "destructive" : "default", onPress: fn },
    ]);

  const cancelOrder = () =>
    confirm(t("ui.cancelOrder"), t("ui.cancelOrderBody", { ref: wo.reference }), true, () =>
      void run("cancel", async () => {
        update(await adminApi.cancelOrder(token, wo.id));
        setSheet(null);
      })
    );

  const deleteOrder = () =>
    confirm(t("ui.deleteOrder"), t("ui.deleteOrderBody", { ref: wo.reference }), true, () =>
      void run("delete", async () => {
        await adminApi.deleteOrder(token, wo.id);
        removeOrder(wo.id);
        setSheet(null);
        router.back();
      })
    );

  const raise = () =>
    run("problem", async () => {
      const p = await adminApi.raiseProblem(token, {
        workOrderId: wo.id,
        source: "dfp_reported",
        category: pCategory.trim() || t("ui.general"),
        description: pText.trim(),
      });
      setProblems([p, ...problems]);
      setPCategory("");
      setPText("");
      setSheet(null);
    });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink.hero }} edges={["top"]}>
      <View style={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 12, gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {back}
          <View style={{ flex: 1 }}>
            <Text variant="h2" color="#fff" style={{ fontSize: 20, lineHeight: 24 }}>
              {wo.reference}
            </Text>
            <Text variant="micro" color={ink.heroMuted} style={{ fontSize: 12, fontWeight: "500" }} numberOfLines={1}>
              {wo.merchantName} · {dateFmt.format(new Date(wo.createdAt))}
            </Text>
          </View>
          {staff ? <HeaderButton icon="ellipsis-horizontal" label={t("ui.actions")} onPress={() => setSheet("menu")} /> : null}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
          <Pill label={t(wo.type === "return" ? "woType.RETURN" : "woType.NEW")} t={wo.type === "return" ? "lime" : "purple"} />
          {open ? (
            <Pill label={slaLabel(wo, t)} t={SLA_TONE[slaState(wo)]} icon="time-outline" />
          ) : (
            <Pill label={t(`status.${wo.status}`)} t={wo.status === "delivered" ? "green" : "gray"} />
          )}
          {wo.currentStage ? <Pill label={t(`stage.${wo.currentStage}`)} t="blue" icon="git-commit-outline" /> : null}
          {linked.some((p) => p.status !== "resolved") ? <Pill label={t("ui.hasProblem")} t="red" icon="alert-circle-outline" /> : null}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: ink.bg }}
        contentContainerStyle={{ padding: 12, gap: 10, paddingBottom: 110 + insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load().finally(() => setRefreshing(false));
            }}
            colors={[palette.purple]}
          />
        }
      >
        <Panel title={t("ui.customer")}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Avatar name={wo.endCustomer.fullName} t="blue" />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" style={{ fontSize: 15 }}>
                {wo.endCustomer.fullName}
              </Text>
              <Text variant="micro" color={ink.sub} style={{ fontSize: 12.5, fontWeight: "400" }}>
                {wo.endCustomer.phone}
              </Text>
            </View>
          </View>
          {address ? (
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Ionicons name="location-outline" size={15} color={ink.faint} />
              <Text variant="caption" style={{ flex: 1, fontSize: 12.5 }}>
                {address}
              </Text>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", gap: 6 }}>
            <ActionButton icon="call-outline" label={t("live.call")} onPress={() => void Linking.openURL(`tel:${phone}`)} />
            <ActionButton icon="logo-whatsapp" label={t("ui.whatsapp")} t="green" onPress={() => void Linking.openURL(`https://wa.me/${phone.replace(/^\+/, "")}`)} />
            <ActionButton icon="navigate-outline" label={t("ui.navigate")} t="blue" onPress={() => void Linking.openURL(mapsUrl)} />
          </View>
        </Panel>

        {staff ? (
          <Panel title={t("live.driverLabel")} dense>
            <Row
              leading={driver ? <Avatar name={driver.fullName} size={32} t="green" /> : <Ionicons name="alert-circle-outline" size={26} color="#A86F0E" />}
              title={driver ? driver.fullName : t("live.unassigned")}
              subtitle={open ? (driver ? t("ui.change") : t("ui.assignDriver")) : undefined}
              trailing={busy === "assign" ? <ActivityIndicator color={palette.purple} /> : null}
              onPress={open ? () => setSheet("driver") : undefined}
              last
            />
          </Panel>
        ) : null}

        <Panel title={t("ui.timeline")}>
          <StageList stages={wo.stages} currentStage={wo.currentStage} />
        </Panel>

        <Panel title={t("ui.details")}>
          <InfoRow icon="storefront-outline" label={t("live.merchant")} value={wo.merchantName} />
          {wo.sourceChannel ? <InfoRow icon="link-outline" label={t("ui.source")} value={wo.sourceChannel === "salla" ? "Salla" : t("ui.direct")} /> : null}
          <InfoRow icon="hourglass-outline" label={t("ui.slaHours")} value={String(wo.slaHours)} />
          <InfoRow icon="alarm-outline" label={t("ui.deadline")} value={dateFmt.format(new Date(wo.slaDeadline))} />
          <InfoRow icon="refresh-outline" label={t("ui.lastUpdate")} value={dateFmt.format(new Date(wo.updatedAt))} />
        </Panel>

        {linked.length > 0 ? (
          <Panel title={t("ui.problems")} dense>
            {linked.map((p: ApiProblem, i) => (
              <Row
                key={p.id}
                leading={<Ionicons name="alert-circle" size={20} color={p.status === "resolved" ? palette.success : "#C93A3A"} />}
                title={p.category}
                subtitle={p.description}
                trailing={<Pill label={t(`problem.${p.status}`)} t={p.status === "resolved" ? "green" : "red"} />}
                onPress={() => router.push({ pathname: "/problems", params: { focus: p.id } })}
                last={i === linked.length - 1}
              />
            ))}
          </Panel>
        ) : null}
      </ScrollView>

      {open ? (
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", gap: 8, padding: 12, paddingBottom: 18 + insets.bottom, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: ink.line }}>
          {upcoming ? (
            <Btn
              label={t("live.advanceTo", { stage: t(`stage.${upcoming}`) })}
              icon="arrow-forward-circle-outline"
              loading={busy === "advance"}
              disabled={busy !== null}
              onPress={() => confirm(t("live.advanceTo", { stage: t(`stage.${upcoming}`) }), wo.reference, false, () => void advance())}
            />
          ) : null}
          <Btn label={t("live.signOff")} kind="lime" icon="create-outline" onPress={() => setSheet("signoff")} disabled={busy !== null} />
        </View>
      ) : null}

      {/* Actions */}
      <Sheet visible={sheet === "menu"} title={t("ui.actions")} onClose={() => setSheet(null)}>
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: ink.line, overflow: "hidden" }}>
          <Row leading={<Ionicons name="create-outline" size={20} color={palette.purple} />} title={t("ui.editDetails")} onPress={() => { setSheet(null); router.push({ pathname: "/order/form", params: { id: wo.id } }); }} />
          {open ? <Row leading={<Ionicons name="person-add-outline" size={20} color={palette.purple} />} title={t("ui.assignDriver")} onPress={() => setSheet("driver")} /> : null}
          <Row leading={<Ionicons name="flag-outline" size={20} color="#A86F0E" />} title={t("ui.raiseProblem")} onPress={() => setSheet("problem")} />
          {open ? <Row leading={<Ionicons name="close-circle-outline" size={20} color="#C93A3A" />} title={t("ui.cancelOrder")} onPress={cancelOrder} last={!admin} /> : null}
          {admin ? <Row leading={<Ionicons name="trash-outline" size={20} color="#C93A3A" />} title={t("ui.deleteOrder")} subtitle={t("ui.deleteHint")} onPress={deleteOrder} last /> : null}
        </View>
      </Sheet>

      {/* Driver picker */}
      <Sheet visible={sheet === "driver"} title={t("ui.chooseDriver")} onClose={() => setSheet(null)}>
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: ink.line, overflow: "hidden" }}>
          {[{ id: null as string | null, fullName: t("live.unassigned") }, ...drivers].map((d, i, all) => {
            const selected = (wo.assignedDriverId ?? null) === d.id;
            const load = orders.filter((o) => isOpen(o) && o.assignedDriverId === d.id).length;
            return (
              <Row
                key={d.id ?? "none"}
                leading={d.id ? <Avatar name={d.fullName} size={30} t="green" /> : <Ionicons name="remove-circle-outline" size={26} color={ink.faint} />}
                title={d.fullName}
                subtitle={d.id ? t("ui.activeJobs", { n: load }) : undefined}
                trailing={selected ? <Ionicons name="checkmark-circle" size={20} color={palette.purple} /> : null}
                onPress={busy ? undefined : () => void assign(d.id)}
                last={i === all.length - 1}
              />
            );
          })}
        </View>
        {drivers.length === 0 ? (
          <Text variant="caption" color={ink.sub}>
            {t("ui.noDrivers")}
          </Text>
        ) : null}
      </Sheet>

      {/* Sign-off */}
      <Sheet
        visible={sheet === "signoff"}
        title={t("live.signOff")}
        onClose={() => setSheet(null)}
        footer={<Btn label={t("live.signOff")} kind="lime" icon="checkmark-done-outline" onPress={() => void signOff()} loading={busy === "signoff"} />}
      >
        <Field label={t("live.receivedBy")} value={receivedBy} onChangeText={setReceivedBy} />
        <Choice
          label={t("ui.satisfaction")}
          value={satisfaction}
          onChange={setSatisfaction}
          options={[
            { key: "satisfied", label: t("live.satisfied") },
            { key: "not_satisfied", label: t("live.notSatisfied") },
          ]}
        />
        <Field label={t("live.remarks")} value={remarks} onChangeText={setRemarks} multiline style={{ minHeight: 64, textAlignVertical: "top" }} />
      </Sheet>

      {/* Raise problem */}
      <Sheet
        visible={sheet === "problem"}
        title={t("ui.raiseProblem")}
        onClose={() => setSheet(null)}
        footer={<Btn label={t("ui.raiseProblem")} icon="flag-outline" onPress={() => void raise()} loading={busy === "problem"} disabled={!pText.trim()} />}
      >
        <Field label={t("ui.category")} value={pCategory} onChangeText={setPCategory} placeholder={t("ui.categoryHint")} />
        <Field label={t("ui.description")} value={pText} onChangeText={setPText} multiline style={{ minHeight: 80, textAlignVertical: "top" }} />
      </Sheet>
    </SafeAreaView>
  );
}
