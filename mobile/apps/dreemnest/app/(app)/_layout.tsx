import { useEffect } from "react";
import type { ColorValue } from "react-native";
import { Tabs, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useSession } from "@/session";
import { useAppData } from "@/data";
import { ink } from "@/ui";

/**
 * Signed-in area. Staff: Dashboard · Orders · Problems · Team · More.
 * Drivers: My jobs · More.
 */
export default function AppTabs(): React.JSX.Element | null {
  const { t } = useTranslation();
  const { ready, token, user } = useSession();
  const { problems } = useAppData();
  const insets = useSafeAreaInsets();
  const driver = user?.role === "driver";
  const openProblems = problems.filter((p) => p.status !== "resolved").length;

  useEffect(() => {
    if (ready && !token) router.replace("/");
  }, [ready, token]);

  if (!ready || !token || !user) return null;

  const icon =
    (name: keyof typeof Ionicons.glyphMap) =>
    ({ color, focused }: { color: ColorValue; focused: boolean }) => (
      <Ionicons name={(focused ? name : `${String(name)}-outline`) as keyof typeof Ionicons.glyphMap} size={21} color={color as string} />
    );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ink.hero,
        tabBarInactiveTintColor: ink.faint,
        tabBarStyle: { height: 58 + insets.bottom, paddingBottom: 7 + insets.bottom, paddingTop: 5, borderTopColor: ink.line, backgroundColor: "#fff" },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: "700" },
        tabBarBadgeStyle: { backgroundColor: "#C93A3A", fontSize: 10 },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: t("ui.tabDashboard"), tabBarIcon: icon("grid"), href: driver ? null : undefined }} />
      <Tabs.Screen name="orders" options={{ title: t("ui.tabOrders"), tabBarIcon: icon("cube"), href: driver ? null : undefined }} />
      <Tabs.Screen
        name="problems"
        options={{ title: t("ui.problems"), tabBarIcon: icon("alert-circle"), href: driver ? null : undefined, tabBarBadge: openProblems || undefined }}
      />
      <Tabs.Screen name="jobs" options={{ title: t("ui.tabJobs"), tabBarIcon: icon("car"), href: driver ? undefined : null }} />
      <Tabs.Screen name="team" options={{ title: t("ui.tabTeam"), tabBarIcon: icon("people"), href: driver ? null : undefined }} />
      <Tabs.Screen name="more" options={{ title: t("ui.tabMore"), tabBarIcon: icon("menu") }} />
    </Tabs>
  );
}
