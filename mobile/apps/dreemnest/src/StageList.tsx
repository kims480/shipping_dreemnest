import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Text, useTheme } from "@dreem-nest/shared-ui";
import { orderedStages, type ApiStage, type ApiStageName } from "@dreem-nest/api-client";

/** Stage-by-stage progress: ✓ done, ● current, ○ upcoming. */
export function StageList({ stages, currentStage }: { stages: ApiStage[]; currentStage: ApiStageName | null }): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.xs }}>
      {orderedStages({ stages }).map((s) => {
        const done = !!s.completedAt || (currentStage === "delivered" && s.name === "delivered");
        const current = s.name === currentStage && !done;
        return (
          <Text
            key={s.id}
            variant={current ? "bodyStrong" : "body"}
            color={done ? theme.colors.textSecondary : current ? theme.colors.primary : undefined}
          >
            {done ? "✓ " : current ? "● " : "○ "}
            {t(`stage.${s.name}`)}
          </Text>
        );
      })}
    </View>
  );
}
