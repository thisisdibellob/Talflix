import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../constants/theme';
import { LegacyIcon } from './LegacyIcon';

export function ScreenHeader({
  title,
  onBack,
  insetAboveBar = false,
  backIcon = 'back',
  backLabel = '뒤로 가기',
  right,
}: {
  title: string;
  onBack: () => void;
  backIcon?: 'back' | 'close';
  backLabel?: string;
  /** Replaces the empty slot that keeps the title centered. */
  right?: React.ReactNode;
  /** Put the status bar inset above the 72dp bar instead of inside it, so the title isn't squeezed. */
  insetAboveBar?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top },
        insetAboveBar ? { height: 72 + insets.top } : null,
      ]}
    >
      <Pressable
        hitSlop={12}
        onPress={onBack}
        style={styles.back}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
      >
        <LegacyIcon name={backIcon} size={24} color={colors.text} />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.spacer}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 72,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: colors.text,
    fontWeight: '700',
    fontSize: 18,
  },
  spacer: { width: 44, alignItems: 'flex-end', justifyContent: 'center' },
});
