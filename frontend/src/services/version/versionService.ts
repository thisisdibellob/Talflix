import { apiRequest } from '../api/apiClient';

export type AppVersionResponse = {
  latestVersion: string;
  latestBuild: number;
  minimumBuild: number;
  storeUrl: string;
  webStoreUrl: string;
  message: string;
};

export type AppPlatform = 'android' | 'ios';

export function getAppVersion(
  platform: AppPlatform,
): Promise<AppVersionResponse> {
  return apiRequest<AppVersionResponse>(
    `/api/app-version?platform=${platform}`,
  );
}
