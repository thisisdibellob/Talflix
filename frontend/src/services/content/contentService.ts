import { apiRequest } from '../api/apiClient';
import { downloadFile } from '../download/downloadService';

type MapDownloadResponse = {
    fileName: string;
    downloadUrl: string;
    expiresAt: string;
};

type MapDetailResponse = {
    imageUrls: string[];
};

export async function getEscapeMapImageUrls(code: string): Promise<string[]> {
    const data = await apiRequest<MapDetailResponse>(
        `/api/escape-map/${encodeURIComponent(code)}`,
        {},
        { authenticated: true },
    );

    if (!Array.isArray(data.imageUrls) || data.imageUrls.length === 0) {
        throw new Error('맵 이미지 URL이 없습니다.');
    }

    return data.imageUrls;
}

export async function downloadEscapeMap(code: string): Promise<void> {
    const data = await apiRequest<MapDownloadResponse>(
        `/api/escape-map/${encodeURIComponent(code)}/download`,
        {},
        { authenticated: true },
    );

    await downloadFile(data.downloadUrl, data.fileName);
}
