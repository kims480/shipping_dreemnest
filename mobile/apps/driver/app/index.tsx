import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Card, ScreenLayout, Text, TextField, useTheme } from "@dreem-nest/shared-ui";
import { useSession, type LoginFailure } from "@/session";
import { LanguagePicker } from "@/LanguagePicker";

const FAILURE_KEYS: Record<LoginFailure, string> = {
  credentials: "live.loginError",
  network: "live.networkError",
  role: "live.notDriver",
};

/** Driver login against POST /auth/login; skips straight to jobs when a session is saved. */
export default function DriverLoginScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  const { ready, token, signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && token) router.replace("/jobs");
  }, [ready, token]);

  async function handleLogin(): Promise<void> {
    if (!email.trim() || !password) return;
    setBusy(true);
    setError(null);
    const failure = await signIn(email, password);
    setBusy(false);
    if (failure) setError(t(FAILURE_KEYS[failure]));
  }

  if (!ready || token) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.background }}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  return (
    <ScreenLayout header={{ title: t("driver.loginTitle"), subtitle: t("driver.loginSubtitle") }}>
      <Card style={{ gap: theme.spacing.md }}>
        <TextField
          label={t("live.email")}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <TextField
          label={t("common.password")}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="password"
          onSubmitEditing={() => void handleLogin()}
          error={error ?? undefined}
        />
        <Button label={t("common.login")} onPress={() => void handleLogin()} loading={busy} disabled={busy} />
      </Card>
      <LanguagePicker />
      <View style={{ alignItems: "center", marginTop: theme.spacing.md }}>
        <Text variant="caption" color={theme.colors.textSecondary}>
          {t("common.appName")}
        </Text>
      </View>
    </ScreenLayout>
  );
}
