import { useEffect, useState } from "react";
import { Linking, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Card, ScreenLayout, Text, TextField, WorkOrderTypeChip, palette, useTheme } from "@dreem-nest/shared-ui";
import { API_CONFIG, ApiError, backendApi, type ApiTrackedOrder } from "@dreem-nest/api-client";
import { homeFor, useSession } from "@/session";
import { LanguagePicker } from "@/LanguagePicker";
import { StageList } from "@/StageList";

/**
 * Landing screen for everyone: end customers track a shipment by reference
 * without an account. Signed-in staff are sent straight to their own screens.
 */
export default function TrackScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  const { ready, token, user } = useSession();
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<ApiTrackedOrder | null>(null);

  useEffect(() => {
    const home = user ? homeFor(user.role) : null;
    if (ready && token && home) router.replace(home);
  }, [ready, token, user]);

  async function track(): Promise<void> {
    if (!reference.trim()) return;
    setBusy(true);
    setError(null);
    setOrder(null);
    try {
      setOrder(await backendApi.track(reference));
    } catch (err) {
      setError(t(err instanceof ApiError && err.status === 404 ? "live.notFound" : "live.networkError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenLayout header={{ title: t("live.trackTitle"), subtitle: t("live.trackSubtitle") }}>
      <Card style={{ gap: theme.spacing.md }}>
        <TextField
          label={t("live.reference")}
          value={reference}
          onChangeText={setReference}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="DN-100291"
          onSubmitEditing={() => void track()}
          error={error ?? undefined}
        />
        <Button label={t("live.track")} onPress={() => void track()} loading={busy} disabled={busy} />
      </Card>

      {order ? (
        <Card style={{ gap: theme.spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text variant="h2">{order.reference}</Text>
            <WorkOrderTypeChip
              type={order.type === "return" ? "RETURN" : "NEW"}
              label={t(order.type === "return" ? "woType.RETURN" : "woType.NEW")}
            />
          </View>
          <Text variant="body" color={theme.colors.textSecondary}>
            {t("live.merchant")}: {order.merchantName}
          </Text>
          <Text variant="bodyStrong" color={order.status === "problem" ? palette.danger : theme.colors.primary}>
            {t("live.status")}: {t(`status.${order.status}`)}
          </Text>
          {order.endCustomer.fullName ? (
            <Text variant="body" color={theme.colors.textSecondary}>
              {t("live.recipient")}: {order.endCustomer.fullName} {order.endCustomer.phone}
              {order.deliveryAddress.city ? ` · ${order.deliveryAddress.city}` : ""}
            </Text>
          ) : null}
          <StageList stages={order.stages} currentStage={order.currentStage} />
        </Card>
      ) : null}

      <LanguagePicker />
      <Button label={t("live.staffLoginButton")} variant="ghost" onPress={() => router.push("/login")} />
      <Button label={t("live.privacy")} variant="ghost" onPress={() => void Linking.openURL(API_CONFIG.PRIVACY_URL)} />
    </ScreenLayout>
  );
}
