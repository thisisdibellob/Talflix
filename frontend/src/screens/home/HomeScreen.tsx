import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';
import { useMainTabNavigation } from '../../app/navigation/types';
import { RemoteImage } from '../../components/RemoteImage';
import { SimpleMapRow } from '../../components/SimpleMapRow';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuthGate } from '../../hooks/useAuthGate';
import { getHome } from '../../services/home/homeService';
import type { SimpleMapInfo } from '../../types/content';

const HOME_BANNER_CATEGORY = '홈배너';
const ORIGINAL_CATEGORY = '탈플릭스 오리지널 작품';

export function HomeScreen() {
  const navigation = useMainTabNavigation();
  const { contentPaddingBottom } = useFloatingTabBarLayout();
  const { width } = useWindowDimensions();
  const runAuthenticated = useAuthGate();
  const home = useAsyncData(getHome, []);
  const [openingMapUuid, setOpeningMapUuid] = useState<string | null>(null);

  const categories = home.data?.categoryInfos ?? [];
  const heroes =
    categories.find(category => category.category === HOME_BANNER_CATEGORY)
      ?.maps ?? [];
  const contentCategories = categories.filter(
    category => category.category !== HOME_BANNER_CATEGORY,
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
        data={contentCategories}
        keyExtractor={(item, index) => `${item.category}-${index}`}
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
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.heroRow}
            >
              {heroes.map((map, index) => (
                <Pressable
                  key={map.uuid || `hero-map-${index}`}
                  style={[styles.hero, { width: width - 40 }]}
                  onPress={() => openMap(map)}
                >
                  <RemoteImage
                    uri={map.thumbnailUrl}
                    style={styles.heroImage}
                  />
                </Pressable>
              ))}
            </ScrollView>
          </>
        }
        renderItem={({ item }) => (
          <View style={styles.section}>
            <Text style={styles.heading}>{item.category}</Text>
            <SimpleMapRow
              maps={item.maps}
              onPress={openMap}
              cardWidth={item.category === ORIGINAL_CATEGORY ? 250 : 150}
            />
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
  heroRow: { paddingHorizontal: 20, gap: 40, marginTop: 20, marginBottom: 50 },
  hero: {
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    position: 'relative',
  },
  heroImage: { width: '100%', height: '100%', borderRadius: 10 },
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
