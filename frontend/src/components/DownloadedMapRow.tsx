import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import { openLocalMapFile, type DownloadedMap } from '../services/download/localMapService';

export function DownloadedMapRow({ map }: { map: DownloadedMap }) {
  const [opening, setOpening] = useState(false);
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  useEffect(() => setThumbnailFailed(false), [map.thumbnailUrl]);
  const open = async () => {
    if (opening) return;
    setOpening(true);
    try {
      await openLocalMapFile(map);
    } catch (error) {
      Alert.alert('맵 열기 실패', error instanceof Error ? error.message : '맵 파일을 열 수 없습니다.');
    } finally {
      setOpening(false);
    }
  };
  return (
    <Pressable
      style={styles.row}
      onPress={open}
      disabled={opening}
      accessibilityRole="button"
      accessibilityLabel={`${map.title}, Minecraft로 열기`}
      accessibilityHint={Platform.OS === 'ios' ? '공유 메뉴에서 Minecraft를 선택하세요.' : undefined}
    >
      <View style={styles.thumbnail}>
        {map.thumbnailUrl && !thumbnailFailed ? (
          <Image
            source={{ uri: map.thumbnailUrl }}
            style={styles.thumbnailImage}
            resizeMode="cover"
            onError={() => setThumbnailFailed(true)}
          />
        ) : null}
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>{map.title}</Text>
        <Text style={styles.size}>{(map.size / 1024 / 1024).toFixed(1)} MB</Text>
      </View>
      <View style={styles.openButton}>
        {opening ? <ActivityIndicator size="small" color={colors.point} /> : <Text style={styles.open}>열기</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, marginHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(160, 160, 160, 0.25)' },
  thumbnail: { width: 96, aspectRatio: 16 / 9, borderRadius: 6, overflow: 'hidden',
    backgroundColor: colors.surface, marginRight: 12 },
  thumbnailImage: { width: '100%', height: '100%' },
  info: { flex: 1, marginRight: 12 },
  title: { color: colors.text, fontSize: 15, fontWeight: '600', lineHeight: 20 },
  size: { color: colors.muted, fontSize: 11, marginTop: 4 },
  openButton: { minWidth: 52, height: 30, borderRadius: 15, paddingHorizontal: 13,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(27, 194, 88, 0.15)' },
  open: { color: colors.point, fontSize: 13, fontWeight: '700' },
});
