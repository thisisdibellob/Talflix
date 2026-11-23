import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  type GestureResponderEvent,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/theme';
import type {
  SearchCategoryFilters,
  SearchDifficulty,
  SearchGenre,
  SearchOrigin,
  SearchPlaytime,
  SearchQuality,
} from '../../services/search/searchService';

export type FilterOption<T extends string> = { label: string; value: T };

export const qualityOptions: FilterOption<SearchQuality>[] = [
  { label: 'basic', value: 'BASIC' },
  { label: 'standard', value: 'STANDARD' },
  { label: 'good', value: 'GOOD' },
  { label: 'excellent', value: 'EXCELLENT' },
  { label: 'masterpiece', value: 'MASTERPIECE' },
];
export const difficultyOptions: FilterOption<SearchDifficulty>[] = [
  { label: '쉬움', value: 'EASY' },
  { label: '보통', value: 'NORMAL' },
  { label: '어려움', value: 'HARD' },
];
export const playtimeOptions: FilterOption<SearchPlaytime>[] = [
  { label: '5분 이하', value: 'TIME_5M' },
  { label: '10분', value: 'TIME_10M' },
  { label: '15분', value: 'TIME_15M' },
  { label: '20분', value: 'TIME_20M' },
  { label: '30분', value: 'TIME_30M' },
  { label: '40분', value: 'TIME_40M' },
  { label: '1시간', value: 'TIME_1H' },
  { label: '1시간 30분', value: 'TIME_1H30M' },
  { label: '2시간', value: 'TIME_2H' },
  { label: '3시간 이상', value: 'TIME_3H' },
];
export const originOptions: FilterOption<SearchOrigin>[] = [
  { label: '한국', value: 'DOMESTIC' },
  { label: '해외', value: 'FOREIGN' },
];
export const genreOptions: FilterOption<SearchGenre>[] = [
  { label: '점프', value: 'JUMP' },
  { label: '미로', value: 'MAZE' },
  { label: '플래포머', value: 'PLATFORMER' },
  { label: '스토리', value: 'STORY' },
  { label: '퍼즐', value: 'PUZZLE' },
  { label: '액션', value: 'ACTION' },
  { label: '어드벤쳐', value: 'ADVENTURE' },
  { label: '드로퍼', value: 'DROPPER' },
  { label: '생존', value: 'SURVIVAL' },
  { label: '공포', value: 'HORROR' },
  { label: '멀티', value: 'MULTI' },
  { label: '오픈월드', value: 'OPENWORLD' },
];

export function optionLabel<T extends string>(
  options: FilterOption<T>[],
  value: T,
) {
  return options.find(option => option.value === value)?.label ?? value;
}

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

  const toggleDraftGenre = (genre: SearchGenre) =>
    setDraft(previous => ({
      ...previous,
      genres: previous.genres.includes(genre)
        ? previous.genres.filter(value => value !== genre)
        : [...previous.genres, genre],
    }));

  const resetDraft = () => setDraft({ genres: [] });

  useEffect(() => {
    if (visible) {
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
  }, [progress, visible]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  });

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
      >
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

function SectionLabel({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.sectionLabelRow}>
      <Text style={styles.sectionLabel}>{label}</Text>
      {value ? <Text style={styles.sectionValue}>{value}</Text> : null}
    </View>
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
  options: FilterOption<T>[];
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

const THUMB_SIZE = 22;

/**
 * Discrete slider over the playtime buckets. Tap or drag to pick a stop.
 * While dragging only the local preview moves; the filter is committed once
 * on release so a drag doesn't fire a search request for every stop passed.
 * The selection is cleared with the ✕ next to the value, never by the track,
 * so pressing the thumb to start a drag can't accidentally clear it.
 */
function StepSlider<T extends string>({
  label,
  options,
  value,
  onChange,
  onDraggingChange,
}: {
  label: string;
  onDraggingChange?: (dragging: boolean) => void;
  options: FilterOption<T>[];
  value?: T;
  onChange: (value?: T) => void;
}) {
  const [trackWidth, setTrackWidth] = useState(0);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const dragIndexRef = useRef<number | null>(null);
  // Page X of the track's left edge, captured when the touch starts.
  const trackPageX = useRef(0);
  const lastIndex = options.length - 1;
  const committedIndex = value
    ? options.findIndex(option => option.value === value)
    : -1;
  const selectedIndex = dragIndex ?? committedIndex;

  const indexAt = (pageX: number) => {
    if (trackWidth <= 0) {
      return 0;
    }
    const ratio = (pageX - trackPageX.current - THUMB_SIZE / 2) / trackWidth;
    return Math.min(lastIndex, Math.max(0, Math.round(ratio * lastIndex)));
  };

  const startDrag = (event: GestureResponderEvent) => {
    // Children are pointerEvents="none", so on touch start locationX is
    // relative to the hit area. Later moves may leave it, so track pageX.
    const { pageX, locationX } = event.nativeEvent;
    trackPageX.current = pageX - locationX;
    onDraggingChange?.(true);
    updateDrag(event);
  };

  const updateDrag = (event: GestureResponderEvent) => {
    const index = indexAt(event.nativeEvent.pageX);
    if (index !== dragIndexRef.current) {
      dragIndexRef.current = index;
      setDragIndex(index);
    }
  };

  // Commit on release and also on terminate: if something else takes the
  // gesture, the last position the finger reached is still what was meant.
  const finishDrag = () => {
    const index = dragIndexRef.current;
    dragIndexRef.current = null;
    setDragIndex(null);
    onDraggingChange?.(false);
    if (index !== null && index !== committedIndex) {
      onChange(options[index].value);
    }
  };

  const fillRatio = selectedIndex >= 0 ? selectedIndex / lastIndex : 0;

  return (
    <View>
      <View style={styles.sectionLabelRow}>
        <Text style={styles.sectionLabel}>{label}</Text>
        <View style={styles.sliderValueRow}>
          <Text style={styles.sectionValue}>
            {selectedIndex >= 0 ? options[selectedIndex].label : '전체'}
          </Text>
          {committedIndex >= 0 && dragIndex === null && (
            <Pressable
              onPress={() => onChange(undefined)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={`${label} 선택 해제`}
            >
              <MaterialIcons name="close" size={16} color={colors.muted} />
            </Pressable>
          )}
        </View>
      </View>
      <View
        style={styles.sliderHitArea}
        onLayout={({ nativeEvent }) =>
          setTrackWidth(nativeEvent.layout.width - THUMB_SIZE)
        }
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={startDrag}
        onResponderMove={updateDrag}
        onResponderRelease={finishDrag}
        onResponderTerminate={finishDrag}
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{
          text: selectedIndex >= 0 ? options[selectedIndex].label : '전체',
        }}
      >
        <View style={styles.sliderTrack} pointerEvents="none">
          {selectedIndex >= 0 && (
            <View
              style={[styles.sliderFill, { width: trackWidth * fillRatio }]}
            />
          )}
          {options.map((option, index) => (
            <View
              key={option.value}
              style={[
                styles.sliderStop,
                { left: (trackWidth * index) / lastIndex - 2 },
                selectedIndex >= index && styles.sliderStopActive,
              ]}
            />
          ))}
          {selectedIndex >= 0 && (
            <View
              style={[
                styles.sliderThumb,
                { left: trackWidth * fillRatio - THUMB_SIZE / 2 },
              ]}
            />
          )}
        </View>
      </View>
      <View style={styles.sliderEnds}>
        <Text style={styles.sliderEndText}>{options[0].label}</Text>
        <Text style={styles.sliderEndText}>{options[lastIndex].label}</Text>
      </View>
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
    paddingTop: 10,
    paddingHorizontal: 20,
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
    marginBottom: 4,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  reset: { color: colors.secondaryText, fontSize: 14 },
  body: { flexGrow: 0 },
  bodyContent: { paddingBottom: 8 },
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 12,
  },
  sectionLabel: { color: colors.text, fontSize: 15, fontWeight: '700' },
  sectionValue: { color: colors.point, fontSize: 14, fontWeight: '700' },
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
  sliderValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sliderHitArea: {
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: THUMB_SIZE / 2,
  },
  sliderTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3B3D45',
    justifyContent: 'center',
  },
  sliderFill: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.point,
  },
  sliderStop: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#5A5C64',
  },
  sliderStopActive: { backgroundColor: colors.point },
  sliderThumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: colors.text,
    elevation: 3,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },
  sliderEnds: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sliderEndText: { color: colors.muted, fontSize: 12 },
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
