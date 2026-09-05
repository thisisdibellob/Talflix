export const genreNames = [
  '점프',
  '미로',
  '플래포머',
  '스토리',
  '퍼즐',
  '액션',
  '어드벤쳐',
  '드로퍼',
  '생존',
  '공포',
  '멀티',
  '오픈월드',
];
export const qualityNames = [
  '',
  'Basic',
  'Standard',
  'Good',
  'Excellent',
  'Masterpiece',
];
export const difficultyNames = ['', '쉬움', '보통', '어려움', '매우 어려움'];
export const playTimeNames = [
  '',
  '5분 이하',
  '10분',
  '15분',
  '20분',
  '30분',
  '40분',
  '1시간',
  '1시간 30분',
  '2시간',
  '3시간 이상',
];

export function formatReleaseDate(date: string) {
  return date === '0'
    ? 'Unknown'
    : `${date.slice(0, 4)}년 ${date.slice(4, 6)}월 ${date.slice(6)}일`;
}

export function formatGenres(value: string) {
  return genreNames
    .filter((_, index) => value[index] === '1' || value[index] === '2')
    .join(', ');
}
