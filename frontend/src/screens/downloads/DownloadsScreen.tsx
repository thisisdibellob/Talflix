import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { useAuth } from '../../app/providers/AuthProvider';
import { useMemberMaps } from '../../app/providers/MemberMapsProvider';
import {
  DeleteMapsModal,
  formatMegabytes,
} from '../../components/downloads/DeleteMapsModal';
import { DownloadedMapRow } from '../../components/downloads/DownloadedMapRow';
import { DownloadStorageSummary } from '../../components/downloads/DownloadStorageSummary';
import { FolderAccessPrompt } from '../../components/downloads/FolderAccessPrompt';
import { ScreenHeader } from '../../components/ScreenHeader';
import { StorageInfoModal } from '../../components/downloads/StorageInfoModal';
import { Toast } from '../../components/Toast';
import { colors } from '../../constants/theme';
import { useMemberMapRefresh } from '../../hooks/useMemberMapRefresh';
import {
  deleteLocalMapFile,
  usedStorageSlots,
} from '../../services/download/localMapService';

type Props = RootStackScreenProps<'Downloads'>;

export function DownloadsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const { downloads, downloadLimit, refreshMemberMaps } = useMemberMaps();
  const { refreshing, error, refresh, needsFolderAccess, requestFolderAccess } =
    useMemberMapRefresh(isAuthenticated, refreshMemberMaps, {
      refreshOnDownload: true,
    });
  const usedSlots = useMemo(() => usedStorageSlots(downloads), [downloads]);
  const [storageInfoVisible, setStorageInfoVisible] = useState(false);

  const [selecting, setSelecting] = useState(false);
  const [selectedUris, setSelectedUris] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ text: string } | null>(null);
  // Files can vanish on refresh, so only count selections that are still listed.
  const selectedMaps = useMemo(
    () => downloads.filter(map => selectedUris.has(map.uri)),
    [downloads, selectedUris],
  );
  const selectedBytes = selectedMaps.reduce((sum, map) => sum + map.size, 0);

  const exitSelection = useCallback(() => {
    setSelecting(false);
    setSelectedUris(new Set());
  }, []);
  const toggle = useCallback((uri: string) => {
    setSelecting(true);
    setSelectedUris(current => {
      const next = new Set(current);
      if (!next.delete(uri)) next.add(uri);
      return next;
    });
  }, []);

  // Back (hardware button or gesture) leaves selection mode before leaving the screen.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', event => {
        if (!selecting) return;
        event.preventDefault();
        exitSelection();
      }),
    [exitSelection, navigation, selecting],
  );
  useEffect(() => {
    if (needsFolderAccess || downloads.length === 0) exitSelection();
  }, [downloads.length, exitSelection, needsFolderAccess]);

  const deleteSelected = async () => {
    setDeleting(true);
    let deletedCount = 0;
    let deletedBytes = 0;
    let failure: unknown = null;
    for (const map of selectedMaps) {
      try {
        if (await deleteLocalMapFile(map)) {
          deletedCount += 1;
          deletedBytes += map.size;
        }
      } catch (cause) {
        failure = cause;
      }
    }
    setDeleting(false);
    setConfirmVisible(false);
    exitSelection();
    await refresh();
    if (deletedCount > 0) {
      setToast({
        text: `맵 ${deletedCount}개를 삭제했어요 · ${formatMegabytes(
          deletedBytes,
        )} 확보`,
      });
    }
    if (failure || deletedCount < selectedMaps.length) {
      Alert.alert(
        '일부 맵을 삭제하지 못했어요',
        failure instanceof Error
          ? failure.message
          : '파일이 변경되었거나 이미 삭제되었습니다. 목록을 확인해 주세요.',
      );
    }
  };

  const count = selectedMaps.length;
  return (
    <View style={styles.screen}>
      {selecting ? (
        <ScreenHeader
          title={`${count}개 선택`}
          onBack={exitSelection}
          backIcon="close"
          backLabel="선택 취소"
          insetAboveBar
          right={
            <Pressable
              hitSlop={12}
              onPress={() => setConfirmVisible(true)}
              disabled={count === 0}
              accessibilityRole="button"
              accessibilityState={{ disabled: count === 0 }}
            >
              <Text
                style={[styles.delete, count === 0 && styles.deleteDisabled]}
              >
                삭제
              </Text>
            </Pressable>
          }
        />
      ) : (
        <ScreenHeader
          title="다운로드 리스트"
          onBack={navigation.goBack}
          insetAboveBar
        />
      )}
      <FlatList
        data={downloads}
        keyExtractor={map => map.uri}
        extraData={selectedUris}
        renderItem={({ item }) => (
          <DownloadedMapRow
            map={item}
            selecting={selecting}
            selected={selectedUris.has(item.uri)}
            onSelect={() => toggle(item.uri)}
            onPressMap={() =>
              navigation.navigate('Detail', { uuid: item.uuid })
            }
          />
        )}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        ListHeaderComponent={
          <>
            {error ? (
              <Pressable onPress={refresh} style={styles.status}>
                <Text style={styles.message}>{error.message}</Text>
                <Text style={styles.retry}>다시 시도</Text>
              </Pressable>
            ) : null}
            {needsFolderAccess ? (
              <FolderAccessPrompt onPress={requestFolderAccess} />
            ) : null}
            {!needsFolderAccess && !error && downloadLimit ? (
              <DownloadStorageSummary
                used={usedSlots}
                limit={downloadLimit}
                onPress={() => setStorageInfoVisible(true)}
              />
            ) : null}
          </>
        }
        ListEmptyComponent={
          !refreshing && !error && !needsFolderAccess ? (
            <Text style={[styles.status, styles.message]}>
              다운로드한 맵 파일이 없습니다.
            </Text>
          ) : null
        }
      />
      {downloadLimit ? (
        <StorageInfoModal
          visible={storageInfoVisible}
          limit={downloadLimit}
          onClose={() => setStorageInfoVisible(false)}
        />
      ) : null}
      <DeleteMapsModal
        visible={confirmVisible}
        count={count}
        bytes={selectedBytes}
        deleting={deleting}
        onCancel={() => setConfirmVisible(false)}
        onConfirm={deleteSelected}
      />
      <Toast message={toast} onHide={useCallback(() => setToast(null), [])} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  status: { margin: 24 },
  message: { color: colors.muted, textAlign: 'center', lineHeight: 22 },
  retry: { color: colors.point, textAlign: 'center', marginTop: 10 },
  delete: { color: colors.danger, fontSize: 16, fontWeight: '700' },
  deleteDisabled: { color: '#5F616A' },
});
