import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { SimpleMapInfo } from '../services/content/contentService';
import { SimpleMapCard } from './SimpleMapCard';

type Props = {
  maps: SimpleMapInfo[];
  onPress: (map: SimpleMapInfo) => void;
};

export function SimpleMapRow({ maps, onPress }: Props) {
  if (maps.length === 0) {
    return <View style={styles.emptySpace} />;
  }

  return (
    <FlatList
      horizontal
      data={maps}
      keyExtractor={item => item.uuid}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      initialNumToRender={3}
      maxToRenderPerBatch={3}
      windowSize={3}
      renderItem={({ item }) => (
        <SimpleMapCard map={item} onPress={onPress} />
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { paddingLeft: 20, paddingRight: 10 },
  emptySpace: { height: 12 },
});
