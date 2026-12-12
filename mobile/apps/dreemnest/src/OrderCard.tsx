import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Text, palette, useTheme } from "@dreem-nest/shared-ui";
import { isOpen, slaState, type ApiUser, type ApiWorkOrder } from "@dreem-nest/api-client";
import { Pill, type Tone } from "./ui";
import { slaLabel } from "./sla";

const SLA_TONE: Record<string, Tone> = { ON_TRACK: "green", AT_RISK: "amber", BREACHED: "red" };

/** Compact work-order row: reference, type, SLA, customer, stage and driver. */
export function OrderCard({
  wo,
  drivers,
  onPress,
  showDriver = true,
}: {
  wo: ApiWorkOrder;
  drivers?: ApiUser[];
  onPress: () => void;
  showDriver?: boolean;
}): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useTheme();
  const open = isOpen(wo);
  const state = slaState(wo);
  const driver = drivers?.find((d) => d.id === wo.assignedDriverId);
  const accent = !open ? palette.neutral200 : state === "BREACHED" ? palette.danger : state === "AT_RISK" ? palette.warning : palette.success;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        backgroundColor: theme.colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: theme.colors.border,
        overflow: "hidden",
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ width: 4, backgroundColor: accent }} />
      <View style={{ flex: 1, padding: 12, gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text variant="bodyStrong" style={{ flex: 1 }}>
            {wo.reference}
          </Text>
          <Pill label={t(wo.type === "return" ? "woType.RETURN" : "woType.NEW")} tone={wo.type === "return" ? "green" : "purple"} />
          {open ? (
            <Pill label={slaLabel(wo, t)} tone={SLA_TONE[state]} icon="time-outline" />
          ) : (
            <Pill label={t(`status.${wo.status}`)} tone={wo.status === "delivered" ? "green" : "gray"} />
          )}
        </View>
        <Text variant="caption" color={theme.colors.textSecondary} numberOfLines={1}>
          {wo.endCustomer?.fullName} · {wo.deliveryAddress?.city} · {wo.merchantName}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Ionicons name="git-commit-outline" size={14} color={theme.colors.primary} />
          <Text variant="caption" color={theme.colors.primary} style={{ flex: 1 }} numberOfLines={1}>
            {wo.currentStage ? t(`stage.${wo.currentStage}`) : "—"}
          </Text>
          {showDriver && open ? (
            <>
              <Ionicons
                name={driver ? "person-circle-outline" : "alert-circle-outline"}
                size={14}
                color={driver ? theme.colors.textSecondary : palette.warning}
              />
              <Text variant="caption" color={driver ? theme.colors.textSecondary : "#B7801A"} numberOfLines={1}>
                {driver ? driver.fullName : t("live.unassigned")}
              </Text>
            </>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
