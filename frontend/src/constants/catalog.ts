import type {
  Difficulty,
  Genre,
  Playtime,
  Quality,
  SearchOrigin,
} from '../types/content';

export type CatalogOption<T extends string> = { value: T; label: string };

export const qualityOptions: CatalogOption<Quality>[] = [
  { value: 'BASIC', label: 'basic' },
  { value: 'STANDARD', label: 'standard' },
  { value: 'GOOD', label: 'good' },
  { value: 'EXCELLENT', label: 'excellent' },
  {
    value: 'MASTERPIECE',
    label: 'masterpiece',
  },
];

export const difficultyOptions: CatalogOption<Difficulty>[] = [
  { value: 'EASY', label: '쉬움' },
  { value: 'NORMAL', label: '보통' },
  { value: 'HARD', label: '어려움' },
];

export const playtimeOptions: CatalogOption<Playtime>[] = [
  { value: 'TIME_5M', label: '5분 이하' },
  { value: 'TIME_10M', label: '10분' },
  { value: 'TIME_15M', label: '15분' },
  { value: 'TIME_20M', label: '20분' },
  { value: 'TIME_30M', label: '30분' },
  { value: 'TIME_40M', label: '40분' },
  { value: 'TIME_1H', label: '1시간' },
  { value: 'TIME_1H30M', label: '1시간 30분' },
  { value: 'TIME_2H', label: '2시간' },
  { value: 'TIME_3H', label: '3시간 이상' },
];

export const originOptions: CatalogOption<SearchOrigin>[] = [
  { value: 'DOMESTIC', label: '한국' },
  { value: 'FOREIGN', label: '해외' },
];

export const genreOptions: CatalogOption<Genre>[] = [
  { value: 'JUMP', label: '점프' },
  { value: 'MAZE', label: '미로' },
  { value: 'PLATFORMER', label: '플래포머' },
  { value: 'STORY', label: '스토리' },
  { value: 'PUZZLE', label: '퍼즐' },
  { value: 'ACTION', label: '액션' },
  { value: 'ADVENTURE', label: '어드벤쳐' },
  { value: 'DROPPER', label: '드로퍼' },
  { value: 'SURVIVAL', label: '생존' },
  { value: 'HORROR', label: '공포' },
  { value: 'MULTI', label: '멀티' },
  { value: 'OPENWORLD', label: '오픈월드' },
];

export function findOption<T extends string, O extends CatalogOption<T>>(
  options: O[],
  value: T,
): O | undefined {
  return options.find(option => option.value === value);
}

/** 옵션의 화면 표시 문구. 목록에 없는 값이면 값 자체를 돌려준다. */
export function optionLabel<T extends string>(
  options: CatalogOption<T>[],
  value: T,
) {
  return findOption(options, value)?.label ?? value;
}
