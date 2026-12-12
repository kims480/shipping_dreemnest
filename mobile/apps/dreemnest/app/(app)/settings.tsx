import { Alert, Pressable, View } from "react-native";
import { router } from "expo-router";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Text, palette, useTheme } from "@dreem-nest/shared-ui";
import { API_CONFIG } from "@dreem-nest/api-client";
import { useSession } from "@/session";
import { LanguagePicker } from "@/LanguagePicker";
import { Avatar, InfoRow, Panel, Pill, Screen } from "@/ui";

/** Profile, language, app info and sign out. */
export default function Settings(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user, signOut } = useSession();
  const version = Constants.expoConfig?.version ?? "—";

  const logout = () =>
    Alert.alert(t("ui.logoutConfirm"), "", [
      { text: t("ui.close"), style: "cancel" },
      { text: t("common.logout"), style: "destructive", onPress: () => void signOut().then(() => router.replace("/")) },
    ]);

  return (
    <Screen title={t("ui.tabSettings")}>
      <Panel>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Avatar name={user?.fullName ?? ""} size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="h2">{user?.fullName}</Text>
            <Text variant="caption" color={theme.colors.textSecondary}>
              {user?.email}
            </Text>
            {user ? <Pill label={t(`role.${user.role}`)} tone="purple" /> : null}
          </View>
        </View>
      </Panel>

      <Panel title={t("live.language")}>
        <LanguagePicker />
      </Panel>

      <Panel>
        <InfoRow icon="information-circle-outline" label={t("ui.appVersion")} value={version} />
        <InfoRow icon="server-outline" label={t("ui.server")} value={API_CONFIG.BASE_URL.replace(/^https?:\/\//, "")} />
      </Panel>

      <Pressable
        onPress={logout}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          paddingVertical: 14,
          borderRadius: 14,
          backgroundColor: palette.dangerTint,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Ionicons name="log-out-outline" size={20} color={palette.danger} />
        <Text variant="bodyStrong" color={palette.danger}>
          {t("common.logout")}
        </Text>
      </Pressable>
    </Screen>
  );
}
