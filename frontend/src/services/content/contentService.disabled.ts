export async function downloadContent(): Promise<never> {
  // TODO(firebase-disabled): 기존 Android 구현은 Firestore에서 다운로드 URL을
  // 조회한 뒤 Firebase Storage의 파일을 내려받았습니다. Firebase 코드는
  // 마이그레이션 대상에서 제외되어 현재 구현은 의도적으로 비활성화합니다.
  throw new Error('FIREBASE_DISABLED');
}
