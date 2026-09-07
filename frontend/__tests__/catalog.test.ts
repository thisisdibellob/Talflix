import {
  formatGenres,
  formatReleaseDate,
} from '../src/utils/catalog';

describe('catalog formatting', () => {
  it('formats map metadata', () => {
    expect(formatReleaseDate('20140703')).toBe('2014년 07월 03일');
    expect(formatReleaseDate('0')).toBe('Unknown');
    expect(formatGenres('200000001000')).toContain('점프');
  });
});
