import { genreOptions } from '../constants/catalog';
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

export function formatGenres(genres: Genre[]) {
  const selected = new Set(genres);
  return genreOptions
    .filter(option => selected.has(option.value))
    .map(option => option.label)
    .join(', ');
}
