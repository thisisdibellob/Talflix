import {
  formatReleaseDate,
  formatRemainingTime,
  sortedGenreOptions,
} from '../src/utils/format';

describe('map metadata formatting', () => {
  it('formats release dates', () => {
    expect(formatReleaseDate('2014-07-03')).toBe('2014년 07월 03일');
    expect(formatReleaseDate(null)).toBe('Unknown');
  });

  it('lists genre labels in catalog order', () => {
    expect(sortedGenreOptions(['SURVIVAL', 'JUMP'])).toEqual([
      { value: 'JUMP', label: '점프' },
      { value: 'SURVIVAL', label: '생존' },
    ]);
    expect(sortedGenreOptions([])).toEqual([]);
  });

  it('formats remaining seconds as mm:ss', () => {
    expect(formatRemainingTime(0)).toBe('00:00');
    expect(formatRemainingTime(65)).toBe('01:05');
    expect(formatRemainingTime(600)).toBe('10:00');
  });
});
