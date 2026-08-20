import {Platform} from 'react-native';
import {downloadFile} from '../download/downloadService';

const API_BASE_URL =
  Platform.OS === 'android' ? 'http://localhost:8080' : 'http://localhost:8080';

type MapDownloadResponse = {
    fileName: string;
    downloadUrl: string;
    expiresAt: string;
};

export async function downloadEscapeMap(code: string): Promise<void> {
    const response = await fetch(
        `${API_BASE_URL}/api/escape-map/${encodeURIComponent(code)}/download`,
    );

    if (!response.ok) {
        throw new Error(`다운로드 API 오류: ${response.status}`);
    }

    const data: MapDownloadResponse = await response.json();

    await downloadFile(data.downloadUrl, data.fileName);
}
