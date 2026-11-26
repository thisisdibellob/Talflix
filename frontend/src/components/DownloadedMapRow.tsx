import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../constants/theme';
import {
  openLocalMapFile,
  type DownloadedMap,
} from '../services/download/localMapService';

export function DownloadedMapRow({ map }: { map: DownloadedMap }) {
  const [opening, setOpening] = useState(false);
  const open = async () => {
    if (opening) return;
    setOpening(true);
    try {
      await openLocalMapFile(map);
    } catch (error) {
      Alert.alert(
        '맵 열기 실패',
        error instanceof Error ? error.message : '맵 파일을 열 수 없습니다.',
      );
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
      accessibilityHint={
        Platform.OS === 'ios'
          ? '공유 메뉴에서 Minecraft를 선택하세요.'
          : undefined
      }
    >
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {map.title}
        </Text>
        <Text style={styles.file} numberOfLines={1}>
          {map.fileName} · {(map.size / 1024 / 1024).toFixed(1)} MB
        </Text>
      </View>
      {opening ? (
        <ActivityIndicator color={colors.point} />
      ) : (
        <Text style={styles.open}>열기</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    marginHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.muted,
  },
  info: { flex: 1, marginRight: 12 },
  title: { color: colors.text, fontSize: 15, fontWeight: '600' },
  file: { color: colors.muted, fontSize: 11, marginTop: 5 },
  open: { color: colors.point, fontSize: 13, fontWeight: '600' },
});
