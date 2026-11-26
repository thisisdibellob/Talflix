import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../constants/theme';
import { LegacyIcon, type LegacyIconName } from '../LegacyIcon';

type Props = {
  icon: LegacyIconName;
  message: string;
};

export function EmptyMapSlot({ icon, message }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.slot}>
        <LegacyIcon name={icon} size={22} color={colors.muted} />
        <Text style={styles.message}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingLeft: 20, marginBottom: 12 },
  slot: {
    width: 172,
    aspectRatio: 16 / 9,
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
