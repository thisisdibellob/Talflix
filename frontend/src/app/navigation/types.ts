import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import {
  useNavigation,
  type CompositeNavigationProp,
  type NavigatorScreenParams,
} from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
import type { Genre, MapCategoryFilter } from '../../types/content';

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  NewWork: undefined;
  User: undefined;
};

/** 맵 목록 화면이 보여 줄 대상. */
export type MapListParams =
  | { kind: 'favorite' | 'like' }
  | { kind: 'creator'; creator: string }
  | { kind: 'category'; category: MapCategoryFilter }
  | { kind: 'genre'; genre: Genre };

export type RootStackParamList = {
  Splash: undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  Detail: { uuid: string };
  MapList: MapListParams;
  CreatorSearchResults: { query: string };
  Downloads: undefined;
  Settings: undefined;
  ProfileEdit: undefined;
  Inquiry: undefined;
  LinkedAccounts: undefined;
  Storage: undefined;
  OpenSourceLicenses: undefined;
  OpenSourceLicenseDetail: { index: number };
  Auth: undefined;
  PasswordResetRequest: undefined;
  PasswordReset: { token?: string };
  EmailVerification: { token?: string };
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

export type MainTabNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

/** 탭 화면에서 탭 이동과 스택 화면 이동을 모두 타입 안전하게 쓴다. */
export function useMainTabNavigation() {
  return useNavigation<MainTabNavigation>();
}
