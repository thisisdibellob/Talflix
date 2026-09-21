import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import { useAppState } from '../../app/AppState';
import { SimpleMapRow } from '../../components/SimpleMapRow';
import type { MainTabParamList } from '../../app/navigation/MainTabs';
import type { RootStackParamList } from '../../types/content';
import { getHome, type HomeCategory } from '../../services/home/homeService';
import type { SimpleMapInfo } from '../../services/content/contentService';
import { getAppVersion } from '../../services/version/versionService';
import DeviceInfo from 'react-native-device-info';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

const HOME_BANNER_CATEGORY = '홈배너';

export function HomeScreen({ navigation }: Props) {
  const { contentPaddingBottom } = useFloatingTabBarLayout();
  const { width } = useWindowDimensions();
  const { ensureAuthentication } = useAppState();
  const [categories, setCategories] = useState<HomeCategory[]>([]);
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeFailed, setHomeFailed] = useState(false);
  const [openingMapUuid, setOpeningMapUuid] = useState<string | null>(null);
  const [heroImageLoadError, setHeroImageLoadError] = useState<
    Record<string, true>
  >({});
  const didCheckVersion = useRef(false);
  const heroes =
    categories.find(category => category.category === HOME_BANNER_CATEGORY)
      ?.maps ?? [];
  const contentCategories = categories.filter(
    category => category.category !== HOME_BANNER_CATEGORY,
  );

  useEffect(() => {
    let cancelled = false;

    getHome()
      .then(response => {
        if (!cancelled) {
          setCategories(response.categoryInfos);
          setHomeFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHomeFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setHomeLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (
      (Platform.OS !== 'android' && Platform.OS !== 'ios') ||
      didCheckVersion.current
    ) {
      return;
    }

    didCheckVersion.current = true;

    getAppVersion(Platform.OS)
      .then(versionInfo => {
        const currentBuild = Number(DeviceInfo.getBuildNumber());
        if (
          !Number.isFinite(currentBuild) ||
          currentBuild >= versionInfo.latestBuild ||
          !versionInfo.storeUrl ||
          !versionInfo.webStoreUrl
        ) {
          return;
        }

        const forceUpdate = currentBuild < versionInfo.minimumBuild;
        const openStore = async () => {
          try {
            await Linking.openURL(versionInfo.storeUrl);
          } catch {
            await Linking.openURL(versionInfo.webStoreUrl);
          }
        };

        Alert.alert(
          forceUpdate ? '업데이트가 필요해요' : '새 버전이 출시됐어요',
          versionInfo.message ||
            `최신 버전 ${versionInfo.latestVersion}을 사용할 수 있습니다.`,
          [
            ...(!forceUpdate
              ? [{ text: '나중에', style: 'cancel' as const }]
              : []),
            {
              text: '업데이트',
              onPress: () => {
                openStore().catch(() => undefined);
              },
            },
          ],
          { cancelable: !forceUpdate },
        );
      })
      .catch(() => {
        // 버전 확인 실패로 홈 사용을 막지 않는다.
      });
  }, []);

  const openMap = async (map: SimpleMapInfo) => {
    if (openingMapUuid !== null) {
      return;
    }

    setOpeningMapUuid(map.uuid);
    try {
      const authenticated = await ensureAuthentication();
      if (authenticated) {
        navigation.navigate('Detail', { uuid: map.uuid });
      } else {
        navigation.navigate('Auth');
      }
    } catch {
      Alert.alert('오류', '인증 상태를 확인하지 못했습니다.');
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
                  <View style={styles.heroSlot} />
                  {!heroImageLoadError[map.uuid] && map.thumbnailUrl ? (
                    <Image
                      source={{ uri: map.thumbnailUrl }}
                      style={styles.heroImage}
                      resizeMode="cover"
                      onError={() =>
                        setHeroImageLoadError(previous => ({
                          ...previous,
                          [map.uuid]: true,
                        }))
                      }
                    />
                  ) : null}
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
              cardWidth={item.category === '탈플릭스 오리지널 작품' ? 250 : 150}
            />
          </View>
        )}
        ListEmptyComponent={
          homeLoading ? (
            <ActivityIndicator style={styles.homeStatus} color={colors.point} />
          ) : homeFailed ? (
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
  heroSlot: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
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
