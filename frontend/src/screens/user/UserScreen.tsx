import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAppState } from '../../app/AppState';
import { DownloadedMapRow } from '../../components/DownloadedMapRow';
import { FolderAccessPrompt } from '../../components/FolderAccessPrompt';
import { useMemberMapRefresh } from '../../hooks/useMemberMapRefresh';
import { StorageRing } from '../../components/StorageRing';
import { StorageInfoModal } from '../../components/StorageInfoModal';
import { usedStorageSlots } from '../../services/download/localMapService';
import { SimpleMapRow } from '../../components/SimpleMapRow';
import { EmptyMapSlot } from '../../components/EmptyMapSlot';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import type { SimpleMapInfo } from '../../services/content/contentService';
import { LegacyIcon } from '../../components/LegacyIcon';
import { ApiError } from '../../services/member/memberService';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';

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
  const navigation = useNavigation<any>();
  const state = useAppState();
  const { isAuthenticated, loadMember } = state;
  const { refreshing, error, refresh, needsFolderAccess, requestFolderAccess } =
    useMemberMapRefresh(isAuthenticated, loadMember);
  useFocusEffect(useCallback(() => {
    if (!isAuthenticated) navigation.navigate('Auth');
  }, [isAuthenticated, navigation]));
  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) navigation.navigate('Auth');
  }, [error, navigation]);
  const usedSlots = useMemo(() => usedStorageSlots(state.downloads), [state.downloads]);
  const storageLimit = !needsFolderAccess && !error ? state.downloadLimit : null;
  const [storageInfoVisible, setStorageInfoVisible] = useState(false);
  const getItems = (maps: SimpleMapInfo[]) =>
    [...maps].reverse().slice(0, 10);
  const profile =
    state.profileImage > 0
      ? getImageAsset(`profile_${state.profileImage}`)
      : undefined;
  const open = (map: SimpleMapInfo) =>
    navigation.navigate('Detail', { uuid: map.uuid });
  const handleLogout = () => {
    Alert.alert('로그아웃', '현재 계정에서 로그아웃할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '로그아웃',
        onPress: () => {
          state
            .logout()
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
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.point} />}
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
      <Text style={styles.name}>{state.profileName}</Text>
      {state.member ? (
        <View style={styles.accountArea}>
          <Text style={styles.email}>{state.member.email}</Text>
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
            onPress={() => navigation.navigate('MyList', { kind: 'favorite' })}
          />
          <SimpleMapRow
            maps={getItems(state.favorites)}
            onPress={open}
            emptyState={<EmptyMapSlot icon="plus" message={'찜하기를 눌러\n추가해보세요'} />}
          />
        </View>
        <View>
          <ListHeader
            title="좋아요 리스트"
            onPress={() => navigation.navigate('MyList', { kind: 'like' })}
          />
          <SimpleMapRow
            maps={getItems(state.likes)}
            onPress={open}
            emptyState={<EmptyMapSlot icon="like" message={'좋아요를 눌러\n추가해보세요'} />}
          />
        </View>
        <View>
          <ListHeader
            title="다운로드 리스트"
            onPress={() => navigation.navigate('Downloads')}
            accessory={storageLimit ? (
              <Pressable
                hitSlop={12}
                onPress={() => setStorageInfoVisible(true)}
                accessibilityRole="button"
                accessibilityLabel={`저장 공간 ${storageLimit}개 중 ${Math.min(usedSlots, storageLimit)}개 사용`}
                accessibilityHint="저장 한도 안내를 엽니다"
              >
                <StorageRing used={usedSlots} limit={storageLimit} />
              </Pressable>
            ) : null}
          />
          {error ? (
            <Pressable onPress={refresh} style={styles.downloadStatus}>
              <Text style={styles.downloadMessage}>{error.message}</Text>
              <Text style={styles.retry}>다시 시도</Text>
            </Pressable>
          ) : null}
          {needsFolderAccess ? <FolderAccessPrompt onPress={requestFolderAccess} /> : null}
          {state.downloads.slice(0, 10).map(map => <DownloadedMapRow key={map.uri} map={map} />)}
          {!refreshing && !error && !needsFolderAccess && state.downloads.length === 0 ? (
            <Text style={[styles.downloadStatus, styles.downloadMessage]}>다운로드한 맵 파일이 없습니다.</Text>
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
  listTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  listTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
