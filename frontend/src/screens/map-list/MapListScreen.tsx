import React, { useEffect, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { useMemberMaps } from '../../app/providers/MemberMapsProvider';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { categoryImageName } from '../../constants/catalog';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useGridLayout } from '../../hooks/useGridLayout';
import {
  getCategoryMaps,
  getCreatorMaps,
} from '../../services/content/contentService';

type Props = RootStackScreenProps<'MapList'>;

const SCREEN_HEADER_HEIGHT = 72;

/**
 * 맵 그리드 목록. 대상에 따라 세 가지로 동작한다.
 * - 찜/좋아요: 이미 가진 목록을 최근 추가 순으로 보여 준다.
 * - 제작자/카테고리: 서버에서 목록을 받아 온다.
 */
export function MapListScreen({ navigation, route }: Props) {
  const params = route.params;
  const creator = params.kind === 'creator' ? params.creator : undefined;
  const category = params.kind === 'category' ? params.category : undefined;
  const isRemote = Boolean(creator || category);

  const { favorites, likes } = useMemberMaps();
  const { columns, cardWidth } = useGridLayout();
  const remote = useAsyncData(
    creator
      ? () => getCreatorMaps(creator)
      : category
      ? () => getCategoryMaps(category)
      : null,
    [creator, category?.type, category?.value],
  );

  const savedMaps = params.kind === 'like' ? likes : favorites;
  const items = remote.loading
    ? []
    : isRemote
    ? remote.data ?? []
    : [...savedMaps].reverse();
  const title = params.kind === 'like' ? '좋아요 리스트' : '내가 찜한 리스트';
  const categoryImage = category ? categoryImageName(category) : undefined;

  const contentHeaderHeight = creator ? 265 : category ? 170 : 74;
  const headerHeight = SCREEN_HEADER_HEIGHT + contentHeaderHeight;
  const listIdentity = [
    creator ?? category?.type ?? params.kind,
    category?.value,
    columns,
  ].join(':');

  // 아래로 스크롤하면 헤더가 숨고, 위로 올리면 다시 나타난다.
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerTranslateY = useMemo(() => {
    const nonNegativeScrollY = scrollY.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
      extrapolateLeft: 'clamp',
      extrapolateRight: 'extend',
    });

    return Animated.diffClamp(nonNegativeScrollY, 0, headerHeight).interpolate({
      inputRange: [0, headerHeight],
      outputRange: [0, -(headerHeight + 2)],
      extrapolate: 'clamp',
    });
  }, [headerHeight, scrollY]);

  useEffect(() => {
    scrollY.setValue(0);
  }, [listIdentity, scrollY]);

  return (
    <View style={styles.screen}>
      <View style={styles.listArea}>
        <Animated.FlatList
          key={listIdentity}
          data={items}
          keyExtractor={(item, index) =>
            [item.uuid || item.title, index].join(':')
          }
          numColumns={columns}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[styles.list, { paddingTop: headerHeight }]}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true },
          )}
          scrollEventThrottle={16}
          bounces={false}
          alwaysBounceVertical={false}
          overScrollMode="never"
          renderItem={({ item }) => (
            <SimpleMapCard
              width={cardWidth}
              map={item}
              onPress={map => navigation.navigate('Detail', { uuid: map.uuid })}
            />
          )}
          ListEmptyComponent={
            remote.loading ? (
              <ActivityIndicator style={styles.loading} color={colors.point} />
            ) : (
              <Text style={styles.empty}>
                {remote.failed
                  ? creator
                    ? '제작자의 맵을 불러올 수 없습니다.'
                    : '맵 목록을 불러올 수 없습니다.'
                  : isRemote
                  ? '등록된 콘텐츠가 없습니다.'
                  : '저장된 콘텐츠가 없습니다.'}
              </Text>
            )
          }
        />
        <Animated.View
          style={[
            styles.scrollHeader,
            {
              height: headerHeight,
              transform: [{ translateY: headerTranslateY }],
            },
          ]}
        >
          <ScreenHeader title="" onBack={navigation.goBack} />
          {!isRemote && <Text style={styles.title}>{title}</Text>}
          {creator && (
            <View style={styles.creatorHeader}>
              <View style={styles.avatar} />
              <Text style={styles.creatorName}>{creator}</Text>
            </View>
          )}
          {category && (
            <View style={styles.categoryHeader}>
              <Image
                source={
                  categoryImage ? getImageAsset(categoryImage) : undefined
                }
                style={styles.categoryImage}
                resizeMode="contain"
              />
            </View>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  listArea: { flex: 1 },
  scrollHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  list: { paddingHorizontal: 15, paddingBottom: 80 },
  row: { justifyContent: 'space-between' },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 20,
    marginTop: 35,
    marginBottom: 15,
  },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 80 },
  loading: { marginTop: 80 },
  creatorHeader: { alignItems: 'center', height: 200, marginBottom: 65 },
  avatar: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.surface,
  },
  creatorName: { color: colors.text, fontSize: 20, marginTop: 12 },
  categoryHeader: {
    alignItems: 'center',
    height: 135,
    marginBottom: 35,
    paddingTop: 20,
  },
  categoryImage: { width: 105, height: 105 },
});
