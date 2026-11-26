import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { colors } from '../constants/theme';

export function SelectToggle({ selected }: { selected: boolean }) {
  return (
    <View style={[styles.circle, selected && styles.on]}>
      {selected ? <MaterialIcons name="check" size={16} color={colors.background} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#6B6D76',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  on: { backgroundColor: colors.point, borderColor: colors.point },
});
