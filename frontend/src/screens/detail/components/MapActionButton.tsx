import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LegacyIcon } from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';
import { useLocalMapFile } from '../../../hooks/useLocalMapFile';
import { ApiError } from '../../../services/api/apiClient';
import {
  activeMapDownload,
  downloadEscapeMap,
} from '../../../services/content/contentService';
import { needsCellularConfirm } from '../../../services/download/downloadPreferences';
import { openLocalMapFile } from '../../../services/download/localMapService';
import { errorMessage } from '../../../utils/errorMessage';

const PRESS_COLOR = 'rgba(0, 0, 0, 0.18)';

/** 기기에 맵 파일이 있으면 플레이하기, 없으면 다운로드 버튼. */
export function MapActionButton({ uuid }: { uuid: string }) {
  const { file, checked, check } = useLocalMapFile(uuid);
  const [isDownloading, setIsDownloading] = useState(
    () => activeMapDownload(uuid) !== undefined,
  );
  const [isOpening, setIsOpening] = useState(false);

  // 다운로드 중에 화면을 나갔다 돌아오면 진행 중인 다운로드를 이어서 기다린다.
  useEffect(() => {
    const active = activeMapDownload(uuid);
    if (!active) return undefined;
    let mounted = true;
    const finish = async () => {
      await active.catch(() => undefined);
      if (!mounted) return;
      await check();
      setIsDownloading(false);
    };
    finish();
    return () => {
      mounted = false;
    };
  }, [check, uuid]);

  const download = async () => {
    const confirmCellular = await needsCellularConfirm().catch(() => false);
    if (confirmCellular) {
      Alert.alert(
        'Wi-Fi에 연결되어 있지 않습니다',
        '모바일 데이터로 받을까요?',
        [
          { text: '취소', style: 'cancel' },
          { text: '받기', onPress: () => startDownload() },
        ],
      );
      return;
    }

    await startDownload();
  };

  const startDownload = async () => {
    setIsDownloading(true);
    try {
      const result = await downloadEscapeMap(uuid);
      if (result?.savedTo === 'ios-files') {
        Alert.alert(
          '다운로드 완료',
          '파일 앱의 "나의 iPhone → Talflix"에서 맵 파일을 확인할 수 있습니다.',
        );
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        Alert.alert(
          '오늘 다운로드 횟수 소진',
          '오늘 다운로드 가능 횟수를 모두 사용했습니다.',
        );
        return;
      }

      Alert.alert(
        '다운로드 실패',
        error instanceof ApiError
          ? error.message
          : '맵 파일을 다운로드할 수 없습니다.',
      );
    } finally {
      // 파일을 먼저 확인해 다운로드 버튼이 잠깐 다시 보이지 않게 한다.
      await check();
      setIsDownloading(false);
    }
  };

  const play = async () => {
    if (!file) return;
    setIsOpening(true);
    try {
      await openLocalMapFile(file);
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

  const busy = isDownloading || isOpening;
  const playable = file !== null && !isDownloading;
  const downloadLabel = isDownloading ? '다운로드 중...' : '다운로드';

  return (
    <View
      style={[styles.clip, playable && styles.play, busy && styles.disabled]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityHint={
          playable && Platform.OS === 'ios'
            ? '공유 메뉴에서 Minecraft를 선택하세요.'
            : undefined
        }
        android_ripple={{ color: PRESS_COLOR, borderless: false }}
        style={({ pressed }) => [
          styles.button,
          pressed && Platform.OS === 'ios' && styles.pressed,
        ]}
        onPress={playable ? play : download}
        disabled={busy || !checked}
      >
        <LegacyIcon
          name={playable ? 'play' : 'download'}
          size={22}
          color={colors.black}
        />
        <Text style={styles.text}>
          {playable ? '플레이하기' : downloadLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // Android ripple은 자기 뷰의 borderRadius로 잘리지 않으므로 부모에서 둥글게 클리핑
  clip: {
    marginHorizontal: 20,
    marginTop: 28,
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
  disabled: { opacity: 0.6 },
  text: { color: colors.black, fontSize: 16, fontWeight: '700' },
});
