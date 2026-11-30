import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';
import { useMainTabNavigation } from '../../app/navigation/types';
import { useAuth } from '../../app/providers/AuthProvider';
import { RankedMapRow } from '../../components/RankedMapRow';
import { SimpleMapRow } from '../../components/SimpleMapRow';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuthGate } from '../../hooks/useAuthGate';
import { useRecommendedMaps } from '../../hooks/useRecommendedMaps';
import { getHome, type HomeCategory } from '../../services/home/homeService';
import type { SimpleMapInfo } from '../../types/content';
import { HomeBannerCarousel } from './HomeBannerCarousel';

const HOME_BANNER_CATEGORY = '홈배너';
const RECENT_CATEGORY = '최신작';
const ORIGINAL_CATEGORY = '탈플릭스 오리지널 작품';
const POPULAR_CATEGORY = '이번주 인기작 TOP 10';

type HomeRow = HomeCategory & { key: string };

/**
 * 추천작을 최신작 바로 아래에 넣는다. 최신작이 없으면 맨 위에 넣는다.
 * 추천작이 늦게 도착해도 아래 줄들이 다시 그려지지 않도록, key는 넣기 전 순서로 만든다.
 */
function toHomeRows(
  categories: HomeCategory[],
  recommended: HomeCategory | null,
): HomeRow[] {
  const rows = categories.map((category, index) => ({
    ...category,
    key: `${category.category}-${index}`,
  }));
  if (recommended) {
    const position =
      rows.findIndex(({ category }) => category === RECENT_CATEGORY) + 1;
    rows.splice(position, 0, { ...recommended, key: 'recommended' });
  }
  return rows;
}

export function HomeScreen() {
  const navigation = useMainTabNavigation();
  const { contentPaddingBottom } = useFloatingTabBarLayout();
  const runAuthenticated = useAuthGate();
  const { isAuthenticated } = useAuth();
  const home = useAsyncData(getHome, []);
  const recommended = useRecommendedMaps(isAuthenticated);
  const [openingMapUuid, setOpeningMapUuid] = useState<string | null>(null);

  const categories = home.data?.categoryInfos ?? [];
  const heroes =
    categories.find(category => category.category === HOME_BANNER_CATEGORY)
      ?.maps ?? [];
  const contentRows = toHomeRows(
    categories.filter(category => category.category !== HOME_BANNER_CATEGORY),
    home.data ? recommended : null,
  );

  const openMap = async (map: SimpleMapInfo) => {
    if (openingMapUuid !== null) {
      return;
    }

    setOpeningMapUuid(map.uuid);
    try {
      await runAuthenticated(
        () => navigation.navigate('Detail', { uuid: map.uuid }),
        () => navigation.navigate('Auth'),
      );
    } finally {
      setOpeningMapUuid(null);
    }
  };

  return (
    <>
      <FlatList
        style={styles.screen}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: contentPaddingBottom },
        ]}
        showsVerticalScrollIndicator={false}
        data={contentRows}
        keyExtractor={item => item.key}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        windowSize={3}
        removeClippedSubviews
        ListHeaderComponent={
          <>
            <View style={styles.brandRow}>
              <Image
                source={getImageAsset('logo')}
                style={styles.brand}
                resizeMode="contain"
              />
            </View>
            {heroes.length > 0 && (
              <HomeBannerCarousel maps={heroes} onPress={openMap} />
            )}
          </>
        }
        renderItem={({ item }) => (
          <View style={styles.section}>
            <Text style={styles.heading}>{item.category}</Text>
            {item.category === POPULAR_CATEGORY ? (
              <RankedMapRow maps={item.maps} onPress={openMap} />
            ) : (
              <SimpleMapRow
                maps={item.maps}
                onPress={openMap}
                cardWidth={item.category === ORIGINAL_CATEGORY ? 250 : 150}
              />
            )}
          </View>
        )}
        ListEmptyComponent={
          home.loading ? (
            <ActivityIndicator style={styles.homeStatus} color={colors.point} />
          ) : home.failed ? (
            <Text style={styles.homeStatusText}>
              홈 콘텐츠를 불러올 수 없습니다.
            </Text>
          ) : null
        }
      />
      <Modal
        visible={openingMapUuid !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => undefined}
      >
        <View
          style={styles.openingOverlay}
          accessibilityRole="progressbar"
          accessibilityLabel="맵을 불러오는 중"
        >
          <View style={styles.openingPanel}>
            <ActivityIndicator size="large" color={colors.point} />
            <Text style={styles.openingText}>불러오는 중...</Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 8 },
  brandRow: {
    marginTop: 40,
    height: 90,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brand: { width: 150, height: 90, tintColor: colors.point },
  section: { marginBottom: 5 },
  heading: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginHorizontal: 20,
    marginBottom: 10,
  },
  homeStatus: { marginVertical: 40 },
  homeStatusText: {
    color: colors.muted,
    marginVertical: 40,
    textAlign: 'center',
  },
  openingOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  openingPanel: {
    minWidth: 150,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.surface,
    paddingHorizontal: 24,
    paddingVertical: 22,
  },
  openingText: {
    marginTop: 12,
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
});
