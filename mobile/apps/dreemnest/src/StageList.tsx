import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Text, palette, useTheme } from "@dreem-nest/shared-ui";
import { orderedStages, type ApiStage, type ApiStageName } from "@dreem-nest/api-client";

/** Vertical timeline: done (check + time), current (highlighted), upcoming (muted). */
export function StageList({ stages, currentStage }: { stages: ApiStage[]; currentStage: ApiStageName | null }): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const fmt = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const list = orderedStages({ stages });

  return (
    <View>
      {list.map((s, i) => {
        const done = !!s.completedAt || (currentStage === "delivered" && s.name === "delivered");
        const current = s.name === currentStage && !done;
        const last = i === list.length - 1;
        const dotColor = done ? palette.success : current ? theme.colors.primary : palette.neutral200;
        const when = s.completedAt ?? (current ? s.enteredAt : null);
        return (
          <View key={s.id} style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ alignItems: "center", width: 22 }}>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: done ? palette.success : current ? theme.colors.primary : theme.colors.surface,
                  borderWidth: 2,
                  borderColor: dotColor,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {done ? <Ionicons name="checkmark" size={13} color="#fff" /> : current ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#fff" }} /> : null}
              </View>
              {!last ? <View style={{ width: 2, flex: 1, minHeight: 18, backgroundColor: done ? palette.success : palette.neutral200 }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: last ? 0 : 14 }}>
              <Text
                variant={current ? "bodyStrong" : "body"}
                color={current ? theme.colors.primary : done ? theme.colors.textPrimary : theme.colors.textSecondary}
                style={{ fontSize: 15 }}
              >
                {t(`stage.${s.name}`)}
              </Text>
              {when ? (
                <Text variant="micro" color={theme.colors.textSecondary}>
                  {fmt.format(new Date(when))}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
