import { useWindowDimensions } from 'react-native';

const HORIZONTAL_PADDING = 40;
const CARD_GAP = 10;

/** 카드 그리드의 열 수와 카드 너비. 태블릿 폭에서는 4열로 넓힌다. */
export function useGridLayout() {
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 4 : 2;
  const cardWidth =
    (width - HORIZONTAL_PADDING - (columns - 1) * CARD_GAP) / columns;
  return { columns, cardWidth };
}
