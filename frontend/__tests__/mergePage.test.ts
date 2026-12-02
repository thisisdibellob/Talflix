import { mergePage } from '../src/utils/mergePage';

type Item = { id: string; name: string };
const keyOf = (item: Item) => item.id;

describe('mergePage', () => {
  it('appends the next page after the previous items', () => {
    const merged = mergePage(
      [{ id: 'a', name: 'A' }],
      [{ id: 'b', name: 'B' }],
      keyOf,
    );
    expect(merged.map(item => item.id)).toEqual(['a', 'b']);
  });

  it('drops duplicates, keeping the first position and the newest value', () => {
    const merged = mergePage(
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'old B' },
      ],
      [
        { id: 'b', name: 'new B' },
        { id: 'c', name: 'C' },
      ],
      keyOf,
    );
    expect(merged).toEqual([
      { id: 'a', name: 'A' },
      { id: 'b', name: 'new B' },
      { id: 'c', name: 'C' },
    ]);
  });

  it('passes the overall index to keyOf for the next page', () => {
    const indices: number[] = [];
    mergePage([1, 2], [3, 4], (item, index) => {
      indices.push(index);
      return String(item);
    });
    expect(indices).toEqual([0, 1, 2, 3]);
  });
});
