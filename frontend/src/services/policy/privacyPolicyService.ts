import { Linking } from 'react-native';
import { API_BASE_URL } from '../../config/api';

export const PRIVACY_POLICY_URL = `${API_BASE_URL}/api/privacy`;

export function openPrivacyPolicy(): Promise<void> {
  return Linking.openURL(PRIVACY_POLICY_URL);
}
