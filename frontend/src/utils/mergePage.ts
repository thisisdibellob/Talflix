/** 다음 페이지를 이어 붙이면서 이미 목록에 있는 항목(같은 key)은 새 값으로 덮어쓴다. */
export function mergePage<T>(
  previous: T[],
  next: T[],
  keyOf: (item: T, index: number) => string,
) {
  const byKey = new Map(
    previous.map((item, index) => [keyOf(item, index), item]),
  );
  next.forEach((item, index) =>
    byKey.set(keyOf(item, previous.length + index), item),
  );
  return [...byKey.values()];
}
