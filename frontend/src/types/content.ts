export type Content = {
  code: string;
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

export type RootStackParamList = {
  Splash: undefined;
  Main: undefined;
  Detail: { uuid?: string; code?: string; id?: string };
  MyList: { kind?: 'favorite' | 'like'; creator?: string };
  Settings: undefined;
  Auth: undefined;
  PasswordResetRequest: undefined;
  PasswordReset: { token?: string };
  EmailVerification: { token?: string };
};
