import { useEffect } from "react";
import { Tabs, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { palette, theme } from "@dreem-nest/shared-ui";
import { useSession } from "@/session";

/**
 * Signed-in area. Bottom tabs depend on the role:
 * staff (admin, dispatch, DFP, warehouse): Dashboard · Orders · Team · Settings
 * driver: My jobs · Settings
 */
export default function AppTabs(): React.JSX.Element | null {
  const { t } = useTranslation();
  const { ready, token, user } = useSession();
  const driver = user?.role === "driver";

  useEffect(() => {
    if (ready && !token) router.replace("/");
  }, [ready, token]);

  if (!ready || !token || !user) return null;

  const icon =
    (name: keyof typeof Ionicons.glyphMap) =>
    ({ color, focused }: { color: string; focused: boolean }) => (
      <Ionicons name={(focused ? name : `${String(name)}-outline`) as keyof typeof Ionicons.glyphMap} size={22} color={color} />
    );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: palette.neutral400,
        tabBarStyle: { height: 62, paddingBottom: 8, paddingTop: 6, borderTopColor: palette.neutral200 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: t("ui.tabDashboard"), tabBarIcon: icon("grid"), href: driver ? null : undefined }} />
      <Tabs.Screen name="orders" options={{ title: t("ui.tabOrders"), tabBarIcon: icon("cube"), href: driver ? null : undefined }} />
      <Tabs.Screen name="jobs" options={{ title: t("ui.tabJobs"), tabBarIcon: icon("car"), href: driver ? undefined : null }} />
      <Tabs.Screen name="team" options={{ title: t("ui.tabTeam"), tabBarIcon: icon("people"), href: driver ? null : undefined }} />
      <Tabs.Screen name="settings" options={{ title: t("ui.tabSettings"), tabBarIcon: icon("settings") }} />
    </Tabs>
  );
}
