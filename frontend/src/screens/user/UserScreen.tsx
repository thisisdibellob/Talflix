import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';
import { useMainTabNavigation } from '../../app/navigation/types';
import { useAuth } from '../../app/providers/AuthProvider';
import { useMemberMaps } from '../../app/providers/MemberMapsProvider';
import { useProfile } from '../../app/providers/ProfileProvider';
import { DownloadedMapRow } from '../../components/downloads/DownloadedMapRow';
import { FolderAccessPrompt } from '../../components/downloads/FolderAccessPrompt';
import { useMemberMapRefresh } from '../../hooks/useMemberMapRefresh';
import { StorageRing } from '../../components/downloads/StorageRing';
import { StorageInfoModal } from '../../components/downloads/StorageInfoModal';
import { usedStorageSlots } from '../../services/download/localMapService';
import { SimpleMapRow } from '../../components/SimpleMapRow';
import { EmptyMapSlot } from '../../components/downloads/EmptyMapSlot';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import type { SimpleMapInfo } from '../../types/content';
import { LegacyIcon } from '../../components/LegacyIcon';

function ListHeader({
  title,
  onPress,
  accessory,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  accessory?: React.ReactNode;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      style={styles.listHeader}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
    >
      <View style={styles.listTitleRow}>
        <Text style={styles.listTitle}>{title}</Text>
        {accessory}
      </View>
      <LegacyIcon name="arrow" size={18} color={colors.text} />
    </Pressable>
  );
}

export function UserScreen() {
  const { contentPaddingBottom } = useFloatingTabBarLayout();
  const navigation = useMainTabNavigation();
  const { isAuthenticated, member, loadMember } = useAuth();
  const { favorites, likes, downloads, downloadLimit } = useMemberMaps();
  const { profileImage, profileName } = useProfile();
  const {
    refreshing,
    loading,
    error,
    refresh,
    needsFolderAccess,
    requestFolderAccess,
  } = useMemberMapRefresh(isAuthenticated, loadMember, {
    refreshOnDownload: true,
    silentAutoRefresh: true,
  });
  const usedSlots = useMemo(() => usedStorageSlots(downloads), [downloads]);
  const storageLimit = !needsFolderAccess && !error ? downloadLimit : null;
  const [storageInfoVisible, setStorageInfoVisible] = useState(false);
  const getItems = (maps: SimpleMapInfo[]) => [...maps].reverse().slice(0, 10);
  const profile =
    profileImage > 0 ? getImageAsset(`profile_${profileImage}`) : undefined;
  const open = (map: Pick<SimpleMapInfo, 'uuid'>) =>
    navigation.navigate('Detail', { uuid: map.uuid });

  const settingsButton = (
    <Pressable
      style={styles.settings}
      onPress={() => navigation.navigate('Settings')}
      accessibilityRole="button"
      accessibilityLabel="설정"
    >
      <LegacyIcon name="settings" size={30} color={colors.muted} />
    </Pressable>
  );

  if (!isAuthenticated) {
    return (
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: contentPaddingBottom },
        ]}
      >
        {settingsButton}
        <View style={styles.guest}>
          <View style={styles.guestIcon}>
            <MaterialIcons
              name="person-outline"
              size={44}
              color={colors.muted}
            />
          </View>
          <Text style={styles.guestTitle}>로그인이 필요해요</Text>
          <Text style={styles.guestMessage}>
            {
              '로그인하면 찜한 리스트, 좋아요 리스트,\n다운로드 리스트를 확인할 수 있어요.'
            }
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Auth')}
            style={({ pressed }) => [
              styles.loginButton,
              pressed && styles.loginButtonPressed,
            ]}
          >
            <Text style={styles.loginButtonText}>로그인 하러가기</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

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
      {settingsButton}
      {profile ? (
        <Image source={profile} style={styles.profile} />
      ) : (
        <View style={styles.profile} />
      )}
      <Text style={styles.name}>{profileName}</Text>
      {member ? (
        <View style={styles.accountArea}>
          <Text style={styles.email}>{member.email}</Text>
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
          <SimpleMapRow
            maps={getItems(favorites)}
            onPress={open}
            emptyState={
              <EmptyMapSlot
                icon="plus"
                message={'찜하기를 눌러\n추가해보세요'}
              />
            }
          />
        </View>
        <View>
          <ListHeader
            title="좋아요 리스트"
            onPress={() => navigation.navigate('MapList', { kind: 'like' })}
          />
          <SimpleMapRow
            maps={getItems(likes)}
            onPress={open}
            emptyState={
              <EmptyMapSlot
                icon="like"
                message={'좋아요를 눌러\n추가해보세요'}
              />
            }
          />
        </View>
        <View>
          <ListHeader
            title="다운로드 리스트"
            onPress={() => navigation.navigate('Downloads')}
            accessory={
              storageLimit ? (
                <Pressable
                  hitSlop={12}
                  onPress={() => setStorageInfoVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel={`저장 공간 ${storageLimit}개 중 ${Math.min(
                    usedSlots,
                    storageLimit,
                  )}개 사용`}
                  accessibilityHint="저장 한도 안내를 엽니다"
                >
                  <StorageRing used={usedSlots} limit={storageLimit} />
                </Pressable>
              ) : null
            }
          />
          {error ? (
            <Pressable onPress={refresh} style={styles.downloadStatus}>
              <Text style={styles.downloadMessage}>{error.message}</Text>
              <Text style={styles.retry}>다시 시도</Text>
            </Pressable>
          ) : null}
          {needsFolderAccess ? (
            <FolderAccessPrompt onPress={requestFolderAccess} />
          ) : null}
          {downloads.slice(0, 10).map(map => (
            <DownloadedMapRow
              key={map.uri}
              map={map}
              onPressMap={() => open(map)}
            />
          ))}
          {!loading &&
          !error &&
          !needsFolderAccess &&
          downloads.length === 0 ? (
            <Text style={[styles.downloadStatus, styles.downloadMessage]}>
              다운로드한 맵 파일이 없습니다.
            </Text>
          ) : null}
        </View>
      </View>
      {storageLimit ? (
        <StorageInfoModal
          visible={storageInfoVisible}
          limit={storageLimit}
          onClose={() => setStorageInfoVisible(false)}
        />
      ) : null}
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
  guestSpacing: { height: 48 },
  guest: { alignItems: 'center', paddingHorizontal: 32, marginTop: 72 },
  guestIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 20,
  },
  guestMessage: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  loginButton: {
    alignSelf: 'stretch',
    height: 48,
    marginTop: 28,
    borderRadius: 10,
    backgroundColor: colors.point,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonPressed: { opacity: 0.8 },
  loginButtonText: { color: colors.black, fontSize: 15, fontWeight: '700' },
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
  listTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  listTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
