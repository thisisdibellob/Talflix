import { useWindowDimensions } from 'react-native';

const WIDE_SCREEN_MIN_WIDTH = 700;

type Options = {
  /** 폰 폭에서의 열 수. */
  columns?: number;
  /** 태블릿 폭(700 이상)에서의 열 수. */
  wideColumns?: number;
  /** 그리드 좌우 여백의 합. */
  horizontalPadding?: number;
  /** 카드 사이 간격. */
  gap?: number;
};

/** 카드 그리드의 열 수와 카드 너비. 태블릿 폭에서는 열을 늘린다. */
export function useGridLayout({
  columns: compactColumns = 2,
  wideColumns = 4,
  horizontalPadding = 40,
  gap = 10,
}: Options = {}) {
  const { width } = useWindowDimensions();
  const columns = width >= WIDE_SCREEN_MIN_WIDTH ? wideColumns : compactColumns;
  const cardWidth = (width - horizontalPadding - (columns - 1) * gap) / columns;
  return { columns, cardWidth };
}
