import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors } from '../../constants/theme';
import { LegacyIcon, type LegacyIconName } from '../LegacyIcon';

type Props = {
  icon?: LegacyIconName;
  message: string;
  layoutStyle?: StyleProp<ViewStyle>;
};

export function EmptyMapSlot({ icon, message, layoutStyle }: Props) {
  return (
    <View style={[styles.slot, layoutStyle ?? styles.card]}>
      {icon ? <LegacyIcon name={icon} size={22} color={colors.muted} /> : null}
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 172,
    aspectRatio: 16 / 9,
    marginLeft: 20,
    marginBottom: 12,
  },
  slot: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#4A4C55',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  message: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
});
