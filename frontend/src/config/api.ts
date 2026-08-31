import { Platform } from 'react-native';

const LOCAL_API_URL = Platform.select({
  android: 'http://127.0.0.1:8080',
  ios: 'http://127.0.0.1:8080',
  default: 'http://127.0.0.1:8080',
});

export const API_BASE_URL = __DEV__
  ? LOCAL_API_URL
  : 'https://api.talflix.com';
