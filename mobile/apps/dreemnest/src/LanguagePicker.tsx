import { Alert, Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Text, useTheme } from "@dreem-nest/shared-ui";
import type { SupportedLocale } from "@dreem-nest/shared-types";
import { useSession } from "./session";

const OPTIONS: { code: SupportedLocale; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "ur", label: "اردو" },
];

/** Arabic / English / Urdu switcher, matching the web app's languages. */
export function LanguagePicker(): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { setLanguage } = useSession();

  async function pick(code: SupportedLocale): Promise<void> {
    if (code === i18n.language) return;
    const needsRestart = await setLanguage(code);
    if (needsRestart) Alert.alert(t("live.language"), t("live.restartForDirection"));
  }

  return (
    <View style={{ flexDirection: "row", gap: theme.spacing.sm, justifyContent: "center" }}>
      {OPTIONS.map((o) => {
        const active = o.code === i18n.language;
        return (
          <Pressable
            key={o.code}
            onPress={() => void pick(o.code)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 14,
              borderRadius: 999,
              borderWidth: 1.5,
              borderColor: theme.colors.primary,
              backgroundColor: active ? theme.colors.primary : "transparent",
            }}
          >
            <Text variant="bodyStrong" color={active ? theme.colors.textOnPrimary : theme.colors.primary}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
