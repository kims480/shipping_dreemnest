import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, RefreshControl, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Text, palette } from "@dreem-nest/shared-ui";
import { adminApi, type ApiProblem, type ApiProblemStatus } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { errorText, useAppData } from "@/data";
import { Btn, Empty, Field, FilterChips, InfoRow, Pill, Screen, SearchBar, Sheet, ink, type Tone } from "@/ui";

type F = "active" | ApiProblemStatus | "all";
const STATUS_TONE: Record<ApiProblemStatus, Tone> = { open: "red", in_review: "amber", escalated: "purple", resolved: "green" };
const SOURCE_ICON: Record<ApiProblem["source"], keyof typeof Ionicons.glyphMap> = {
  sla_breach: "alarm-outline",
  end_customer_complaint: "chatbubble-ellipses-outline",
  dfp_reported: "flag-outline",
  merchant_reported: "storefront-outline",
};

/** Problems inbox: filter, read, resolve with notes, jump to the order. */
export default function Problems(): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const { token } = useSession();
  const { problems, orders, setProblems, loading, refreshing, refresh } = useAppData();
  const params = useLocalSearchParams<{ focus?: string }>();
  const [filter, setFilter] = useState<F>("active");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<ApiProblem | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const fmt = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const refOf = (woId: string) => orders.find((o) => o.id === woId)?.reference ?? "—";

  useEffect(() => {
    const p = params.focus ? problems.find((x) => x.id === params.focus) : undefined;
    if (p) {
      setSel(p);
      setNotes(p.resolutionNotes ?? "");
    }
  }, [params.focus, problems]);

  const match = (p: ApiProblem, f: F) => (f === "all" ? true : f === "active" ? p.status !== "resolved" : p.status === f);
  const counts = useMemo(
    () => Object.fromEntries((["active", "open", "in_review", "escalated", "resolved", "all"] as F[]).map((f) => [f, problems.filter((p) => match(p, f)).length])) as Record<F, number>,
    [problems]
  );
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return problems
      .filter((p) => match(p, filter))
      .filter((p) => !s || [p.category, p.description, refOf(p.workOrderId)].some((v) => v.toLowerCase().includes(s)))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problems, filter, q, orders]);

  async function resolve(): Promise<void> {
    if (!token || !sel) return;
    setBusy(true);
    try {
      const updated = await adminApi.resolveProblem(token, sel.id, notes.trim() || t("ui.resolved"));
      setProblems(problems.map((p) => (p.id === sel.id ? { ...p, ...updated } : p)));
      setSel(null);
    } catch (err) {
      Alert.alert(t("ui.saveFailed"), errorText(err, t("live.loadError")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      title={t("ui.problems")}
      subtitle={t("ui.problemsSub", { open: counts.active, total: problems.length })}
      scroll={false}
      headerExtra={
        <View style={{ gap: 8 }}>
          <SearchBar value={q} onChangeText={setQ} placeholder={t("ui.searchProblems")} />
          <FilterChips
            value={filter}
            onChange={setFilter}
            options={(["active", "open", "in_review", "escalated", "resolved", "all"] as F[]).map((f) => ({
              key: f,
              label: f === "active" ? t("ui.fActive") : f === "all" ? t("ui.fAll") : t(`problem.${f}`),
              count: counts[f],
            }))}
          />
        </View>
      }
    >
      {loading ? (
        <ActivityIndicator color={palette.purple} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 12, gap: 7, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[palette.purple]} />}
          ListEmptyComponent={<Empty icon="happy-outline" text={t("ui.noProblems")} />}
          renderItem={({ item: p }) => (
            <View style={{ backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: ink.line, padding: 11, gap: 5 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Ionicons name={SOURCE_ICON[p.source]} size={16} color={palette.purple} />
                <Text variant="bodyStrong" style={{ flex: 1, fontSize: 14 }} numberOfLines={1}>
                  {p.category}
                </Text>
                <Pill label={t(`problem.${p.status}`)} t={STATUS_TONE[p.status]} />
              </View>
              <Text variant="caption" color={ink.sub} style={{ fontSize: 12.5 }} numberOfLines={2}>
                {p.description}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text variant="micro" color={palette.purple} style={{ fontSize: 11.5 }} onPress={() => router.push(`/order/${p.workOrderId}`)}>
                  {refOf(p.workOrderId)}
                </Text>
                <Text variant="micro" color={ink.faint} style={{ fontSize: 11, flex: 1 }}>
                  {t(`source.${p.source}`)} · {fmt.format(new Date(p.createdAt))}
                </Text>
                <Text
                  variant="micro"
                  color={palette.purple}
                  style={{ fontSize: 12 }}
                  onPress={() => {
                    setSel(p);
                    setNotes(p.resolutionNotes ?? "");
                  }}
                >
                  {p.status === "resolved" ? t("ui.view") : t("ui.resolve")}
                </Text>
              </View>
            </View>
          )}
        />
      )}

      <Sheet
        visible={!!sel}
        title={sel?.category ?? ""}
        onClose={() => setSel(null)}
        footer={
          sel ? (
            <>
              <Btn label={t("ui.openOrder")} kind="outline" icon="cube-outline" onPress={() => { const id = sel.workOrderId; setSel(null); router.push(`/order/${id}`); }} />
              {sel.status !== "resolved" ? <Btn label={t("ui.resolve")} icon="checkmark-circle-outline" onPress={() => void resolve()} loading={busy} /> : null}
            </>
          ) : null
        }
      >
        {sel ? (
          <>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Pill label={t(`problem.${sel.status}`)} t={STATUS_TONE[sel.status]} />
              <Pill label={t(`source.${sel.source}`)} t="gray" icon={SOURCE_ICON[sel.source]} />
            </View>
            <Text variant="body" style={{ fontSize: 14 }}>
              {sel.description}
            </Text>
            <InfoRow icon="cube-outline" label={t("ui.order")} value={refOf(sel.workOrderId)} />
            <InfoRow icon="calendar-outline" label={t("ui.created")} value={fmt.format(new Date(sel.createdAt))} />
            {sel.resolvedAt ? <InfoRow icon="checkmark-done-outline" label={t("ui.resolved")} value={fmt.format(new Date(sel.resolvedAt))} /> : null}
            {sel.status === "resolved" ? (
              <InfoRow icon="document-text-outline" label={t("ui.resolution")} value={sel.resolutionNotes ?? "—"} />
            ) : (
              <Field label={t("ui.resolution")} value={notes} onChangeText={setNotes} multiline style={{ minHeight: 70, textAlignVertical: "top" }} />
            )}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
