import { contentByCode, contents } from '../src/data/contents.generated';
import {
  formatGenres,
  formatReleaseDate,
} from '../src/utils/catalog';

describe('legacy catalog migration', () => {
  it('migrates every active legacy content row', () => {
    expect(contents).toHaveLength(615);
    expect(contentByCode.get('001001')?.title).toBe('운명의 모험');
  });

  it('formats legacy metadata', () => {
    expect(formatReleaseDate('20140703')).toBe('2014년 07월 03일');
    expect(formatReleaseDate('0')).toBe('Unknown');
    expect(formatGenres('200000001000')).toContain('점프');
  });
});
