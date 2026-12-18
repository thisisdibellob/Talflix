import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../constants/theme';
import {
  difficultyOptions,
  genreOptions,
  originOptions,
  playtimeOptions,
  qualityOptions,
  type CatalogOption,
} from '../../../constants/catalog';
import type { SearchCategoryFilters } from '../../../services/search/searchService';
import type { Genre } from '../../../types/content';
import { SectionLabel } from './SectionLabel';
import { StepSlider } from './StepSlider';

export type SingleFilterKey = Exclude<keyof SearchCategoryFilters, 'genres'>;

type Props = {
  visible: boolean;
  /** Currently applied filters; the sheet edits a draft copy of them. */
  filters: SearchCategoryFilters;
  /** Dismissed without applying (backdrop, Android back). */
  onClose: () => void;
  /** "결과 보기" pressed: the only point where the draft is applied. */
  onApply: (filters: SearchCategoryFilters) => void;
};

const OPEN_DURATION = 260;
const CLOSE_DURATION = 200;
// 시트 높이 대비 이 비율 이상 끌어내리면 닫힘
const DISMISS_RATIO = 0.25;
// 이 속도(px/ms) 이상으로 아래로 튕기면 거리와 상관없이 닫힘
const DISMISS_VELOCITY = 1;

export function SearchFilterSheet({
  visible,
  filters,
  onClose,
  onApply,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // Keep the Modal mounted until the close animation finishes.
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  // Lock the sheet's vertical scroll while the playtime slider is dragged,
  // otherwise a diagonal drag gets taken over by the ScrollView.
  const [sliderDragging, setSliderDragging] = useState(false);

  // 그래버/헤더를 끌어내린 거리. 열림 애니메이션(progress)과 따로 더해진다.
  const dragY = useRef(new Animated.Value(0)).current;
  const sheetHeightRef = useRef(0);
  // PanResponder는 한 번만 만들기 때문에 최신 onClose를 ref로 참조
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const panResponder = useRef(
    PanResponder.create({
      // 터치 시작부터 드래그 영역이 받는다. '초기화' 버튼은 더 안쪽 요소라
      // 먼저 응답자가 되므로 탭은 그대로 버튼에 간다.
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => dragY.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        const shouldDismiss =
          g.dy > sheetHeightRef.current * DISMISS_RATIO ||
          g.vy > DISMISS_VELOCITY;
        if (shouldDismiss) {
          // 끌어내린 위치에서 그대로 닫힘 애니메이션이 이어진다
          onCloseRef.current();
        } else {
          Animated.spring(dragY, {
            toValue: 0,
            bounciness: 4,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragY, {
          toValue: 0,
          bounciness: 4,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  // Selections inside the sheet only touch this draft, so no search request
  // is made until "결과 보기" applies it. Re-seed it each time the sheet opens
  // so a dismissed (unapplied) edit doesn't linger.
  const [draft, setDraft] = useState(filters);
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setDraft(filters);
    }
  }

  const setDraftValue = <K extends SingleFilterKey>(
    key: K,
    value: SearchCategoryFilters[K],
  ) => setDraft(previous => ({ ...previous, [key]: value }));

  const toggleDraftGenre = (genre: Genre) =>
    setDraft(previous => ({
      ...previous,
      genres: previous.genres.includes(genre)
        ? previous.genres.filter(value => value !== genre)
        : [...previous.genres, genre],
    }));

  const resetDraft = () => setDraft({ genres: [] });

  useEffect(() => {
    if (visible) {
      // 이전에 드래그로 닫혔다면 남은 오프셋을 지우고 연다
      dragY.setValue(0);
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: CLOSE_DURATION,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setMounted(false);
        }
      });
    }
  }, [dragY, progress, visible]);

  const translateY = Animated.add(
    progress.interpolate({
      inputRange: [0, 1],
      outputRange: [height, 0],
    }),
    // 위로는 끌어올리지 못하게 음수는 0으로 고정
    dragY.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
      extrapolateLeft: 'clamp',
    }),
  );

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="필터 닫기"
        />
      </Animated.View>
      <Animated.View
        style={[
          styles.sheet,
          {
            maxHeight: height * 0.85,
            paddingBottom: insets.bottom + 16,
            transform: [{ translateY }],
          },
        ]}
        onLayout={event => {
          sheetHeightRef.current = event.nativeEvent.layout.height;
        }}
      >
        {/* 그래버와 헤더 영역만 드래그로 닫기를 받는다 */}
        <View style={styles.dragArea} {...panResponder.panHandlers}>
          <View style={styles.grabber} />
          <View style={styles.header}>
            <Text style={styles.title}>필터</Text>
            <Pressable
              onPress={resetDraft}
              hitSlop={10}
              accessibilityRole="button"
            >
              <Text style={styles.reset}>초기화</Text>
            </Pressable>
          </View>
        </View>
        <ScrollView
          style={styles.body}
          scrollEnabled={!sliderDragging}
          contentContainerStyle={styles.bodyContent}
          showsVerticalScrollIndicator={false}
        >
          <SectionLabel label="장르" />
          <View style={styles.wrap}>
            {genreOptions.map(option => (
              <Chip
                key={option.value}
                label={option.label}
                selected={draft.genres.includes(option.value)}
                onPress={() => toggleDraftGenre(option.value)}
              />
            ))}
          </View>

          <SectionLabel label="난이도" />
          <Segmented
            options={difficultyOptions}
            value={draft.difficulty}
            onChange={value => setDraftValue('difficulty', value)}
          />

          <StepSlider
            label="플레이타임"
            onDraggingChange={setSliderDragging}
            options={playtimeOptions}
            value={draft.playtime}
            onChange={value => setDraftValue('playtime', value)}
          />

          <SectionLabel label="퀄리티" />
          <View style={styles.wrap}>
            {qualityOptions.map(option => (
              <Chip
                key={option.value}
                label={option.label}
                selected={draft.quality === option.value}
                onPress={() =>
                  setDraftValue(
                    'quality',
                    draft.quality === option.value ? undefined : option.value,
                  )
                }
              />
            ))}
          </View>

          <SectionLabel label="원산지" />
          <Segmented
            options={originOptions}
            value={draft.origin}
            onChange={value => setDraftValue('origin', value)}
          />
        </ScrollView>
        <Pressable
          style={styles.confirm}
          onPress={() => onApply(draft)}
          accessibilityRole="button"
        >
          <Text style={styles.confirmText}>결과 보기</Text>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Single-select segmented control; tapping the selected item clears it. */
function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: CatalogOption<T>[];
  value?: T;
  onChange: (value?: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map(option => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(selected ? undefined : option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.segment, selected && styles.segmentSelected]}
          >
            <Text
              style={[
                styles.segmentText,
                selected && styles.segmentTextSelected,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const SHEET_COLOR = '#23252B';

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: SHEET_COLOR,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
  },
  // 시트 위쪽 여백까지 드래그 영역에 포함되도록 패딩을 이쪽으로 옮김
  dragArea: {
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4A4C54',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  reset: { color: colors.secondaryText, fontSize: 14 },
  body: { flexGrow: 0 },
  bodyContent: { paddingBottom: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: colors.point },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  chipTextSelected: { color: '#0B2A16', fontWeight: '800' },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
  },
  segment: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentSelected: { backgroundColor: colors.point },
  segmentText: { color: colors.secondaryText, fontSize: 14, fontWeight: '600' },
  segmentTextSelected: { color: '#0B2A16', fontWeight: '800' },
  confirm: {
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.point,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  confirmText: { color: '#0B2A16', fontSize: 16, fontWeight: '800' },
});
