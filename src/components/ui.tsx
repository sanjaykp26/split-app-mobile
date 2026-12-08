import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { expenseCategory } from '@/lib/category';
import { ME, type Group, type GroupIcon } from '@/lib/ledger';
import { initials } from '@/lib/format';
import { useStore } from '@/lib/store';
import { CATEGORY_ICON, Icon, type IconName } from './icons';
import { fonts, type Colors } from './theme';
import { useStyles, useTheme } from './appearance';

export const GROUP_ICON: Record<GroupIcon, IconName> = {
  trip: 'trip',
  home: 'house',
  food: 'bowl',
  other: 'receipt',
};

/** Leaves the current screen, also when it was opened directly by link. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function confirm(title: string, message: string, action: string, onConfirm: () => void) {
  // React Native's Alert does nothing on the web.
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}

/** A scrolling page with an optional bar pinned to the bottom. */
export function Screen({
  children,
  footer,
  floating,
}: {
  children: ReactNode;
  footer?: ReactNode;
  floating?: ReactNode;
}) {
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 20, paddingBottom: floating ? 110 : 28 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {floating}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>{footer}</View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.round, pressed && styles.pressed]}
    >
      <Icon name={icon} color={colors.text} width={2} />
    </Pressable>
  );
}

export function Header({
  title,
  subtitle,
  icon = 'back',
}: {
  title: string;
  subtitle?: string;
  icon?: 'back' | 'close';
}) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.header}>
      <RoundButton icon={icon} label={icon === 'back' ? 'Back' : 'Close'} onPress={goBack} />
      <View style={styles.headerText}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.small} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.headerSpacer} />
    </View>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  const styles = useStyles(makeStyles);
  return <Text style={styles.heading}>{children}</Text>;
}

export function PageTitle({ children }: { children: ReactNode }) {
  const styles = useStyles(makeStyles);
  return <Text style={styles.pageTitle}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles(makeStyles);
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Empty({ children }: { children: ReactNode }) {
  const styles = useStyles(makeStyles);
  return <Text style={styles.empty}>{children}</Text>;
}

export function Field({
  label,
  error,
  style,
  ...props
}: TextInputProps & { label?: string; error?: string | null }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.field}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        style={[styles.input, style]}
        placeholderTextColor={colors.faint}
        accessibilityLabel={label ?? props.placeholder}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Button({
  label,
  onPress,
  disabled,
  variant = 'primary',
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'outline' | 'danger';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const text: TextStyle = {
    color: variant === 'primary' ? colors.onAccent : variant === 'danger' ? colors.negative : colors.text,
  };
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' ? styles.primary : styles.outline,
        style,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, text]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: [T, string][];
  value: T;
  onChange: (value: T) => void;
}) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map(([id, label]) => (
        <Pressable
          key={id}
          onPress={() => onChange(id)}
          accessibilityRole="tab"
          accessibilityState={{ selected: id === value }}
          style={[styles.segment, id === value && styles.segmentOn]}
        >
          <Text style={[styles.segmentText, id === value && styles.segmentTextOn]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Avatar({
  group,
  id,
  name,
  size = 36,
}: {
  group?: Group;
  id: string;
  name: string;
  size?: number;
}) {
  const { avatarTones, myTone } = useTheme();
  const styles = useStyles(makeStyles);
  const { myName, myAvatar } = useStore();
  const index = group?.members.filter((m) => m.id !== ME).findIndex((m) => m.id === id) ?? 0;
  const tone = id === ME ? myTone : avatarTones[Math.max(index, 0) % avatarTones.length];
  return (
    <View
      style={[
        styles.center,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: tone.bg },
      ]}
    >
      {id === ME && myAvatar ? (
        <Text style={{ fontSize: size * 0.55 }}>{myAvatar}</Text>
      ) : (
        <Text style={{ color: tone.fg, fontFamily: fonts.bold, fontSize: size * 0.36 }}>
          {initials(id === ME && myName ? myName : name)}
        </Text>
      )}
    </View>
  );
}

/** The coloured icon for an expense, chosen from its description. */
export function ExpenseBadge({ description, size = 40 }: { description: string; size?: number }) {
  const { categoryTones } = useTheme();
  const styles = useStyles(makeStyles);
  const category = expenseCategory(description);
  const tone = categoryTones[category];
  return (
    <View
      style={[
        styles.center,
        { width: size, height: size, borderRadius: size * 0.3, backgroundColor: tone.bg },
      ]}
    >
      <Icon name={CATEGORY_ICON[category]} size={size / 2} color={tone.fg} />
    </View>
  );
}

export function GroupBadge({ icon, size = 44 }: { icon: GroupIcon; size?: number }) {
  const { groupTones } = useTheme();
  const styles = useStyles(makeStyles);
  const tone = groupTones[icon];
  return (
    <View
      style={[
        styles.center,
        { width: size, height: size, borderRadius: size * 0.28, backgroundColor: tone.bg },
      ]}
    >
      <Icon name={GROUP_ICON[icon]} size={size / 2} color={tone.fg} />
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingHorizontal: 20,
      gap: 16,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
    },
    footer: {
      paddingHorizontal: 20,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.cardBorder,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
    },
    center: { alignItems: 'center', justifyContent: 'center' },
    round: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.buttonBorder,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    headerText: { flex: 1, alignItems: 'center' },
    headerTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.text },
    headerSpacer: { width: 44 },
    small: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
    heading: { fontFamily: fonts.displaySemi, fontSize: 18, color: colors.text },
    pageTitle: {
      fontFamily: fonts.display,
      fontSize: 26,
      letterSpacing: -0.5,
      color: colors.text,
    },
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 18,
      padding: 14,
      gap: 12,
    },
    empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, lineHeight: 20 },
    field: { gap: 6 },
    label: { fontFamily: fonts.semi, fontSize: 13, color: colors.label },
    input: {
      height: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      backgroundColor: colors.card,
      paddingHorizontal: 14,
      fontFamily: fonts.regular,
      fontSize: 16,
      color: colors.text,
    },
    error: { fontFamily: fonts.regular, fontSize: 13, color: colors.negative },
    button: {
      minHeight: 48,
      borderRadius: 14,
      paddingHorizontal: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primary: { backgroundColor: colors.accent },
    outline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.inputBorder },
    buttonText: { fontFamily: fonts.semi, fontSize: 15 },
    disabled: { opacity: 0.45 },
    pressed: { opacity: 0.7 },
    segmented: {
      flexDirection: 'row',
      gap: 6,
      backgroundColor: colors.segment,
      borderRadius: 14,
      padding: 4,
    },
    segment: {
      flex: 1,
      height: 36,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentOn: { backgroundColor: colors.segmentOn },
    segmentText: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
    segmentTextOn: { fontFamily: fonts.semi, color: colors.text },
  });
