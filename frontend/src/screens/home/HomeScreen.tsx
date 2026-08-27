import React, { useMemo } from 'react';
import {
  Image,
  FlatList,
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
import { contentByCode, contents } from '../../data/contents.generated';
import { getImageAsset } from '../../data/images.generated';
import { useAppState } from '../../app/AppState';
import { ContentRow } from '../../components/ContentRow';
import type { MainTabParamList } from '../../app/navigation/MainTabs';
import type { Content, RootStackParamList } from '../../types/content';
import { buildHomeSections } from '../../utils/catalog';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;
const heroCodes = ['001029', '003010', '002022', '401001', '003013'];

export function HomeScreen({ navigation }: Props) {
  const { width } = useWindowDimensions();
  const { userLikes } = useAppState();
  const sections = useMemo(() => buildHomeSections(userLikes), [userLikes]);
  const heroes = heroCodes
    .map(code => contentByCode.get(code))
    .filter((item): item is Content => Boolean(item));
  const originals = contents.filter(
    item => Number(item.code) >= 901001 && Number(item.code) <= 901011,
  );
  /* 프론트 화면 인증을 다시 적용할 때 복구한다.
  const openWithAuthentication = (content: Content) => {
    ensureAuthentication()
      .then(authenticated => {
        if (authenticated) {
          navigation.navigate('Detail', { code: content.code });
        } else {
          navigation.navigate('Auth');
        }
      })
      .catch(() => Alert.alert('오류', '인증 상태를 확인하지 못했습니다.'));
  };
  */
  const open = (content: Content) =>
    navigation.navigate('Detail', { code: content.code });
  const rows = [
    ...sections
      .slice(0, 4)
      .map(section => ({ ...section, variant: 'mini' as const })),
    {
      title: '탈플릭스 오리지널 작품',
      data: originals,
      variant: 'original' as const,
    },
    ...sections
      .slice(4)
      .map(section => ({ ...section, variant: 'mini' as const })),
  ];

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      data={rows}
      keyExtractor={item => item.title}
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
            {heroes.map(content => (
              <Pressable
                key={content.code}
                style={[styles.hero, { width: width - 40 }]}
                onPress={() => open(content)}
              >
                <Image
                  source={getImageAsset(`img_${content.code}1`)}
                  style={styles.heroImage}
                />
              </Pressable>
            ))}
          </ScrollView>
        </>
      }
      renderItem={({ item }) => (
        <ContentRow
          title={item.title}
          items={item.data}
          onPress={open}
          variant={item.variant}
        />
      )}
      ListFooterComponent={
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {
              '이 사이트는 Mojang과 관련이 없습니다.\n\n앱 관련 제보나 문의 사항은 이메일 thisisdibellob@gmail.com로 문의주시길 바랍니다.\n\n특정 컨텐츠와 관련하여 문제가 제시될 시 임의로 수정 혹은 삭제 조치가 이루어질 수 있습니다.\n\n개인정보처리방침 : https://sites.google.com/view/talflix-privacy/%ED%99%88\n\n© 2025 thisisdibellob. All rights reserved.\n\n탈플릭스 앱과 사이트는 보호됩니다'
            }
          </Text>
        </View>
      }
    />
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
  },
  heroImage: { width: '100%', height: '100%' },
  footer: {
    backgroundColor: colors.black,
    marginTop: 25,
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  footerText: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
  },
});
