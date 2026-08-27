import { apiRequest } from '../api/apiClient';
import { downloadFile } from '../download/downloadService';
import type { Content } from '../../types/content';

type MapDownloadResponse = {
    fileName: string;
    downloadUrl: string;
    expiresAt: string;
};

type Quality = 'BASIC' | 'STANDARD' | 'GOOD' | 'EXCELLENT' | 'MASTERPIECE';
type Difficulty = 'EASY' | 'NORMAL' | 'HARD';
type Playtime =
    | 'TIME_5M'
    | 'TIME_10M'
    | 'TIME_15M'
    | 'TIME_20M'
    | 'TIME_30M'
    | 'TIME_40M'
    | 'TIME_1H'
    | 'TIME_1H30M'
    | 'TIME_2H'
    | 'TIME_3H';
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

type SimpleMapInfo = {
    code: string;
    title: string;
};

type MapDetailResponse = {
    code: string;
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
    likeCount: number;
    favoriteCount: number;
    downloadCount: number;
    recommendMaps: SimpleMapInfo[];
    imageUrls: string[];
};

export type EscapeMapDetail = {
    content: Content;
    imageUrls: string[];
    recommendMaps: SimpleMapInfo[];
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
        code: data.code,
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

export async function getEscapeMapDetail(code: string): Promise<EscapeMapDetail> {
    const data = await apiRequest<MapDetailResponse>(
        `/api/escape-map/${encodeURIComponent(code)}`,
        // {},
        // { authenticated: true },
    );

    return {
        content: toContent(data),
        imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
        recommendMaps: data.recommendMaps,
        likeCount: data.likeCount,
        favoriteCount: data.favoriteCount,
        downloadCount: data.downloadCount,
    };
}

export async function downloadEscapeMap(code: string): Promise<void> {
    const data = await apiRequest<MapDownloadResponse>(
        `/api/escape-map/${encodeURIComponent(code)}/download`,
        {},
        // { authenticated: true },
    );

    await downloadFile(data.downloadUrl, data.fileName);
}
