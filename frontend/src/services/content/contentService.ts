import { apiRequest } from '../api/apiClient';
import { downloadFile } from '../download/downloadService';
import type {
    Content,
    Difficulty,
    MapCategoryFilter,
    Playtime,
    Quality,
} from '../../types/content';

type MapDownloadResponse = {
    fileName: string;
    downloadUrl: string;
    expiresAt: string;
    dailyLimit: number;
    remainingDownloads: number;
    resetAt: string;
};

type Language = 'KOREA' | 'ENGLISH' | 'SPAIN';
type Genre =
    | 'JUMP'
    | 'MAZE'
    | 'PLATFORMER'
    | 'STORY'
    | 'PUZZLE'
    | 'ACTION'
    | 'ADVENTURE'
    | 'DROPPER'
    | 'SURVIVAL'
    | 'HORROR'
    | 'MULTI'
    | 'OPENWORLD';

export type SimpleMapInfo = {
    uuid: string;
    title: string;
    thumbnailUrl: string;
};

export type DownloadedMapInfo = {
    code: string;
    title: string;
    // Null when the server could not create the thumbnail.
    thumbnailUrl: string | null;
};

export type MemberMapInfo = {
    likeMaps: SimpleMapInfo[];
    zzimMaps: SimpleMapInfo[];
    downloadedMaps: DownloadedMapInfo[];
    // Absent on servers that predate the storage limit display.
    maxStorageCount?: number;
};

export type MapReactionResponse = {
    active: boolean;
    count: number;
};

type MapDetailResponse = {
    uuid: string;
    quality: Quality;
    difficulty: Difficulty;
    playtime: Playtime;
    title: string;
    releaseDate: string | null;
    players: number;
    creator: string;
    language: Language;
    genres: Genre[];
    sourceUrl: string | null;
    isLike: boolean;
    isFavorite: boolean;
    likeCount: number;
    favoriteCount: number;
    downloadCount: number;
    recommendMaps: SimpleMapInfo[];
    imageUrls: string[];
};

export type EscapeMapDetail = {
    content: Content;
    uuid: string;
    imageUrls: string[];
    recommendMaps: SimpleMapInfo[];
    isLike: boolean;
    isFavorite: boolean;
    likeCount: number;
    favoriteCount: number;
    downloadCount: number;
};

const qualities: Quality[] = [
    'BASIC',
    'STANDARD',
    'GOOD',
    'EXCELLENT',
    'MASTERPIECE',
];
const difficulties: Difficulty[] = ['EASY', 'NORMAL', 'HARD'];
const playtimes: Playtime[] = [
    'TIME_5M',
    'TIME_10M',
    'TIME_15M',
    'TIME_20M',
    'TIME_30M',
    'TIME_40M',
    'TIME_1H',
    'TIME_1H30M',
    'TIME_2H',
    'TIME_3H',
];
const genres: Genre[] = [
    'JUMP',
    'MAZE',
    'PLATFORMER',
    'STORY',
    'PUZZLE',
    'ACTION',
    'ADVENTURE',
    'DROPPER',
    'SURVIVAL',
    'HORROR',
    'MULTI',
    'OPENWORLD',
];

function enumIndex<T>(values: T[], value: T): number {
    const index = values.indexOf(value);
    return index < 0 ? 0 : index + 1;
}

function toContent(data: MapDetailResponse): Content {
    const selectedGenres = new Set(data.genres);

    return {
        quality: enumIndex(qualities, data.quality),
        difficulty: enumIndex(difficulties, data.difficulty),
        playTime: enumIndex(playtimes, data.playtime),
        title: data.title,
        releaseDate: data.releaseDate?.replaceAll('-', '') ?? '0',
        players: data.players,
        origin: data.language === 'KOREA' ? 1 : 2,
        creator: data.creator,
        genres: genres
            .map(genre => (selectedGenres.has(genre) ? '2' : '0'))
            .join(''),
        sourceUrl: data.sourceUrl ?? '',
        downloadUrl: '',
    };
}

async function requestEscapeMapDetail(path: string): Promise<EscapeMapDetail> {
    const data = await apiRequest<MapDetailResponse>(
        path,
        {},
        { authenticated: true },
    );

    return {
        content: toContent(data),
        uuid: data.uuid,
        imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
        recommendMaps: data.recommendMaps,
        isLike: data.isLike,
        isFavorite: data.isFavorite,
        likeCount: data.likeCount,
        favoriteCount: data.favoriteCount,
        downloadCount: data.downloadCount,
    };
}

export function getEscapeMapDetail(uuid: string): Promise<EscapeMapDetail> {
    return requestEscapeMapDetail(
        `/api/escape-map/${encodeURIComponent(uuid)}`,
    );
}

export function getCreatorMaps(creator: string): Promise<SimpleMapInfo[]> {
    return apiRequest<SimpleMapInfo[]>(
        `/api/escape-map/creator/${encodeURIComponent(creator)}`,
        {},
        { authenticated: true },
    );
}

export function getCategoryMaps(
    category: MapCategoryFilter,
): Promise<SimpleMapInfo[]> {
    return apiRequest<SimpleMapInfo[]>(
        `/api/escape-map/${category.type}/${encodeURIComponent(category.value)}`,
        {},
        { authenticated: true },
    );
}

export function getMemberMaps(codes: string[]): Promise<MemberMapInfo> {
    return apiRequest<MemberMapInfo>(
        '/api/escape-map/my',
        { method: 'POST', body: JSON.stringify({ codes }) },
        { authenticated: true },
    );
}

export function setLike(
    mapUuid: string,
    active: boolean,
): Promise<MapReactionResponse> {
    return apiRequest<MapReactionResponse>(
        `/api/escape-map/${encodeURIComponent(mapUuid)}/like`,
        { method: active ? 'PUT' : 'DELETE' },
        { authenticated: true },
    );
}

export function setZzim(
    mapUuid: string,
    active: boolean,
): Promise<MapReactionResponse> {
    return apiRequest<MapReactionResponse>(
        `/api/escape-map/${encodeURIComponent(mapUuid)}/zzim`,
        { method: active ? 'PUT' : 'DELETE' },
        { authenticated: true },
    );
}

export async function downloadEscapeMap(uuid: string): Promise<void> {
    const data = await apiRequest<MapDownloadResponse>(
        `/api/escape-map/${encodeURIComponent(uuid)}/download`,
        { method: 'POST' },
        { authenticated: true },
    );

    await downloadFile(data.downloadUrl, data.fileName);
}
