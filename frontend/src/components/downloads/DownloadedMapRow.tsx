import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../../constants/theme';
import {
  openLocalMapFile,
  type DownloadedMap,
} from '../../services/download/localMapService';
import { formatMegabytes } from './DeleteMapsModal';
import { EmptyMapSlot } from './EmptyMapSlot';
import { SelectToggle } from '../SelectToggle';
import { errorMessage } from '../../utils/errorMessage';

const thumbnailWidth = 96;
const thumbnailAspectRatio = 16 / 9;
const rowPaddingVertical = 12;
const rowMarginHorizontal = 12;

export function EmptyDownloadedMapRow() {
  return (
    <EmptyMapSlot
      layoutStyle={styles.emptyRow}
      message="다운로드한 맵 파일이 없습니다."
    />
  );
}

export function DownloadedMapRow({
  map,
  selecting = false,
  selected = false,
  onSelect,
  onPressMap,
}: {
  map: DownloadedMap;
  /** Selection mode: taps toggle selection instead of opening the map. */
  selecting?: boolean;
  selected?: boolean;
  /** Long press enters selection mode; in selection mode any press toggles. Omit to disable. */
  onSelect?: () => void;
  /** 열기 버튼 밖을 눌렀을 때의 동작. 생략하면 행 전체가 맵을 연다. */
  onPressMap?: () => void;
}) {
  const [opening, setOpening] = useState(false);
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  useEffect(() => setThumbnailFailed(false), [map.thumbnailUrl]);
  const open = async () => {
    if (opening) return;
    setOpening(true);
    try {
      await openLocalMapFile(map);
    } catch (error) {
      Alert.alert(
        '맵 열기 실패',
        errorMessage(error, '맵 파일을 열 수 없습니다.'),
      );
    } finally {
      setOpening(false);
    }
  };
  const openHint =
    Platform.OS === 'ios' ? '공유 메뉴에서 Minecraft를 선택하세요.' : undefined;
  // iOS VoiceOver는 행 안의 열기 버튼에 따로 초점을 줄 수 없어 행의 동작으로도 제공한다.
  const accessibilityActions = selecting
    ? []
    : [
        ...(onPressMap ? [{ name: 'open', label: 'Minecraft로 열기' }] : []),
        ...(onSelect ? [{ name: 'longpress', label: '선택' }] : []),
      ];
  const openContent = opening ? (
    <ActivityIndicator size="small" color={colors.point} />
  ) : (
    <Text style={styles.open}>열기</Text>
  );
  return (
    <Pressable
      style={[styles.row, selected && styles.selected]}
      onPress={selecting ? onSelect : onPressMap ?? open}
      onLongPress={onSelect}
      disabled={opening}
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityState={selecting ? { checked: selected } : undefined}
      accessibilityLabel={
        selecting
          ? map.title
          : `${map.title}, ${onPressMap ? '상세 보기' : 'Minecraft로 열기'}`
      }
      accessibilityHint={selecting || onPressMap ? undefined : openHint}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={event => {
        if (event.nativeEvent.actionName === 'longpress') onSelect?.();
        if (event.nativeEvent.actionName === 'open') open();
      }}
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
        <Text style={styles.title} numberOfLines={2}>
          {map.title}
        </Text>
        <Text style={styles.size}>{formatMegabytes(map.size)}</Text>
      </View>
      {selecting ? (
        <SelectToggle selected={selected} />
      ) : onPressMap ? (
        <Pressable
          style={styles.openButton}
          hitSlop={10}
          onPress={open}
          onLongPress={onSelect}
          disabled={opening}
          accessibilityRole="button"
          accessibilityLabel={`${map.title}, Minecraft로 열기`}
          accessibilityHint={openHint}
        >
          {openContent}
        </Pressable>
      ) : (
        <View style={styles.openButton}>{openContent}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // margin 12 + padding 8 keeps content at the 20dp inset while the selected highlight extends 8dp wider.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rowPaddingVertical,
    paddingHorizontal: 8,
    marginHorizontal: rowMarginHorizontal,
    borderRadius: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(160, 160, 160, 0.25)',
  },
  emptyRow: {
    marginHorizontal: rowMarginHorizontal,
    minHeight:
      thumbnailWidth / thumbnailAspectRatio +
      rowPaddingVertical * 2 +
      StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
  },
  selected: { backgroundColor: 'rgba(27, 194, 88, 0.10)' },
  thumbnail: {
    width: thumbnailWidth,
    aspectRatio: thumbnailAspectRatio,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    marginRight: 12,
  },
  thumbnailImage: { width: '100%', height: '100%' },
  info: { flex: 1, marginRight: 12 },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  size: { color: colors.muted, fontSize: 11, marginTop: 4 },
  openButton: {
    minWidth: 52,
    height: 30,
    borderRadius: 15,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(27, 194, 88, 0.15)',
  },
  open: { color: colors.point, fontSize: 13, fontWeight: '700' },
});
