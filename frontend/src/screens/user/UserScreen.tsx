import React, { useCallback, useEffect } from 'react';
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';
import { useMainTabNavigation } from '../../app/navigation/types';
import { useAuth } from '../../app/providers/AuthProvider';
import { useMemberMaps } from '../../app/providers/MemberMapsProvider';
import { useProfile } from '../../app/providers/ProfileProvider';
import { DownloadedMapRow } from '../../components/DownloadedMapRow';
import { useMemberMapRefresh } from '../../hooks/useMemberMapRefresh';
import { SimpleMapRow } from '../../components/SimpleMapRow';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import type { SimpleMapInfo } from '../../types/content';
import { LegacyIcon } from '../../components/LegacyIcon';
import { ApiError } from '../../services/api/apiClient';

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
  const { contentPaddingBottom } = useFloatingTabBarLayout();
  const navigation = useMainTabNavigation();
  const { isAuthenticated, member, loadMember, logout } = useAuth();
  const { favorites, likes, downloads } = useMemberMaps();
  const { profileImage, profileName } = useProfile();
  const { refreshing, error, refresh } = useMemberMapRefresh(
    isAuthenticated,
    loadMember,
  );
  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) navigation.navigate('Auth');
    }, [isAuthenticated, navigation]),
  );
  useEffect(() => {
    if (error instanceof ApiError && error.status === 401)
      navigation.navigate('Auth');
  }, [error, navigation]);
  const getItems = (maps: SimpleMapInfo[]) => [...maps].reverse().slice(0, 10);
  const profile =
    profileImage > 0 ? getImageAsset(`profile_${profileImage}`) : undefined;
  const open = (map: SimpleMapInfo) =>
    navigation.navigate('Detail', { uuid: map.uuid });
  const handleLogout = () => {
    Alert.alert('로그아웃', '현재 계정에서 로그아웃할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '로그아웃',
        onPress: () => {
          logout()
            .then(() => navigation.navigate('Home'))
            .catch(() =>
              Alert.alert(
                '오류',
                '로그아웃하지 못했습니다. 다시 시도해 주세요.',
              ),
            );
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.screen}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.point}
        />
      }
      contentContainerStyle={[
        styles.content,
        { paddingBottom: contentPaddingBottom },
      ]}
    >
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
      <Text style={styles.name}>{profileName}</Text>
      {member ? (
        <View style={styles.accountArea}>
          <Text style={styles.email}>{member.email}</Text>
          <Pressable style={styles.secondaryButton} onPress={handleLogout}>
            <Text style={styles.secondaryButtonText}>로그아웃</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.guestSpacing} />
      )}
      <View style={styles.listSections}>
        <View>
          <ListHeader
            title="내가 찜한 리스트"
            onPress={() => navigation.navigate('MapList', { kind: 'favorite' })}
          />
          <SimpleMapRow maps={getItems(favorites)} onPress={open} />
        </View>
        <View>
          <ListHeader
            title="좋아요 리스트"
            onPress={() => navigation.navigate('MapList', { kind: 'like' })}
          />
          <SimpleMapRow maps={getItems(likes)} onPress={open} />
        </View>
        <View>
          <ListHeader
            title="다운로드 리스트"
            onPress={() => navigation.navigate('Downloads')}
          />
          {error ? (
            <Pressable onPress={refresh} style={styles.downloadStatus}>
              <Text style={styles.downloadMessage}>{error.message}</Text>
              <Text style={styles.retry}>다시 시도</Text>
            </Pressable>
          ) : null}
          {downloads.slice(0, 10).map(map => (
            <DownloadedMapRow key={map.uri} map={map} />
          ))}
          {!refreshing && !error && downloads.length === 0 ? (
            <Text style={[styles.downloadStatus, styles.downloadMessage]}>
              다운로드한 맵 파일이 없습니다.
            </Text>
          ) : null}
        </View>
      </View>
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
    marginBottom: 8,
  },
  accountArea: { alignItems: 'center', marginBottom: 48 },
  email: { color: colors.muted, fontSize: 12, marginBottom: 12 },
  secondaryButton: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.muted,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  secondaryButtonText: { color: colors.muted, fontSize: 12 },
  guestSpacing: { height: 48 },
  downloadStatus: { marginHorizontal: 20, marginVertical: 14 },
  downloadMessage: { color: colors.muted, fontSize: 12, lineHeight: 20 },
  retry: { color: colors.point, marginTop: 8 },
  listSections: { gap: 3 },
  listHeader: {
    height: 23,
    marginBottom: 6,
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
