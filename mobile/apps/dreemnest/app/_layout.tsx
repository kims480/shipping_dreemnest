import "@dreem-nest/i18n";
import { Pressable } from "react-native";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTranslation } from "react-i18next";
import { ThemeProvider, Text, theme } from "@dreem-nest/shared-ui";
import { useSyncRtlWithLocale } from "@dreem-nest/i18n";
import { SessionProvider, useSession } from "@/session";

function LogoutButton(): React.JSX.Element {
  const { t } = useTranslation();
  const { signOut } = useSession();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        void signOut().then(() => router.replace("/"));
      }}
      hitSlop={10}
    >
      <Text variant="bodyStrong" color={theme.colors.textOnPrimary}>
        {t("common.logout")}
      </Text>
    </Pressable>
  );
}

function AppStack(): React.JSX.Element {
  const { t } = useTranslation();
  useSyncRtlWithLocale();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.primary },
        headerTintColor: theme.colors.textOnPrimary,
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      <Stack.Screen name="index" options={{ title: t("common.appName"), headerShown: false }} />
      <Stack.Screen name="login" options={{ title: t("live.staffLogin"), headerShown: false }} />
      <Stack.Screen
        name="driver/index"
        options={{ title: t("driver.myJobs"), headerBackVisible: false, headerRight: () => <LogoutButton /> }}
      />
      <Stack.Screen name="driver/[jobId]" options={{ title: t("driver.jobDetail") }} />
      <Stack.Screen
        name="dfp/index"
        options={{ title: t("live.dfpQueue"), headerBackVisible: false, headerRight: () => <LogoutButton /> }}
      />
      <Stack.Screen name="dfp/[woId]" options={{ title: t("live.signOff") }} />
    </Stack>
  );
}

export default function RootLayout(): React.JSX.Element {
  return (
    <ThemeProvider>
      <SessionProvider>
        <StatusBar style="light" />
        <AppStack />
      </SessionProvider>
    </ThemeProvider>
  );
}
