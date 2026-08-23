# Talflix React Native

기존 `talflix/` Android 앱을 Android와 iOS에서 실행할 수 있도록 React Native로 이전한 프로젝트입니다. 기존 Kotlin 프로젝트는 기능 비교 기준으로 유지합니다.

## 실행

```bash
npm install
npm start
```

다른 터미널에서 플랫폼별 앱을 실행합니다.

```bash
npm run android
npm run ios
```

iOS 네이티브 패키지를 갱신한 경우 다음 명령을 먼저 실행합니다.

```bash
cd ios
bundle exec pod install
```

## 검증

```bash
npm run typecheck
npm run lint
npm test -- --runInBand
```

## 기존 데이터 및 이미지 다시 가져오기

기존 `Data.kt`, Android Drawable 또는 Lottie 파일이 변경되면 아래 명령을 실행합니다.

```bash
npm run migrate:assets
```

이 명령은 다음 파일을 다시 생성합니다.

- `src/data/contents.generated.ts`
- `src/data/images.generated.ts`

## Firebase 제외 정책

이 프로젝트에는 Firebase 패키지, 초기화 코드, `google-services.json`, `GoogleService-Info.plist`를 추가하지 않습니다. 기존 Firestore/Storage 다운로드 기능은 `src/services/content/contentService.disabled.ts`에서 명시적으로 비활성화되어 있습니다.

## 딥링크

```text
talflix://post?id=talchulmapContent001029
```
