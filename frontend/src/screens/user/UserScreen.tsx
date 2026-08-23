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
import { LegacyIcon } from '../../components/LegacyIcon';

function ListHeader({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.listHeader} onPress={onPress}>
      <Text style={styles.listTitle}>{title}</Text>
      <LegacyIcon name="arrow" size={18} color={colors.text} />
    </Pressable>
  );
}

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
        <LegacyIcon name="settings" size={30} color={colors.muted} />
      </Pressable>
      {profile ? (
        <Image source={profile} style={styles.profile} />
      ) : (
        <View style={styles.profile} />
      )}
      <Text style={styles.name}>{state.profileName}</Text>
      <ListHeader
        title="내가 찜한 리스트"
        onPress={() => navigation.navigate('MyList', { kind: 'favorite' })}
      />
      <ContentRow title="" items={getItems(state.favorites)} onPress={open} />
      <ListHeader
        title="좋아요 리스트"
        onPress={() => navigation.navigate('MyList', { kind: 'like' })}
      />
      <ContentRow title="" items={getItems(state.likes)} onPress={open} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },
  settings: {
    alignSelf: 'flex-end',
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 40,
  },
  profile: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: colors.surface,
    alignSelf: 'center',
  },
  name: {
    color: colors.text,
    fontSize: 20,
    textAlign: 'center',
    marginTop: 15,
    marginBottom: 70,
  },
  listHeader: {
    height: 23,
    marginLeft: 20,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
