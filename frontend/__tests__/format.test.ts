import { formatGenres, formatReleaseDate } from '../src/utils/format';

describe('map metadata formatting', () => {
  it('formats release dates', () => {
    expect(formatReleaseDate('2014-07-03')).toBe('2014년 07월 03일');
    expect(formatReleaseDate(null)).toBe('Unknown');
  });

  it('lists genre labels in catalog order', () => {
    expect(formatGenres(['SURVIVAL', 'JUMP'])).toBe('점프, 생존');
    expect(formatGenres([])).toBe('');
  });
});
