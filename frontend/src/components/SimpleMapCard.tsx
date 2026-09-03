import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import type { SimpleMapInfo } from '../services/content/contentService';

type Props = {
  map: SimpleMapInfo;
  onPress: (map: SimpleMapInfo) => void;
  width?: number;
};

export function SimpleMapCard({ map, onPress, width }: Props) {
  return (
    <Pressable
      style={[styles.container, width ? { width } : undefined]}
      onPress={() => onPress(map)}
    >
      <View style={styles.placeholder} />
      <Text style={styles.title} numberOfLines={1}>
        {map.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { width: 172, marginRight: 10, marginBottom: 12 },
  placeholder: {
    aspectRatio: 16 / 9,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  title: {
    color: colors.secondaryText,
    fontSize: 12,
    marginTop: 7,
    textAlign: 'center',
  },
});
