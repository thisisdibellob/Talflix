import { findOption, genreOptions } from '../constants/catalog';
import type { Genre } from '../types/content';

export function formatReleaseDate(date: string | null) {
  if (!date) {
    return 'Unknown';
  }
  const compact = date.replaceAll('-', '');
  return `${compact.slice(0, 4)}년 ${compact.slice(4, 6)}월 ${compact.slice(
    6,
  )}일`;
}

/** 맵의 장르를 서버가 준 순서(첫 번째가 메인 장르) 그대로 옵션으로 바꾼다. 카탈로그에 없는 값은 뺀다. */
export function genreOptionsInOrder(genres: Genre[]) {
  return genres
    .map(genre => findOption(genreOptions, genre))
    .filter(option => option !== undefined);
}

/** 초를 `mm:ss` 형태로 표시한다. */
export function formatRemainingTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(
    2,
    '0',
  )}`;
}
