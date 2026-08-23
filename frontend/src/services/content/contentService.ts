// import {Platform} from 'react-native';
import {downloadFile} from '../download/downloadService';

// const API_BASE_URL =
//   Platform.OS === 'android' ? 'http://localhost:8080' : 'http://localhost:8080';
const API_BASE_URL = 'https://api.talflix.com';

type MapDownloadResponse = {
    fileName: string;
    downloadUrl: string;
    expiresAt: string;
};

type MapDetailResponse = {
    imageUrls: string[];
};

export async function getEscapeMapImageUrls(code: string): Promise<string[]> {
    const response = await fetch(
        `${API_BASE_URL}/api/escape-map/${encodeURIComponent(code)}`,
    );

    if (!response.ok) {
        throw new Error(`맵 상세 API 오류: ${response.status}`);
    }

    const data: MapDetailResponse = await response.json();

    if (!Array.isArray(data.imageUrls) || data.imageUrls.length === 0) {
        throw new Error('맵 이미지 URL이 없습니다.');
    }

    return data.imageUrls;
}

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
