import React, { useMemo } from 'react';
import {
  Alert,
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
import { openPrivacyPolicy } from '../../services/privacyPolicyService';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;
const heroCodes = ['001029', '003010', '002022', '401001', '003013'];

export function HomeScreen({ navigation }: Props) {
  const { width } = useWindowDimensions();
  const { ensureAuthentication, userLikes } = useAppState();
  const sections = useMemo(() => buildHomeSections(userLikes), [userLikes]);
  const heroes = heroCodes
    .map(code => contentByCode.get(code))
    .filter((item): item is Content => Boolean(item));
  const originals = contents.filter(
    item => Number(item.code) >= 901001 && Number(item.code) <= 901011,
  );
  const open = (content: Content) => {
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
  const openPrivacy = () => {
    openPrivacyPolicy().catch(() =>
      Alert.alert('오류', '개인정보처리방침을 열지 못했습니다.'),
    );
  };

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
              '이 사이트는 Mojang과 관련이 없습니다.\n\n앱 관련 제보나 문의 사항은 이메일 thisisdibellob@gmail.com로 문의주시길 바랍니다.\n\n특정 컨텐츠와 관련하여 문제가 제시될 시 임의로 수정 혹은 삭제 조치가 이루어질 수 있습니다.'
            }
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="개인정보처리방침 열기"
            onPress={openPrivacy}
          >
            <Text style={styles.privacyLink}>개인정보처리방침</Text>
          </Pressable>
          <Text style={styles.footerText}>
            {'© 2025 thisisdibellob. All rights reserved.\n\n탈플릭스 앱과 사이트는 보호됩니다'}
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
  privacyLink: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginVertical: 16,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
