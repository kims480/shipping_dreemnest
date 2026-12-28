import { useState } from "react";
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Text } from "@dreem-nest/shared-ui";
import { adminApi, type ApiWorkOrderType } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { errorText, useAppData } from "@/data";
import { Btn, Choice, Field, Panel, ink } from "@/ui";

/** Create a work order, or edit one when opened with ?id=… */
export default function OrderForm(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { token } = useSession();
  const { orders, upsertOrder } = useAppData();
  const existing = id ? orders.find((o) => o.id === id) : undefined;
  const editing = !!existing;

  const [type, setType] = useState<ApiWorkOrderType>(existing?.type ?? "new");
  const [merchant, setMerchant] = useState(existing?.merchantName ?? "");
  const [sla, setSla] = useState(String(existing?.slaHours ?? 48));
  const [name, setName] = useState(existing?.endCustomer.fullName ?? "");
  const [phone, setPhone] = useState(existing?.endCustomer.phone ?? "");
  const [city, setCity] = useState(existing?.deliveryAddress.city ?? "Riyadh");
  const [line, setLine] = useState(existing?.deliveryAddress.addressLine ?? "");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  const missing = {
    merchant: !merchant.trim(),
    name: !name.trim(),
    phone: phone.replace(/\D/g, "").length < 8,
    city: !city.trim(),
    sla: !(Number(sla) > 0),
  };
  const invalid = Object.values(missing).some(Boolean);

  async function save(): Promise<void> {
    setTried(true);
    if (invalid || !token) return;
    setBusy(true);
    try {
      if (editing && existing) {
        const updated = await adminApi.updateOrder(token, existing.id, {
          merchantName: merchant.trim(),
          slaHours: Number(sla),
          customer: { fullName: name.trim(), phone: phone.trim() },
          address: { addressLine: line.trim(), city: city.trim() },
        });
        upsertOrder(updated);
        router.back();
      } else {
        const created = await adminApi.createOrder(token, {
          type,
          merchantName: merchant.trim(),
          slaHours: Number(sla),
          customer: { fullName: name.trim(), phone: phone.trim(), address: { label: "Home", addressLine: line.trim(), city: city.trim() } },
        });
        upsertOrder(created);
        router.replace(`/order/${created.id}`);
      }
    } catch (err) {
      Alert.alert(t("ui.saveFailed"), errorText(err, t("live.loadError")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink.hero }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10 }}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name={i18n.dir() === "rtl" ? "arrow-forward" : "arrow-back"} size={22} color="#fff" />
        </Pressable>
        <Text variant="h2" color="#fff" style={{ flex: 1, fontSize: 19 }}>
          {editing ? t("ui.editOrder", { ref: existing?.reference }) : t("ui.newOrder")}
        </Text>
      </View>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: ink.bg }}>
        <ScrollView contentContainerStyle={{ padding: 12, gap: 10, paddingBottom: 40 + insets.bottom }} keyboardShouldPersistTaps="handled">
          <Panel title={t("ui.orderSection")}>
            {!editing ? (
              <Choice
                label={t("ui.type")}
                value={type}
                onChange={setType}
                options={[
                  { key: "new", label: t("woType.NEW") },
                  { key: "return", label: t("woType.RETURN") },
                ]}
              />
            ) : null}
            <Field label={t("live.merchant")} value={merchant} onChangeText={setMerchant} error={tried && missing.merchant ? t("ui.required") : undefined} />
            <Field
              label={t("ui.slaHours")}
              value={sla}
              onChangeText={(v) => setSla(v.replace(/[^\d]/g, ""))}
              keyboardType="number-pad"
              error={tried && missing.sla ? t("ui.required") : undefined}
            />
          </Panel>
          <Panel title={t("ui.customer")}>
            <Field label={t("ui.fullName")} value={name} onChangeText={setName} error={tried && missing.name ? t("ui.required") : undefined} />
            <Field
              label={t("ui.phone")}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+9665…"
              error={tried && missing.phone ? t("ui.invalidPhone") : undefined}
            />
          </Panel>
          <Panel title={t("ui.addressSection")}>
            <Field label={t("ui.city")} value={city} onChangeText={setCity} error={tried && missing.city ? t("ui.required") : undefined} />
            <Field label={t("ui.addressLine")} value={line} onChangeText={setLine} multiline style={{ minHeight: 60, textAlignVertical: "top" }} />
          </Panel>
          <Btn label={editing ? t("ui.saveChanges") : t("ui.createOrder")} icon={editing ? "save-outline" : "add-circle-outline"} onPress={() => void save()} loading={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
