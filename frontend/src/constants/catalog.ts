import type {
  Difficulty,
  Genre,
  MapCategoryFilter,
  Playtime,
  Quality,
  SearchOrigin,
} from '../types/content';

export type CatalogOption<T extends string> = { value: T; label: string };
export type CategoryOption<T extends string> = CatalogOption<T> & {
  imageName: string;
};

export const qualityOptions: CategoryOption<Quality>[] = [
  { value: 'BASIC', label: 'basic', imageName: 'icon_basic' },
  { value: 'STANDARD', label: 'standard', imageName: 'icon_standard' },
  { value: 'GOOD', label: 'good', imageName: 'icon_good' },
  { value: 'EXCELLENT', label: 'excellent', imageName: 'icon_excellent' },
  {
    value: 'MASTERPIECE',
    label: 'masterpiece',
    imageName: 'icon_masterpiece',
  },
];

export const difficultyOptions: CategoryOption<Difficulty>[] = [
  { value: 'EASY', label: '쉬움', imageName: 'icon_easy' },
  { value: 'NORMAL', label: '보통', imageName: 'icon_normal' },
  { value: 'HARD', label: '어려움', imageName: 'icon_hard' },
];

export const playtimeOptions: CategoryOption<Playtime>[] = [
  { value: 'TIME_5M', label: '5분 이하', imageName: 'icon_5m' },
  { value: 'TIME_10M', label: '10분', imageName: 'icon_10m' },
  { value: 'TIME_15M', label: '15분', imageName: 'icon_15m' },
  { value: 'TIME_20M', label: '20분', imageName: 'icon_20m' },
  { value: 'TIME_30M', label: '30분', imageName: 'icon_30m' },
  { value: 'TIME_40M', label: '40분', imageName: 'icon_40m' },
  { value: 'TIME_1H', label: '1시간', imageName: 'icon_1h' },
  { value: 'TIME_1H30M', label: '1시간 30분', imageName: 'icon_1h30m' },
  { value: 'TIME_2H', label: '2시간', imageName: 'icon_2h' },
  { value: 'TIME_3H', label: '3시간 이상', imageName: 'icon_3h' },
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

export function categoryImageName(
  category: MapCategoryFilter,
): string | undefined {
  switch (category.type) {
    case 'quality':
      return findOption(qualityOptions, category.value)?.imageName;
    case 'difficulty':
      return findOption(difficultyOptions, category.value)?.imageName;
    case 'playtime':
      return findOption(playtimeOptions, category.value)?.imageName;
  }
}
