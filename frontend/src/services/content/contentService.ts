import {Linking, Platform} from 'react-native';

const API_BASE_URL =
    Platform.OS === 'android'
        ? 'http://10.0.2.2:8080'
        : 'http://localhost:8080';

type MapDownloadResponse = {
    fileName: string;
    downloadUrl: string;
    expiresAt: string;
};

export async function downloadEscapeMap(code: string): Promise<void> {
    const response = await fetch(
        `${API_BASE_URL}/api/escape-maps/${encodeURIComponent(code)}/download`,
    );

    if (!response.ok) {
        throw new Error(`다운로드 API 오류: ${response.status}`);
    }

    const data: MapDownloadResponse = await response.json();

    const supported = await Linking.canOpenURL(data.downloadUrl);

    if (!supported) {
        throw new Error('다운로드 URL을 열 수 없습니다.');
    }

    await Linking.openURL(data.downloadUrl);  // Android DownloadManager 같은 네이티브 다운로드 기능을 연결하는 것이 좋다
}