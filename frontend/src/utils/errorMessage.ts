/** 화면에 보여줄 에러 문구. Error가 아니면(메시지를 알 수 없으면) fallback을 쓴다. */
export function errorMessage(
  error: unknown,
  fallback = '요청에 실패했습니다.',
): string {
  return error instanceof Error ? error.message : fallback;
}
