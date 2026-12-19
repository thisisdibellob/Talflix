export type Quality =
  | 'BASIC'
  | 'STANDARD'
  | 'GOOD'
  | 'EXCELLENT'
  | 'MASTERPIECE';

export type Difficulty = 'EASY' | 'NORMAL' | 'HARD';

export type Playtime =
  | 'TIME_5M'
  | 'TIME_10M'
  | 'TIME_15M'
  | 'TIME_20M'
  | 'TIME_30M'
  | 'TIME_40M'
  | 'TIME_1H'
  | 'TIME_1H30M'
  | 'TIME_2H'
  | 'TIME_3H';

export type Genre =
  | 'JUMP'
  | 'MAZE'
  | 'PLATFORMER'
  | 'STORY'
  | 'PUZZLE'
  | 'ACTION'
  | 'ADVENTURE'
  | 'DROPPER'
  | 'SURVIVAL'
  | 'HORROR'
  | 'MULTI'
  | 'OPENWORLD';

export type Language = 'KOREA' | 'ENGLISH' | 'SPAIN';

export type SearchOrigin = 'DOMESTIC' | 'FOREIGN';

export type SimpleMapInfo = {
  uuid: string;
  title: string;
  thumbnailUrl: string;
};

export type SimpleCreatorInfo = {
  creator: string;
  thumbnailUrl: string;
};

export type MapCategoryFilter =
  | { type: 'quality'; value: Quality }
  | { type: 'difficulty'; value: Difficulty }
  | { type: 'playtime'; value: Playtime };

export type EscapeMapDetail = {
  uuid: string;
  quality: Quality;
  difficulty: Difficulty;
  playtime: Playtime;
  title: string;
  releaseDate: string | null;
  players: number;
  creator: string;
  language: Language;
  genres: Genre[];
  sourceUrl: string | null;
  isLike: boolean;
  isFavorite: boolean;
  likeCount: number;
  favoriteCount: number;
  downloadCount: number;
  recommendMaps: SimpleMapInfo[];
  imageUrls: string[];
  downloadable: boolean;
};
