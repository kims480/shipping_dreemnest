import type { ComponentProps, PropsWithChildren, ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, palette, useTheme } from "@dreem-nest/shared-ui";

export type IconName = ComponentProps<typeof Ionicons>["name"];

/** Brand tokens for the dense "hero" look: deep purple chrome, lime accent, quiet neutrals. */
export const ink = {
  hero: "#2E1A47",
  heroSoft: "#3D2560",
  heroLine: "rgba(255,255,255,0.10)",
  heroMuted: "rgba(255,255,255,0.62)",
  lime: "#B5D335",
  bg: "#F4F2F8",
  line: "#E7E3EE",
  sub: "#6F6A7C",
  faint: "#A8A2B5",
};

const TONES = {
  purple: { fg: "#4B2E6F", bg: "#EEE7F6" },
  red: { fg: "#C93A3A", bg: "#FBE4E4" },
  amber: { fg: "#A86F0E", bg: "#FBF1DA" },
  green: { fg: "#2F8A3C", bg: "#E3F4E6" },
  blue: { fg: "#2F67BE", bg: "#E2EBFA" },
  gray: { fg: "#5F5A6B", bg: "#EFEDF3" },
  lime: { fg: "#4E5E10", bg: "#EEF6CF" },
} as const;
export type Tone = keyof typeof TONES;
export const tone = (t: Tone) => TONES[t];

/* ───────────────────────────── Screen chrome ───────────────────────────── */

/** Compact hero header + scrollable body with pull to refresh. */
export function Screen({
  title,
  subtitle,
  right,
  refreshing,
  onRefresh,
  children,
  scroll = true,
  headerExtra,
  fab,
}: PropsWithChildren<{
  title: string;
  subtitle?: string;
  right?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
  headerExtra?: ReactNode;
  fab?: ReactNode;
}>): React.JSX.Element {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink.hero }} edges={["top"]}>
      <View style={{ flex: 1, backgroundColor: ink.bg }}>
        <View style={{ backgroundColor: ink.hero, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 }}>
            <View style={{ flex: 1 }}>
              <Text variant="h2" color="#fff" style={{ fontSize: 20, lineHeight: 24 }} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text variant="micro" color={ink.heroMuted} style={{ fontSize: 12, fontWeight: "500", marginTop: 1 }} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {right}
          </View>
          {headerExtra}
        </View>
        {scroll ? (
          <ScrollView
            contentContainerStyle={{ padding: 12, gap: 10, paddingBottom: 96 }}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} colors={[palette.purple]} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
        {fab}
      </View>
    </SafeAreaView>
  );
}

/** Round translucent icon button for the purple header. */
export function HeaderButton({ icon, onPress, label }: { icon: IconName; onPress: () => void; label?: string }): React.JSX.Element {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.12)",
      })}
    >
      <Ionicons name={icon} size={19} color="#fff" />
    </Pressable>
  );
}

/** Floating "+" action. */
export function Fab({ onPress, icon = "add", label }: { onPress: () => void; icon?: IconName; label?: string }): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        position: "absolute",
        end: 16,
        bottom: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        height: 48,
        paddingHorizontal: label ? 18 : 0,
        width: label ? undefined : 48,
        justifyContent: "center",
        borderRadius: 24,
        backgroundColor: ink.lime,
        opacity: pressed ? 0.85 : 1,
        shadowColor: "#000",
        shadowOpacity: 0.18,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 5,
      })}
    >
      <Ionicons name={icon} size={22} color={ink.hero} />
      {label ? (
        <Text variant="bodyStrong" color={ink.hero} style={{ fontSize: 14 }}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

/* ───────────────────────────── Surfaces ───────────────────────────── */

/** White section with a small uppercase title and optional action link. */
export function Panel({
  title,
  action,
  onAction,
  children,
  style,
  dense,
}: PropsWithChildren<{ title?: string; action?: string; onAction?: () => void; style?: ViewStyle; dense?: boolean }>): React.JSX.Element {
  return (
    <View style={[{ backgroundColor: "#fff", borderRadius: 14, padding: dense ? 0 : 12, gap: 8, borderWidth: 1, borderColor: ink.line, overflow: "hidden" }, style]}>
      {title ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: dense ? 12 : 0, paddingTop: dense ? 10 : 0 }}>
          <Text variant="micro" color={ink.sub} style={{ fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase" }}>
            {title}
          </Text>
          {action ? (
            <Pressable onPress={onAction} hitSlop={8}>
              <Text variant="micro" color={palette.purple} style={{ fontSize: 12 }}>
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

/** Dense KPI cell: value, label and an optional delta/hint line. Three per row. */
export function Stat({
  icon,
  value,
  label,
  t = "purple",
  hint,
  onPress,
}: {
  icon: IconName;
  value: string | number;
  label: string;
  t?: Tone;
  hint?: string;
  onPress?: () => void;
}): React.JSX.Element {
  const c = TONES[t];
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexBasis: "31%",
        flexGrow: 1,
        backgroundColor: "#fff",
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 10,
        gap: 4,
        borderWidth: 1,
        borderColor: ink.line,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ width: 22, height: 22, borderRadius: 7, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name={icon} size={13} color={c.fg} />
        </View>
        <Text variant="micro" color={ink.sub} style={{ flex: 1, fontSize: 11 }} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text variant="h2" style={{ fontSize: 22, lineHeight: 26 }} color={c.fg === TONES.purple.fg ? palette.ink : c.fg}>
        {value}
      </Text>
      {hint ? (
        <Text variant="micro" color={ink.faint} style={{ fontSize: 10 }} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Labelled thin bar. */
export function BarRow({ label, value, max, t = "purple", suffix }: { label: string; value: number; max: number; t?: Tone; suffix?: string }): React.JSX.Element {
  const pct = max > 0 ? Math.max(value > 0 ? 3 : 0, Math.round((value / max) * 100)) : 0;
  return (
    <View style={{ gap: 3 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        <Text variant="caption" style={{ flex: 1, fontSize: 12 }} numberOfLines={1}>
          {label}
        </Text>
        <Text variant="caption" color={ink.sub} style={{ fontSize: 12 }}>
          {suffix ?? value}
        </Text>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: "#EFEDF3", overflow: "hidden" }}>
        <View style={{ width: `${pct}%`, height: 6, borderRadius: 3, backgroundColor: TONES[t].fg }} />
      </View>
    </View>
  );
}

/** Small rounded label. */
export function Pill({ label, t = "gray", icon }: { label: string; t?: Tone; icon?: IconName }): React.JSX.Element {
  const c = TONES[t];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 3, alignSelf: "flex-start", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: c.bg }}>
      {icon ? <Ionicons name={icon} size={11} color={c.fg} /> : null}
      <Text variant="micro" color={c.fg} style={{ fontSize: 10.5 }}>
        {label}
      </Text>
    </View>
  );
}

/** Horizontally scrolling filter chips for the header. */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (key: T) => void;
}): React.JSX.Element {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingVertical: 5,
              paddingHorizontal: 10,
              borderRadius: 8,
              backgroundColor: on ? ink.lime : "rgba(255,255,255,0.10)",
            }}
          >
            <Text variant="micro" color={on ? ink.hero : "#fff"} style={{ fontSize: 12 }}>
              {o.label}
            </Text>
            {o.count !== undefined ? (
              <View style={{ minWidth: 18, paddingHorizontal: 4, borderRadius: 5, backgroundColor: on ? "rgba(46,26,71,0.14)" : "rgba(255,255,255,0.14)", alignItems: "center" }}>
                <Text variant="micro" color={on ? ink.hero : "#fff"} style={{ fontSize: 10.5 }}>
                  {o.count}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Search input for the header. */
export function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }): React.JSX.Element {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(255,255,255,0.10)", borderRadius: 10, paddingHorizontal: 10, height: 38 }}>
      <Ionicons name="search" size={16} color={ink.heroMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={ink.heroMuted}
        autoCorrect={false}
        style={{ flex: 1, fontSize: 14, color: "#fff", textAlign: "auto", paddingVertical: 0 }}
      />
      {value ? (
        <Pressable onPress={() => onChangeText("")} hitSlop={8}>
          <Ionicons name="close-circle" size={16} color={ink.heroMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Round avatar with initials. */
export function Avatar({ name, size = 36, t = "purple" }: { name: string; size?: number; t?: Tone }): React.JSX.Element {
  const c = TONES[t];
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" }}>
      <Text variant="bodyStrong" color={c.fg} style={{ fontSize: size * 0.38, lineHeight: size * 0.5 }}>
        {initials || "?"}
      </Text>
    </View>
  );
}

/** Icon + label button used for row actions (call, map, WhatsApp, edit…). */
export function ActionButton({
  icon,
  label,
  onPress,
  t = "purple",
  disabled,
  solid,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  t?: Tone;
  disabled?: boolean;
  solid?: boolean;
}): React.JSX.Element {
  const c = TONES[t];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
        paddingVertical: 9,
        borderRadius: 10,
        backgroundColor: solid ? c.fg : c.bg,
        opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
      })}
    >
      <Ionicons name={icon} size={15} color={solid ? "#fff" : c.fg} />
      <Text variant="micro" color={solid ? "#fff" : c.fg} style={{ fontSize: 12.5 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Centered empty-state message. */
export function Empty({ icon, text }: { icon: IconName; text: string }): React.JSX.Element {
  return (
    <View style={{ alignItems: "center", gap: 6, paddingVertical: 28, paddingHorizontal: 16 }}>
      <Ionicons name={icon} size={30} color={ink.faint} />
      <Text variant="caption" color={ink.sub} style={{ textAlign: "center" }}>
        {text}
      </Text>
    </View>
  );
}

/** Label/value line. */
export function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }): React.JSX.Element {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 2 }}>
      <Ionicons name={icon} size={14} color={ink.faint} />
      <Text variant="caption" color={ink.sub} style={{ width: 104, fontSize: 12.5 }}>
        {label}
      </Text>
      <Text variant="caption" style={{ flex: 1, fontSize: 12.5 }}>
        {value}
      </Text>
    </View>
  );
}

/** Tappable dense list row: leading element, title + subtitle, trailing element. */
export function Row({
  leading,
  title,
  subtitle,
  trailing,
  onPress,
  last,
  muted,
}: {
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  muted?: boolean;
}): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: pressed ? "#F7F5FA" : "#fff",
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: ink.line,
        opacity: muted ? 0.55 : 1,
      })}
    >
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" style={{ fontSize: 14, lineHeight: 18 }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="micro" color={ink.sub} style={{ fontSize: 12, fontWeight: "400" }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress ? <Ionicons name="chevron-forward" size={16} color={ink.faint} style={{ transform: [{ scaleX: 1 }] }} /> : null}
    </Pressable>
  );
}

/* ───────────────────────────── Forms ───────────────────────────── */

/** Compact labelled text input. */
export function Field({ label, error, ...rest }: TextInputProps & { label: string; error?: string }): React.JSX.Element {
  return (
    <View style={{ gap: 4 }}>
      <Text variant="micro" color={ink.sub} style={{ fontSize: 11.5 }}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={ink.faint}
        {...rest}
        style={[
          {
            borderWidth: 1,
            borderColor: error ? "#C93A3A" : ink.line,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: Platform.OS === "android" ? 7 : 10,
            fontSize: 14.5,
            color: palette.ink,
            backgroundColor: "#FBFAFD",
            textAlign: "auto",
          },
          rest.style,
        ]}
      />
      {error ? (
        <Text variant="micro" color="#C93A3A" style={{ fontSize: 11 }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Single choice as wrapping chips. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}): React.JSX.Element {
  return (
    <View style={{ gap: 5 }}>
      <Text variant="micro" color={ink.sub} style={{ fontSize: 11.5 }}>
        {label}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {options.map((o) => {
          const on = o.key === value;
          return (
            <Pressable
              key={o.key}
              onPress={() => onChange(o.key)}
              style={{
                paddingVertical: 6,
                paddingHorizontal: 11,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: on ? palette.purple : ink.line,
                backgroundColor: on ? palette.purple : "#fff",
              }}
            >
              <Text variant="micro" color={on ? "#fff" : palette.ink} style={{ fontSize: 12.5 }}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Solid primary / outline / danger button. */
export function Btn({
  label,
  onPress,
  kind = "primary",
  icon,
  loading,
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "outline" | "danger" | "lime";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
}): React.JSX.Element {
  const bg = kind === "primary" ? palette.purple : kind === "danger" ? "#FBE4E4" : kind === "lime" ? ink.lime : "#fff";
  const fg = kind === "primary" ? "#fff" : kind === "danger" ? "#C93A3A" : kind === "lime" ? ink.hero : palette.purple;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        height: 44,
        borderRadius: 11,
        backgroundColor: bg,
        borderWidth: kind === "outline" ? 1 : 0,
        borderColor: ink.line,
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        flexGrow: 1,
      })}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={17} color={fg} /> : null}
      <Text variant="bodyStrong" color={fg} style={{ fontSize: 14.5 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Bottom sheet with a title, scrollable body and sticky footer. */
export function Sheet({
  visible,
  title,
  onClose,
  children,
  footer,
}: PropsWithChildren<{ visible: boolean; title: string; onClose: () => void; footer?: ReactNode }>): React.JSX.Element {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(20,10,35,0.45)" }} onPress={onClose} />
        <View style={{ backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "88%", paddingBottom: Math.max(insets.bottom, 12) }}>
          <View style={{ alignItems: "center", paddingTop: 8 }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: ink.line }} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10 }}>
            <Text variant="h2" style={{ flex: 1, fontSize: 18 }}>
              {title}
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={ink.sub} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 12 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 8 }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Inline error banner. */
export function ErrorNote({ text }: { text: string }): React.JSX.Element {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, padding: 10, borderRadius: 10, backgroundColor: "#FBE4E4" }}>
      <Ionicons name="alert-circle" size={16} color="#C93A3A" />
      <Text variant="caption" color="#C93A3A" style={{ flex: 1, fontSize: 12.5 }}>
        {text}
      </Text>
    </View>
  );
}
