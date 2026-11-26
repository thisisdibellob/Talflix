import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { useAuth } from '../../app/providers/AuthProvider';
import { useMemberMaps } from '../../app/providers/MemberMapsProvider';
import { DownloadedMapRow } from '../../components/DownloadedMapRow';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { useMemberMapRefresh } from '../../hooks/useMemberMapRefresh';

type Props = RootStackScreenProps<'Downloads'>;

export function DownloadsScreen({ navigation }: Props) {
  const { isAuthenticated } = useAuth();
  const { downloads, refreshMemberMaps } = useMemberMaps();
  const { refreshing, error, refresh } = useMemberMapRefresh(
    isAuthenticated,
    refreshMemberMaps,
  );
  return (
    <View style={styles.screen}>
      <ScreenHeader title="다운로드 리스트" onBack={navigation.goBack} />
      <FlatList
        data={downloads}
        keyExtractor={map => map.uri}
        renderItem={({ item }) => <DownloadedMapRow map={item} />}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          error ? (
            <Pressable onPress={refresh} style={styles.status}>
              <Text style={styles.message}>{error.message}</Text>
              <Text style={styles.retry}>다시 시도</Text>
            </Pressable>
          ) : null
        }
        ListEmptyComponent={
          !refreshing && !error ? (
            <Text style={[styles.status, styles.message]}>
              다운로드한 맵 파일이 없습니다.
            </Text>
          ) : null
        }
      />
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
