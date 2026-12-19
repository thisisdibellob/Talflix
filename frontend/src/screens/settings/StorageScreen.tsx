import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  SectionList,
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
import { StorageInfoModal } from '../../components/downloads/StorageInfoModal';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Toast } from '../../components/Toast';
import { colors } from '../../constants/theme';
import { useMemberMapRefresh } from '../../hooks/useMemberMapRefresh';
import {
  deleteLocalMapFile,
  usedStorageSlots,
} from '../../services/download/localMapService';

type Props = RootStackScreenProps<'Storage'>;

export function StorageScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const { downloads, downloadLimit, refreshMemberMaps } = useMemberMaps();
  const { refreshing, error, refresh, needsFolderAccess, requestFolderAccess } =
    useMemberMapRefresh(isAuthenticated, refreshMemberMaps);
  const [storageInfoVisible, setStorageInfoVisible] = useState(false);
  const usedSlots = useMemo(() => usedStorageSlots(downloads), [downloads]);
  // 같은 맵을 여러 번 받은 사본도 실제 용량을 차지하므로 모두 더한다.
  const totalBytes = useMemo(
    () => downloads.reduce((sum, map) => sum + map.size, 0),
    [downloads],
  );
  const ready = !needsFolderAccess && !error;

  const [selecting, setSelecting] = useState(false);
  const [selectedUris, setSelectedUris] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ text: string } | null>(null);
  // 새로고침으로 사라진 파일은 선택에서 뺀다.
  const selectedMaps = useMemo(
    () => downloads.filter(map => selectedUris.has(map.uri)),
    [downloads, selectedUris],
  );
  const selectedBytes = selectedMaps.reduce((sum, map) => sum + map.size, 0);
  const count = selectedMaps.length;
  // 선택 모드 진입만 바뀌어도 고정 줄(취소·삭제)이 다시 그려지도록 함께 넘긴다.
  const listState = useMemo(
    () => ({ selecting, selectedUris }),
    [selecting, selectedUris],
  );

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

  // 선택 중에 뒤로 가기를 하면 화면을 닫지 않고 선택만 해제한다.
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
    if (!ready || downloads.length === 0) exitSelection();
  }, [downloads.length, exitSelection, ready]);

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

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="저장 공간"
        onBack={navigation.goBack}
        insetAboveBar
      />
      <SectionList
        sections={ready && downloads.length > 0 ? [{ data: downloads }] : []}
        keyExtractor={map => map.uri}
        stickySectionHeadersEnabled
        renderSectionHeader={() => (
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>
              {selecting ? `${count}개 선택` : '저장된 맵'}
            </Text>
            {selecting ? (
              <Pressable
                hitSlop={12}
                onPress={exitSelection}
                accessibilityRole="button"
                accessibilityLabel="선택 취소"
              >
                <Text style={styles.cancel}>취소</Text>
              </Pressable>
            ) : null}
            <Pressable
              hitSlop={12}
              onPress={
                selecting
                  ? () => setConfirmVisible(true)
                  : () => setSelecting(true)
              }
              disabled={selecting && count === 0}
              accessibilityRole="button"
              accessibilityLabel={
                selecting ? '선택한 맵 삭제' : '삭제할 맵 선택'
              }
              accessibilityState={{ disabled: selecting && count === 0 }}
            >
              <Text
                style={[
                  styles.delete,
                  selecting && count === 0 && styles.deleteDisabled,
                ]}
              >
                삭제
              </Text>
            </Pressable>
          </View>
        )}
        extraData={listState}
        renderItem={({ item }) => (
          <DownloadedMapRow
            map={item}
            selecting={selecting}
            selected={selectedUris.has(item.uri)}
            onSelect={() => toggle(item.uri)}
          />
        )}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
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
            {ready && downloadLimit ? (
              <DownloadStorageSummary
                used={usedSlots}
                limit={downloadLimit}
                onPress={() => setStorageInfoVisible(true)}
              />
            ) : null}
            {ready ? (
              <View style={styles.card}>
                <Text style={styles.label}>저장된 맵 파일 용량</Text>
                <Text style={styles.size}>{formatMegabytes(totalBytes)}</Text>
              </View>
            ) : null}
          </>
        }
        ListEmptyComponent={
          ready && !refreshing ? (
            <Text style={[styles.status, styles.message]}>
              저장된 맵 파일이 없어요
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
  content: { paddingTop: 4 },
  status: { margin: 24 },
  message: { color: colors.muted, textAlign: 'center', lineHeight: 22 },
  retry: { color: colors.point, textAlign: 'center', marginTop: 10 },
  cancel: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  delete: { color: colors.danger, fontSize: 14, fontWeight: '700' },
  deleteDisabled: { color: '#5F616A' },
  card: {
    marginHorizontal: 20,
    marginTop: 8,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  label: { color: colors.text, fontSize: 13 },
  size: {
    color: colors.point,
    fontSize: 22,
    fontWeight: '700',
    marginTop: 10,
  },
  // 고정될 때 아래 리스트가 비치지 않도록 화면 배경색을 깐다.
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 12,
    backgroundColor: colors.background,
  },
  sectionTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
