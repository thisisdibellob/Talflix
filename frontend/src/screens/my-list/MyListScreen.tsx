import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppState } from '../../app/AppState';
import { ContentCard } from '../../components/ContentCard';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { contentByCode } from '../../data/contents.generated';
import {
  getCreatorMaps,
  type SimpleMapInfo,
} from '../../services/content/contentService';
import type { Content, RootStackParamList } from '../../types/content';

type Props = NativeStackScreenProps<RootStackParamList, 'MyList'>;

export function MyListScreen({ navigation, route }: Props) {
  const { favorites, likes } = useAppState();
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 4 : 2;
  const cardWidth = (width - 40 - (columns - 1) * 10) / columns;
  const creator = route.params?.creator;
  const kind = route.params?.kind ?? 'favorite';
  const [creatorMaps, setCreatorMaps] = useState<SimpleMapInfo[]>([]);
  const [creatorMapsLoading, setCreatorMapsLoading] = useState(false);
  const [creatorMapsFailed, setCreatorMapsFailed] = useState(false);

  useEffect(() => {
    if (!creator) {
      setCreatorMaps([]);
      setCreatorMapsLoading(false);
      setCreatorMapsFailed(false);
      return;
    }

    let cancelled = false;
    setCreatorMaps([]);
    setCreatorMapsLoading(true);
    setCreatorMapsFailed(false);

    getCreatorMaps(creator)
      .then(maps => {
        if (!cancelled) {
          setCreatorMaps(maps);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCreatorMapsFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCreatorMapsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [creator]);

  const items = useMemo(() => {
    const codes = kind === 'like' ? likes : favorites;
    return [...codes]
      .reverse()
      .map(code => contentByCode.get(String(code).padStart(6, '0')))
      .filter((item): item is Content => Boolean(item));
  }, [favorites, kind, likes]);
  const title = creator
    ? ''
    : kind === 'like'
    ? '좋아요 리스트'
    : '내가 찜한 리스트';

  return (
    <View style={styles.screen}>
      <ScreenHeader title="" onBack={navigation.goBack} />
      {!creator && <Text style={styles.title}>{title}</Text>}
      {creator && (
        <View style={styles.creatorHeader}>
          <View style={styles.avatar} />
          <Text style={styles.creatorName}>{creator}</Text>
        </View>
      )}
      {creatorMapsLoading ? (
        <ActivityIndicator style={styles.loading} color={colors.point} />
      ) : creator ? (
        <FlatList
          key={`creator-${columns}`}
          data={creatorMaps}
          keyExtractor={item => item.uuid}
          numColumns={columns}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <SimpleMapCard
              width={cardWidth}
              map={item}
              onPress={map =>
                navigation.navigate('Detail', { uuid: map.uuid })
              }
            />
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {creatorMapsFailed
                ? '제작자의 맵을 불러올 수 없습니다.'
                : '등록된 콘텐츠가 없습니다.'}
            </Text>
          }
        />
      ) : (
        <FlatList
          key={columns}
          data={items}
          keyExtractor={item => item.code}
          numColumns={columns}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <ContentCard
              width={cardWidth}
              content={item}
              onPress={content =>
                navigation.navigate('Detail', { code: content.code })
              }
            />
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>저장된 콘텐츠가 없습니다.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { paddingHorizontal: 15, paddingTop: 15, paddingBottom: 80 },
  row: { justifyContent: 'space-between' },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 20,
    marginTop: 35,
  },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 80 },
  loading: { marginTop: 80 },
  creatorHeader: { alignItems: 'center', height: 200, marginBottom: 50 },
  avatar: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.surface,
  },
  creatorName: { color: colors.text, fontSize: 20, marginTop: 12 },
});
