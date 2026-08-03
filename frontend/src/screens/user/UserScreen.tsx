import React, { useCallback } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAppState } from '../../app/AppState';
import { ContentRow } from '../../components/ContentRow';
import { colors } from '../../constants/theme';
import { contentByCode } from '../../data/contents.generated';
import { getImageAsset } from '../../data/images.generated';
import type { Content } from '../../types/content';

export function UserScreen() {
  const navigation = useNavigation<any>();
  const state = useAppState();
  useFocusEffect(useCallback(() => undefined, []));
  const getItems = (codes: number[]) =>
    [...codes]
      .reverse()
      .slice(0, 10)
      .map(code => contentByCode.get(String(code).padStart(6, '0')))
      .filter((item): item is Content => Boolean(item));
  const profile =
    state.profileImage > 0
      ? getImageAsset(`profile_${state.profileImage}`)
      : undefined;
  const open = (content: Content) =>
    navigation.navigate('Detail', { code: content.code });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Pressable
        style={styles.settings}
        onPress={() => navigation.navigate('Settings')}
      >
        <Text style={styles.settingsText}>⚙</Text>
      </Pressable>
      {profile ? (
        <Image source={profile} style={styles.profile} />
      ) : (
        <View style={styles.profile} />
      )}
      <Text style={styles.name}>{state.profileName}</Text>
      <Pressable
        onPress={() => navigation.navigate('MyList', { kind: 'favorite' })}
      >
        <Text style={styles.listTitle}>내가 찜한 리스트 ›</Text>
      </Pressable>
      <ContentRow title="" items={getItems(state.favorites)} onPress={open} />
      <Pressable
        onPress={() => navigation.navigate('MyList', { kind: 'like' })}
      >
        <Text style={styles.listTitle}>좋아요 리스트 ›</Text>
      </Pressable>
      <ContentRow title="" items={getItems(state.likes)} onPress={open} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: 28, paddingBottom: 40 },
  settings: { alignSelf: 'flex-end', padding: 14, marginRight: 10 },
  settingsText: { fontSize: 27, color: colors.text },
  profile: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: colors.muted,
    alignSelf: 'center',
  },
  name: {
    color: colors.text,
    fontSize: 20,
    textAlign: 'center',
    marginTop: 15,
    marginBottom: 60,
  },
  listTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginHorizontal: 20,
    marginBottom: 2,
  },
});
