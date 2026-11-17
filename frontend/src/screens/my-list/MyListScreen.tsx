import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppState } from '../../app/AppState';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import {
  getCategoryMaps,
  getCreatorMaps,
  type SimpleMapInfo,
} from '../../services/content/contentService';
import type { RootStackParamList } from '../../types/content';

type Props = NativeStackScreenProps<RootStackParamList, 'MyList'>;

const SCREEN_HEADER_HEIGHT = 72;

export function MyListScreen({ navigation, route }: Props) {
  const { favorites, likes } = useAppState();
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 4 : 2;
  const cardWidth = (width - 40 - (columns - 1) * 10) / columns;
  const creator = route.params?.creator;
  const category = route.params?.category;
  const remoteList = Boolean(creator || category);
  const kind = route.params?.kind ?? 'favorite';
  const [remoteMaps, setRemoteMaps] = useState<SimpleMapInfo[]>([]);
  const [remoteMapsLoading, setRemoteMapsLoading] = useState(false);
  const [remoteMapsFailed, setRemoteMapsFailed] = useState(false);

  useEffect(() => {
    if (!creator && !category) {
      setRemoteMaps([]);
      setRemoteMapsLoading(false);
      setRemoteMapsFailed(false);
      return;
    }

    let cancelled = false;
    setRemoteMaps([]);
    setRemoteMapsLoading(true);
    setRemoteMapsFailed(false);

    const request = creator
      ? getCreatorMaps(creator)
      : getCategoryMaps(category!);

    request
      .then(maps => {
        if (!cancelled) {
          setRemoteMaps(maps);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRemoteMapsFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRemoteMapsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [category, creator]);

  const items = remoteList
    ? remoteMaps
    : kind === 'like'
    ? likes
    : favorites;
  const title = remoteList
    ? ''
    : kind === 'like'
    ? '좋아요 리스트'
    : '내가 찜한 리스트';
  const contentHeaderHeight = creator ? 265 : category ? 170 : 74;
  const headerHeight = SCREEN_HEADER_HEIGHT + contentHeaderHeight;
  const listIdentity = [
    creator ?? category?.type ?? kind,
    category?.value,
    columns,
  ].join(':');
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
          data={
            remoteMapsLoading ? [] : remoteList ? items : [...items].reverse()
          }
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
            remoteMapsLoading ? (
              <ActivityIndicator style={styles.loading} color={colors.point} />
            ) : (
              <Text style={styles.empty}>
                {remoteMapsFailed
                  ? creator
                    ? '제작자의 맵을 불러올 수 없습니다.'
                    : '맵 목록을 불러올 수 없습니다.'
                  : remoteList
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
          {!remoteList && <Text style={styles.title}>{title}</Text>}
          {creator && (
            <View style={styles.creatorHeader}>
              <View style={styles.avatar} />
              <Text style={styles.creatorName}>{creator}</Text>
            </View>
          )}
          {category && (
            <View style={styles.categoryHeader}>
              <Image
                source={getImageAsset(category.imageName)}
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
