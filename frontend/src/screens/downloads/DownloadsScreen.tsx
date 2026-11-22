import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppState } from '../../app/AppState';
import { DownloadedMapRow } from '../../components/DownloadedMapRow';
import { DownloadStorageSummary } from '../../components/DownloadStorageSummary';
import { FolderAccessPrompt } from '../../components/FolderAccessPrompt';
import { ScreenHeader } from '../../components/ScreenHeader';
import { StorageInfoModal } from '../../components/StorageInfoModal';
import { colors } from '../../constants/theme';
import { useMemberMapRefresh } from '../../hooks/useMemberMapRefresh';
import { usedStorageSlots } from '../../services/download/localMapService';
import type { RootStackParamList } from '../../types/content';

type Props = NativeStackScreenProps<RootStackParamList, 'Downloads'>;

export function DownloadsScreen({ navigation }: Props) {
  const { downloads, downloadLimit, refreshMapReactions, isAuthenticated } = useAppState();
  const { refreshing, error, refresh, needsFolderAccess, requestFolderAccess } =
    useMemberMapRefresh(isAuthenticated, refreshMapReactions);
  const usedSlots = useMemo(() => usedStorageSlots(downloads), [downloads]);
  const [storageInfoVisible, setStorageInfoVisible] = useState(false);
  return (
    <View style={styles.screen}>
      <ScreenHeader title="다운로드 리스트" onBack={navigation.goBack} insetAboveBar />
      <FlatList
        data={downloads}
        keyExtractor={map => map.uri}
        renderItem={({ item }) => <DownloadedMapRow map={item} />}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            {error ? (
              <Pressable onPress={refresh} style={styles.status}>
                <Text style={styles.message}>{error.message}</Text>
                <Text style={styles.retry}>다시 시도</Text>
              </Pressable>
            ) : null}
            {needsFolderAccess ? <FolderAccessPrompt onPress={requestFolderAccess} /> : null}
            {!needsFolderAccess && !error && downloadLimit ? (
              <DownloadStorageSummary
                used={usedSlots}
                limit={downloadLimit}
                onPress={() => setStorageInfoVisible(true)}
              />
            ) : null}
          </>
        }
        ListEmptyComponent={!refreshing && !error && !needsFolderAccess ? (
          <Text style={[styles.status, styles.message]}>다운로드한 맵 파일이 없습니다.</Text>
        ) : null}
      />
      {downloadLimit ? (
        <StorageInfoModal
          visible={storageInfoVisible}
          limit={downloadLimit}
          onClose={() => setStorageInfoVisible(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 40 },
  status: { margin: 24 },
  message: { color: colors.muted, textAlign: 'center', lineHeight: 22 },
  retry: { color: colors.point, textAlign: 'center', marginTop: 10 },
});
