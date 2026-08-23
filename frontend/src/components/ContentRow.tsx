import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import type { Content } from '../types/content';
import { ContentCard } from './ContentCard';

type Props = {
  title: string;
  items: Content[];
  onPress: (content: Content) => void;
  variant?: 'mini' | 'original';
};

export function ContentRow({ title, items, onPress, variant = 'mini' }: Props) {
  if (items.length === 0) {
    return null;
  }
  return (
    <View style={styles.section}>
      {title ? <Text style={styles.heading}>{title}</Text> : null}
      <FlatList
        horizontal
        data={items}
        keyExtractor={item => item.code}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={3}
        removeClippedSubviews
        renderItem={({ item }) => (
          <ContentCard content={item} onPress={onPress} variant={variant} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 5 },
  heading: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginHorizontal: 20,
    marginBottom: 10,
  },
  row: { paddingLeft: 20, paddingRight: 10 },
});
