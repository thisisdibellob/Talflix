export type Content = {
  quality: number;
  difficulty: number;
  playTime: number;
  title: string;
  releaseDate: string;
  players: number;
  origin: number;
  creator: string;
  genres: string;
  sourceUrl: string;
  downloadUrl: string;
};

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

export type MapCategoryFilter =
  | { type: 'quality'; value: Quality; imageName: string }
  | { type: 'difficulty'; value: Difficulty; imageName: string }
  | { type: 'playtime'; value: Playtime; imageName: string };

export type RootStackParamList = {
  Splash: undefined;
  Main: undefined;
  Detail: { uuid: string };
  MyList: {
    kind?: 'favorite' | 'like';
    creator?: string;
    category?: MapCategoryFilter;
  };
  CreatorSearchResults: { query: string };
  Downloads: undefined;
  Settings: undefined;
  Auth: undefined;
  PasswordResetRequest: undefined;
  PasswordReset: { token?: string };
  EmailVerification: { token?: string };
};
