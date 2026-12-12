import "@dreem-nest/i18n";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider } from "@dreem-nest/shared-ui";
import { useSyncRtlWithLocale } from "@dreem-nest/i18n";
import { SessionProvider } from "@/session";
import { AppDataProvider } from "@/data";

function AppStack(): React.JSX.Element {
  useSyncRtlWithLocale();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F4F2F8" } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="(app)" options={{ gestureEnabled: false }} />
      <Stack.Screen name="order/[id]" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="order/form" options={{ animation: "slide_from_bottom" }} />
    </Stack>
  );
}

export default function RootLayout(): React.JSX.Element {
  return (
    <ThemeProvider>
      <SessionProvider>
        <AppDataProvider>
          <StatusBar style="light" />
          <AppStack />
        </AppDataProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
