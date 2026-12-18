import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import type { SimpleMapInfo } from '../types/content';
import { RankNumber } from './RankNumber';
import { SimpleMapCard } from './SimpleMapCard';

const CARD_WIDTH = 200;
const THUMBNAIL_HEIGHT = (CARD_WIDTH * 9) / 16;
/** 숫자의 오른쪽 끝이 카드 뒤로 들어가는 폭. */
const NUMBER_OVERLAP = 8;
/** 두 자리 숫자(10)는 차지하는 폭이 커 보여서 카드 뒤로 더 밀어 넣는다. */
const TWO_DIGIT_NUMBER_OVERLAP = 36;

type Props = {
  maps: SimpleMapInfo[];
  onPress: (map: SimpleMapInfo) => void;
};

function getNumberSpace(rank: number) {
  return rank < 10 ? 56 : 75;
}

function getNumberOverlap(rank: number) {
  return rank < 10 ? NUMBER_OVERLAP : TWO_DIGIT_NUMBER_OVERLAP;
}

/** 카드 왼쪽에 순위 숫자가 붙는 가로 맵 목록. */
export function RankedMapRow({ maps, onPress }: Props) {
  return (
    <FlatList
      horizontal
      data={maps}
      keyExtractor={item => item.uuid}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      initialNumToRender={2}
      maxToRenderPerBatch={3}
      windowSize={3}
      renderItem={({ item, index }) => {
        const rank = index + 1;
        const numberSpace = getNumberSpace(rank);
        return (
          <Pressable
            accessible={false}
            style={{ paddingLeft: numberSpace }}
            onPress={() => onPress(item)}
          >
            <View style={styles.number} pointerEvents="none">
              <RankNumber rank={rank} width={numberSpace + getNumberOverlap(rank)} />
            </View>
            <SimpleMapCard map={item} onPress={onPress} width={CARD_WIDTH} />
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: { paddingLeft: 12, paddingRight: 10 },
  // 숫자 아래쪽을 제목이 아닌 썸네일 아래쪽에 맞춘다.
  number: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: THUMBNAIL_HEIGHT,
    justifyContent: 'flex-end',
  },
});
