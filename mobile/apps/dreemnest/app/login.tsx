import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Card, ScreenLayout, Text, TextField, useTheme } from "@dreem-nest/shared-ui";
import { homeFor, useSession, type LoginFailure } from "@/session";
import { LanguagePicker } from "@/LanguagePicker";

const FAILURE_KEYS: Record<LoginFailure, string> = {
  credentials: "live.loginError",
  network: "live.networkError",
  role: "live.notStaff",
};

/** Staff login (drivers, DFPs, operations) against POST /auth/login; each role goes to its own screens. */
export default function StaffLoginScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  const { ready, token, user, signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const home = user ? homeFor(user.role) : null;
    if (ready && token && home) router.replace(home);
  }, [ready, token, user]);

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
    <ScreenLayout header={{ title: t("live.staffLogin"), subtitle: t("live.staffLoginSubtitle") }}>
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
