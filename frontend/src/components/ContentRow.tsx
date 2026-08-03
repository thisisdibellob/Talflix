import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import type { Content } from '../types/content';
import { ContentCard } from './ContentCard';

type Props = {
  title: string;
  items: Content[];
  onPress: (content: Content) => void;
};

export function ContentRow({ title, items, onPress }: Props) {
  if (items.length === 0) {
    return null;
  }
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {items.map(item => (
          <ContentCard
            key={item.code}
            content={item}
            onPress={onPress}
            compact
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 18 },
  heading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginHorizontal: 20,
    marginBottom: 10,
  },
  row: { paddingLeft: 20, paddingRight: 10 },
});
