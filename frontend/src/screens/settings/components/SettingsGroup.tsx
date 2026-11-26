import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { colors } from '../../../constants/theme';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export const groupBackground = '#222329';
const divider = '#2F3037';

/** 인셋 카드 형태의 설정 묶음. */
export function SettingsGroup({
  label,
  children,
}: React.PropsWithChildren<{ label?: string }>) {
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.group}>
        {rows.map((row, index) => (
          <View key={index} style={index > 0 ? styles.divided : null}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

export function SettingsRow({
  title,
  icon,
  iconColor,
  value,
  accessory,
  trailing = 'none',
  destructive = false,
  onPress,
  accessibilityRole = 'button',
}: {
  title: string;
  icon?: IconName;
  iconColor?: string;
  value?: string;
  /** 값 오른쪽에 붙는 배지 등. */
  accessory?: React.ReactNode;
  trailing?: 'chevron' | 'external' | 'none';
  destructive?: boolean;
  onPress?: () => void;
  accessibilityRole?: 'button' | 'link';
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? accessibilityRole : undefined}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {icon ? (
        <View style={[styles.icon, { backgroundColor: iconColor }]}>
          <MaterialIcons name={icon} size={16} color={colors.white} />
        </View>
      ) : null}
      <Text style={[styles.title, destructive && styles.destructive]}>
        {title}
      </Text>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {accessory}
      {trailing !== 'none' ? (
        <MaterialIcons
          name={trailing === 'chevron' ? 'chevron-right' : 'open-in-new'}
          size={trailing === 'chevron' ? 20 : 16}
          color={colors.muted}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 24 },
  label: {
    color: colors.muted,
    fontSize: 12,
    marginLeft: 4,
    marginBottom: 8,
  },
  group: {
    backgroundColor: groupBackground,
    borderRadius: 14,
    overflow: 'hidden',
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: divider,
  },
  row: {
    minHeight: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pressed: { backgroundColor: colors.surface },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, color: colors.text, fontSize: 15 },
  destructive: { color: colors.danger },
  value: { color: colors.muted, fontSize: 14 },
});
