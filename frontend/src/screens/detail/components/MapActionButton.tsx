import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  LegacyIcon,
  type LegacyIconName,
} from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';
import { useLocalMapFile } from '../../../hooks/useLocalMapFile';
import { useMapDownload } from '../../../hooks/useMapDownload';
import { needsCellularConfirm } from '../../../services/download/downloadPreferences';
import {
  openLocalMapFile,
  requestMapFolderAccess,
  type LocalMapFile,
} from '../../../services/download/localMapService';
import {
  mapDownloads,
  type MapDownload,
} from '../../../services/download/mapDownloadStore';
import { errorMessage } from '../../../utils/errorMessage';

const PRESS_COLOR = 'rgba(0, 0, 0, 0.18)';
const DONE_VISIBLE_MS = 1200;

type Mode =
  | 'download'
  | 'externalSource'
  | 'unavailable'
  | 'progress'
  | 'done'
  | 'failed'
  | 'connectFolder'
  | 'play';

const idleContent: Record<
  Exclude<Mode, 'progress'>,
  { icon: LegacyIconName; label: string }
> = {
  download: { icon: 'download', label: '다운로드' },
  externalSource: { icon: 'externalLink', label: '출처에서 다운로드' },
  unavailable: { icon: 'download', label: '다운로드 불가' },
  done: { icon: 'check', label: '다운로드 완료' },
  failed: { icon: 'retry', label: '다시 시도' },
  connectFolder: { icon: 'folder', label: '폴더 연결하고 플레이하기' },
  play: { icon: 'play', label: '플레이하기' },
};

function normalizeSourceUrl(sourceUrl?: string | null): string | null {
  const trimmed = sourceUrl?.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function megabytes(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

function progressPercent({ received, total }: MapDownload): number | null {
  if (!total) return null;
  return Math.min(100, Math.max(0, Math.floor((received / total) * 100)));
}

function progressLabel(download: MapDownload, percent: number | null) {
  if (download.status === 'preparing') return '준비 중...';
  if (download.status === 'paused') {
    return percent === null ? '연결 대기 중' : `연결 대기 중 ${percent}%`;
  }
  return percent === null ? '다운로드 중...' : `다운로드 중 ${percent}%`;
}

function captionText(mode: Mode, download?: MapDownload): string | null {
  if (mode === 'externalSource') return '제작자 출처 페이지로 이동해요';
  if (mode === 'unavailable') return '출처 링크가 등록되지 않은 맵이에요';
  if (mode === 'failed') return '다운로드하지 못했어요';
  if (mode === 'connectFolder') return '연결하면 앱에서 바로 실행할 수 있어요';
  if (mode !== 'progress' || !download) return null;
  if (download.status === 'paused') {
    return '네트워크가 연결되면 이어서 받아요';
  }
  const size =
    download.status === 'running'
      ? download.total
        ? `${megabytes(download.received)} / ${megabytes(download.total)}`
        : download.received > 0
        ? megabytes(download.received)
        : null
      : null;
  // iOS는 앱을 벗어나면 다운로드가 끊길 수 있다.
  const notice = Platform.OS === 'ios' ? '앱을 닫지 말아 주세요' : null;
  return [size, notice].filter(Boolean).join(' · ') || null;
}

/** 채워진 부분과 남은 부분의 글자색을 다르게 하려고 같은 문구를 두 겹으로 그린다. */
function ProgressContent({ download }: { download: MapDownload }) {
  const [width, setWidth] = useState(0);
  const percent = progressPercent(download);
  const label = progressLabel(download, percent);
  const paused = download.status === 'paused';

  return (
    <View
      style={styles.button}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
    >
      {percent === null && !paused ? (
        <ActivityIndicator size="small" color={colors.white} />
      ) : null}
      <Text style={[styles.text, styles.lightText]}>{label}</Text>
      {percent !== null ? (
        <View
          pointerEvents="none"
          style={[
            styles.fill,
            paused && styles.pausedFill,
            { width: `${percent}%` },
          ]}
        >
          <View style={[styles.button, { width }]}>
            <Text style={[styles.text, paused && styles.lightText]}>
              {label}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** 기기에 맵 파일이 있으면 플레이하기, 없으면 다운로드(또는 출처 이동) 버튼. 받는 동안에는 진행률을 보여 준다. */
export function MapActionButton({
  uuid,
  title,
  downloadable,
  sourceUrl,
}: {
  uuid: string;
  title: string;
  downloadable: boolean;
  sourceUrl: string | null;
}) {
  const { file, folderAccess, checked, check } = useLocalMapFile(uuid);
  const { download, wasCompleted } = useMapDownload(uuid);
  const [isOpening, setIsOpening] = useState(false);
  const status = download?.status;
  const externalUrl = normalizeSourceUrl(sourceUrl);

  // 파일을 먼저 확인해 다운로드 버튼이 잠깐 다시 보이지 않게 한다.
  useEffect(() => {
    if (status !== 'done') return undefined;
    let mounted = true;
    const shown = new Promise<void>(resolve =>
      setTimeout(resolve, DONE_VISIBLE_MS),
    );
    Promise.all([check(), shown]).then(() => {
      if (mounted) mapDownloads.dismissDone(uuid);
    });
    return () => {
      mounted = false;
    };
  }, [check, status, uuid]);

  let mode: Mode = 'download';
  if (status === 'done') mode = 'done';
  else if (mapDownloads.isActive(uuid)) mode = 'progress';
  else if (file) mode = 'play';
  else if (!downloadable) mode = externalUrl ? 'externalSource' : 'unavailable';
  else if (status === 'failed') mode = 'failed';
  else if (!folderAccess && wasCompleted) mode = 'connectFolder';

  const openExternalSource = async () => {
    if (!externalUrl) return;
    try {
      await Linking.openURL(externalUrl);
    } catch {
      Alert.alert('링크 열기 실패', '출처 링크를 열 수 없습니다.');
    }
  };

  const startDownload = async () => {
    const confirmCellular = await needsCellularConfirm().catch(() => false);
    if (confirmCellular) {
      Alert.alert(
        'Wi-Fi에 연결되어 있지 않습니다',
        '모바일 데이터로 받을까요?',
        [
          { text: '취소', style: 'cancel' },
          { text: '받기', onPress: () => mapDownloads.start(uuid, title) },
        ],
      );
      return;
    }

    mapDownloads.start(uuid, title);
  };

  const play = async (target: LocalMapFile) => {
    setIsOpening(true);
    try {
      await openLocalMapFile(target);
    } catch (error) {
      Alert.alert(
        '맵 열기 실패',
        errorMessage(error, '맵 파일을 열 수 없습니다.'),
      );
      await check();
    } finally {
      setIsOpening(false);
    }
  };

  const connectFolder = async () => {
    try {
      await requestMapFolderAccess();
    } catch (error) {
      if (
        (error as { code?: string } | null)?.code !== 'FOLDER_ACCESS_CANCELLED'
      ) {
        Alert.alert(
          '폴더 연결 실패',
          errorMessage(error, '저장 폴더를 연결하지 못했습니다.'),
        );
      }
      return;
    }
    const found = await check();
    if (found) {
      await play(found);
      return;
    }
    Alert.alert(
      '맵 파일을 찾을 수 없습니다',
      '파일이 삭제되었거나 이동되었습니다. 다시 다운로드해 주세요.',
    );
  };

  const press = () => {
    if (mode === 'play' && file) return play(file);
    if (mode === 'connectFolder') return connectFolder();
    if (mode === 'externalSource') return openExternalSource();
    if (mode === 'unavailable') return undefined;
    return startDownload();
  };

  const inProgress = mode === 'progress' && download;
  const percent = inProgress ? progressPercent(download) : null;
  const caption = captionText(mode, download);
  const label = inProgress
    ? progressLabel(download, percent)
    : idleContent[mode as Exclude<Mode, 'progress'>].label;
  const isLightForeground = mode === 'failed' || mode === 'unavailable';

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.clip,
          (mode === 'play' || mode === 'connectFolder') && styles.play,
          (mode === 'failed' || mode === 'unavailable') && styles.failed,
          inProgress && styles.track,
          status === 'paused' && styles.paused,
          (isOpening || mode === 'unavailable') && styles.disabled,
        ]}
      >
        <Pressable
          accessibilityRole={inProgress ? 'progressbar' : 'button'}
          accessibilityLabel={label}
          accessibilityValue={
            percent === null ? undefined : { min: 0, max: 100, now: percent }
          }
          accessibilityHint={
            mode === 'play' && Platform.OS === 'ios'
              ? '공유 메뉴에서 Minecraft를 선택하세요.'
              : undefined
          }
          android_ripple={{ color: PRESS_COLOR, borderless: false }}
          style={({ pressed }) =>
            pressed && Platform.OS === 'ios' && styles.pressed
          }
          onPress={press}
          disabled={
            mode === 'progress' ||
            mode === 'done' ||
            mode === 'unavailable' ||
            isOpening ||
            !checked
          }
        >
          {inProgress ? (
            <ProgressContent download={download} />
          ) : (
            <View style={styles.button}>
              <LegacyIcon
                name={idleContent[mode as Exclude<Mode, 'progress'>].icon}
                size={22}
                color={isLightForeground ? colors.white : colors.black}
              />
              <Text
                style={[styles.text, isLightForeground && styles.lightText]}
              >
                {label}
              </Text>
            </View>
          )}
        </Pressable>
      </View>
      {caption ? (
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
          style={[styles.caption, mode === 'failed' && styles.errorCaption]}
        >
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: 20, marginTop: 28 },
  // Android ripple은 자기 뷰의 borderRadius로 잘리지 않으므로 부모에서 둥글게 클리핑
  clip: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.point,
  },
  button: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  // iOS에는 ripple이 없어 누르는 동안 같은 색을 덮는다.
  pressed: { backgroundColor: PRESS_COLOR },
  play: { backgroundColor: colors.play },
  failed: { backgroundColor: colors.surface },
  track: { backgroundColor: '#174B2B' },
  paused: { backgroundColor: colors.surface },
  disabled: { opacity: 0.6 },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: colors.point,
  },
  pausedFill: { backgroundColor: '#55585F' },
  text: {
    color: colors.black,
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  lightText: { color: colors.white },
  // 아래 화면이 밀리지 않도록 버튼과 반응 버튼 사이 여백에 띄운다.
  caption: {
    position: 'absolute',
    top: 61,
    left: 0,
    right: 0,
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  errorCaption: { color: colors.errorText },
});
