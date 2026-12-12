import type { ComponentProps, PropsWithChildren, ReactNode } from "react";
import { Pressable, RefreshControl, ScrollView, TextInput, View, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text, palette, useTheme } from "@dreem-nest/shared-ui";

export type IconName = ComponentProps<typeof Ionicons>["name"];

/** Tab screen scaffold: purple hero header, optional right action, scroll with pull-to-refresh. */
export function Screen({
  title,
  subtitle,
  right,
  refreshing,
  onRefresh,
  children,
  scroll = true,
  headerExtra,
}: PropsWithChildren<{
  title: string;
  subtitle?: string;
  right?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
  headerExtra?: ReactNode;
}>): React.JSX.Element {
  const theme = useTheme();
  const header = (
    <View style={{ backgroundColor: theme.colors.primary, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 18, gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text variant="h1" color={theme.colors.textOnPrimary}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" color={palette.purple100} style={{ marginTop: 2 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
      {headerExtra}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.primary }} edges={["top"]}>
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        {header}
        {scroll ? (
          <ScrollView
            contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
            refreshControl={
              onRefresh ? (
                <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
      </View>
    </SafeAreaView>
  );
}

/** White rounded panel with an optional title row and action link. */
export function Panel({
  title,
  action,
  onAction,
  children,
  style,
}: PropsWithChildren<{ title?: string; action?: string; onAction?: () => void; style?: ViewStyle }>): React.JSX.Element {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderRadius: 16,
          padding: 14,
          gap: 10,
          borderWidth: 1,
          borderColor: theme.colors.border,
        },
        style,
      ]}
    >
      {title ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text variant="bodyStrong">{title}</Text>
          {action ? (
            <Pressable onPress={onAction} hitSlop={8}>
              <Text variant="caption" color={theme.colors.primary}>
                {action}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const TONES = {
  purple: { fg: palette.purple, bg: palette.purple100 },
  red: { fg: palette.danger, bg: palette.dangerTint },
  amber: { fg: "#B7801A", bg: palette.warningTint },
  green: { fg: palette.success, bg: palette.successTint },
  blue: { fg: palette.info, bg: palette.infoTint },
  gray: { fg: palette.neutral600, bg: palette.neutral100 },
} as const;
export type Tone = keyof typeof TONES;

/** Compact KPI tile: icon, big number, label. Half-width in a 2-column grid. */
export function Kpi({
  icon,
  value,
  label,
  tone = "purple",
  onPress,
}: {
  icon: IconName;
  value: string | number;
  label: string;
  tone?: Tone;
  onPress?: () => void;
}): React.JSX.Element {
  const theme = useTheme();
  const c = TONES[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexBasis: "47%",
        flexGrow: 1,
        backgroundColor: theme.colors.surface,
        borderRadius: 16,
        padding: 14,
        gap: 8,
        borderWidth: 1,
        borderColor: theme.colors.border,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name={icon} size={18} color={c.fg} />
      </View>
      <Text variant="h1" style={{ fontSize: 28, lineHeight: 32 }}>
        {value}
      </Text>
      <Text variant="caption" color={theme.colors.textSecondary} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Labelled horizontal bar (value out of max). */
export function BarRow({ label, value, max, tone = "purple", suffix }: { label: string; value: number; max: number; tone?: Tone; suffix?: string }): React.JSX.Element {
  const theme = useTheme();
  const pct = max > 0 ? Math.max(value > 0 ? 4 : 0, Math.round((value / max) * 100)) : 0;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text variant="caption" style={{ flex: 1 }} numberOfLines={1}>
          {label}
        </Text>
        <Text variant="caption" color={theme.colors.textSecondary}>
          {suffix ?? value}
        </Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: palette.neutral100, overflow: "hidden" }}>
        <View style={{ width: `${pct}%`, height: 8, borderRadius: 4, backgroundColor: TONES[tone].fg }} />
      </View>
    </View>
  );
}

/** Small rounded label. */
export function Pill({ label, tone = "gray", icon }: { label: string; tone?: Tone; icon?: IconName }): React.JSX.Element {
  const c = TONES[tone];
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        alignSelf: "flex-start",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: c.bg,
      }}
    >
      {icon ? <Ionicons name={icon} size={12} color={c.fg} /> : null}
      <Text variant="micro" color={c.fg}>
        {label}
      </Text>
    </View>
  );
}

/** Horizontally scrolling filter chips. */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (key: T) => void;
}): React.JSX.Element {
  const theme = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingVertical: 7,
              paddingHorizontal: 12,
              borderRadius: 999,
              backgroundColor: on ? theme.colors.surface : "rgba(255,255,255,0.14)",
            }}
          >
            <Text variant="caption" color={on ? theme.colors.primary : theme.colors.textOnPrimary}>
              {o.label}
            </Text>
            {o.count !== undefined ? (
              <Text variant="micro" color={on ? theme.colors.primary : palette.purple100}>
                {o.count}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Search input styled for the purple header. */
export function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }): React.JSX.Element {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: theme.colors.surface,
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 44,
      }}
    >
      <Ionicons name="search" size={18} color={theme.colors.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.neutral400}
        autoCorrect={false}
        style={{ flex: 1, fontSize: 15, color: theme.colors.textPrimary, textAlign: "auto" }}
      />
      {value ? (
        <Pressable onPress={() => onChangeText("")} hitSlop={8}>
          <Ionicons name="close-circle" size={18} color={palette.neutral400} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Round avatar with initials. */
export function Avatar({ name, size = 40, tone = "purple" }: { name: string; size?: number; tone?: Tone }): React.JSX.Element {
  const c = TONES[tone];
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" }}>
      <Text variant="bodyStrong" color={c.fg} style={{ fontSize: size * 0.38 }}>
        {initials || "?"}
      </Text>
    </View>
  );
}

/** Icon + text button used for row actions (call, map, WhatsApp). */
export function ActionButton({
  icon,
  label,
  onPress,
  tone = "purple",
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: Tone;
  disabled?: boolean;
}): React.JSX.Element {
  const c = TONES[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: c.bg,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      })}
    >
      <Ionicons name={icon} size={16} color={c.fg} />
      <Text variant="caption" color={c.fg}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Centered empty-state message with an icon. */
export function Empty({ icon, text }: { icon: IconName; text: string }): React.JSX.Element {
  const theme = useTheme();
  return (
    <View style={{ alignItems: "center", gap: 8, paddingVertical: 32 }}>
      <Ionicons name={icon} size={36} color={palette.neutral400} />
      <Text variant="body" color={theme.colors.textSecondary} style={{ textAlign: "center" }}>
        {text}
      </Text>
    </View>
  );
}

/** Label/value line inside a panel. */
export function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }): React.JSX.Element {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Ionicons name={icon} size={16} color={theme.colors.textSecondary} />
      <Text variant="caption" color={theme.colors.textSecondary} style={{ width: 110 }}>
        {label}
      </Text>
      <Text variant="caption" style={{ flex: 1 }}>
        {value}
      </Text>
    </View>
  );
}
