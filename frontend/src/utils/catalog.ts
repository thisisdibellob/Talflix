import { contents } from '../data/contents.generated';
import type { Content } from '../types/content';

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

export function searchByTitle(query: string) {
  const normalized = query.replaceAll(' ', '').toLocaleLowerCase();
  if (!normalized) {
    return [];
  }
  return contents
    .filter(content =>
      content.title
        .replaceAll(' ', '')
        .toLocaleLowerCase()
        .includes(normalized),
    )
    .sort((a, b) => a.title.length - b.title.length);
}

export function searchCreators(query: string) {
  const normalized = query.toLocaleLowerCase();
  return [
    ...new Set(
      contents
        .filter(content =>
          content.creator.toLocaleLowerCase().includes(normalized),
        )
        .map(content => content.creator),
    ),
  ].sort((a, b) => a.length - b.length);
}

export function sample(items: Content[], count = 20) {
  return [...items]
    .sort(() => Math.random() - 0.5)
    .slice(0, Math.min(count, items.length));
}

export function recommendationsFor(content: Content, count = 6) {
  const sameGenre = contents.filter(
    candidate =>
      candidate.code !== content.code &&
      candidate.genres
        .split('')
        .some((value, index) => value === '2' && content.genres[index] === '2'),
  );
  return sample(
    sameGenre.length >= count
      ? sameGenre
      : contents.filter(item => item.code !== content.code),
    count,
  );
}

export function buildHomeSections(userLikes: number[]) {
  const favoriteGenre = userLikes.reduce(
    (best, value, index) => (value > userLikes[best] ? index : best),
    0,
  );
  const recommended = contents.filter(
    item =>
      item.genres[favoriteGenre] === '2' || item.genres[favoriteGenre] === '1',
  );
  return [
    { title: '유저님을 위한 추천 콘텐츠', data: sample(recommended) },
    {
      title: '최신작',
      data: [...contents]
        .sort((a, b) => Number(b.releaseDate) - Number(a.releaseDate))
        .slice(0, 20),
    },
    {
      title: '스토리 탈출맵',
      data: sample(contents.filter(item => item.genres[3] === '2')),
    },
    {
      title: '점프맵 마니아를 위한 탈출맵',
      data: sample(contents.filter(item => item.genres[0] === '2')),
    },
    {
      title: '빠르게 끝낼 수 있는 간단한 탈출맵',
      data: sample(contents.filter(item => item.playTime === 1)),
    },
    {
      title: '난이도 최상 탈출맵',
      data: sample(contents.filter(item => item.difficulty === 3)),
    },
    {
      title: '대규모 탈출맵',
      data: sample(contents.filter(item => item.playTime >= 7)),
    },
    {
      title: '해외 탈출맵',
      data: sample(contents.filter(item => item.origin === 2)),
    },
    {
      title: '퍼즐 탈출맵',
      data: sample(contents.filter(item => item.genres[4] === '2')),
    },
    {
      title: '퀄리티가 보장된 탈출맵',
      data: sample(contents.filter(item => item.quality >= 3)),
    },
    {
      title: '액션 탈출맵',
      data: sample(contents.filter(item => item.genres[5] === '2')),
    },
    {
      title: '드로퍼 탈출맵',
      data: sample(contents.filter(item => item.genres[7] === '2')),
    },
    {
      title: '공포 탈출맵',
      data: sample(contents.filter(item => item.genres[9] === '2')),
    },
    {
      title: '최고의 몰입을 선사하는 1인용 탈출맵',
      data: sample(contents.filter(item => item.players === 1)),
    },
    {
      title: '어드벤쳐 탈출맵',
      data: sample(contents.filter(item => item.genres[6] === '2')),
    },
    {
      title: '세기의 명작 탈출맵',
      data: sample(contents.filter(item => item.quality === 5)),
    },
    {
      title: '해외 명작 파쿠르',
      data: sample(
        contents.filter(
          item =>
            item.genres[0] === '2' && item.origin === 2 && item.quality >= 3,
        ),
      ),
    },
  ];
}
