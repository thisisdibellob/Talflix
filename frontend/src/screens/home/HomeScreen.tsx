import React, { useMemo } from 'react';
import {
  Image,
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
  const open = (content: Content) =>
    navigation.navigate('Detail', { code: content.code });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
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
            style={[styles.hero, { width: Math.min(width - 40, 720) }]}
            onPress={() => open(content)}
          >
            <Image
              source={getImageAsset(`img_${content.code}1`)}
              style={styles.heroImage}
            />
            <View style={styles.heroShade}>
              <Text style={styles.heroTitle}>{content.title}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
      {sections.map(section => (
        <ContentRow
          key={section.title}
          title={section.title}
          items={section.data}
          onPress={open}
        />
      ))}
      <ContentRow title="Talflix Original" items={originals} onPress={open} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 24 },
  brandRow: {
    paddingTop: 12,
    paddingHorizontal: 20,
    height: 62,
    justifyContent: 'center',
  },
  brand: { width: 110, height: 42 },
  heroRow: { paddingHorizontal: 20, gap: 12, marginBottom: 28 },
  hero: {
    aspectRatio: 16 / 9,
    maxWidth: 720,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  heroImage: { width: '100%', height: '100%' },
  heroShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    backgroundColor: '#00000088',
  },
  heroTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
});
