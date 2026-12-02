import React, { useRef, useState } from 'react';
import {
  type GestureResponderEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { colors } from '../../../constants/theme';
import type { CatalogOption } from '../../../constants/catalog';
import { SectionLabel } from './SectionLabel';

const THUMB_SIZE = 22;

/**
 * Discrete slider over the playtime buckets. Tap or drag to pick a stop.
 * While dragging only the local preview moves; the filter is committed once
 * on release so a drag doesn't fire a search request for every stop passed.
 * The selection is cleared with the ✕ next to the value, never by the track,
 * so pressing the thumb to start a drag can't accidentally clear it.
 */
export function StepSlider<T extends string>({
  label,
  options,
  value,
  onChange,
  onDraggingChange,
}: {
  label: string;
  onDraggingChange?: (dragging: boolean) => void;
  options: CatalogOption<T>[];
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
      <SectionLabel label={label}>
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
      </SectionLabel>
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

const styles = StyleSheet.create({
  sectionValue: { color: colors.point, fontSize: 14, fontWeight: '700' },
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
});
