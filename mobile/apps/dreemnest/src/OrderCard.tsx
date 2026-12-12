import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Text, palette } from "@dreem-nest/shared-ui";
import { isOpen, slaState, type ApiUser, type ApiWorkOrder } from "@dreem-nest/api-client";
import { Pill, ink, type Tone } from "./ui";
import { slaLabel } from "./sla";

export const SLA_TONE: Record<string, Tone> = { ON_TRACK: "green", AT_RISK: "amber", BREACHED: "red" };
const STATUS_TONE: Record<string, Tone> = { delivered: "green", cancelled: "gray", problem: "red" };

/** Dense work-order row: status strip, reference, type, SLA, customer · city · merchant, stage and driver. */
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
  const open = isOpen(wo);
  const state = slaState(wo);
  const driver = drivers?.find((d) => d.id === wo.assignedDriverId);
  const strip = !open ? ink.line : state === "BREACHED" ? "#C93A3A" : state === "AT_RISK" ? "#E0A622" : "#3FA34D";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        backgroundColor: pressed ? "#F7F5FA" : "#fff",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: ink.line,
        overflow: "hidden",
      })}
    >
      <View style={{ width: 3, backgroundColor: strip }} />
      <View style={{ flex: 1, paddingHorizontal: 11, paddingVertical: 9, gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text variant="bodyStrong" style={{ fontSize: 14, flex: 1 }} numberOfLines={1}>
            {wo.reference}
          </Text>
          <Pill label={t(wo.type === "return" ? "woType.RETURN" : "woType.NEW")} t={wo.type === "return" ? "lime" : "purple"} />
          {open ? (
            <Pill label={slaLabel(wo, t)} t={SLA_TONE[state]} icon="time-outline" />
          ) : (
            <Pill label={t(`status.${wo.status}`)} t={STATUS_TONE[wo.status] ?? "gray"} />
          )}
        </View>
        <Text variant="micro" color={ink.sub} style={{ fontSize: 12, fontWeight: "400" }} numberOfLines={1}>
          {wo.endCustomer?.fullName} · {wo.deliveryAddress?.city} · {wo.merchantName}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Ionicons name="git-commit-outline" size={12} color={palette.purple} />
          <Text variant="micro" color={palette.purple} style={{ fontSize: 11.5, flex: 1 }} numberOfLines={1}>
            {wo.currentStage ? t(`stage.${wo.currentStage}`) : "—"}
          </Text>
          {showDriver && open ? (
            <>
              <Ionicons name={driver ? "person-outline" : "alert-circle-outline"} size={12} color={driver ? ink.sub : "#A86F0E"} />
              <Text variant="micro" color={driver ? ink.sub : "#A86F0E"} style={{ fontSize: 11.5 }} numberOfLines={1}>
                {driver ? driver.fullName : t("live.unassigned")}
              </Text>
            </>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
