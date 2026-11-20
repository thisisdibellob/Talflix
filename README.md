<div align="center">
  <img src="talflix/src/main/res/drawable/logo.png" alt="Talflix 로고" width="220" />

  # Talflix

  **취향에 맞는 마인크래프트 탈출맵을 발견하고 바로 플레이해 보세요.**

  마인크래프트 탈출맵을 추천받고, 조건별로 검색하고, 마음에 드는 작품을 저장하거나 다운로드할 수 있는 Android 앱입니다.
</div>

## React Native 마이그레이션

Android와 iOS 공통 앱은 [`frontend/`](frontend/)에 있습니다. 기존 Kotlin 앱은 마이그레이션 결과를 비교하기 위해 [`talflix/`](talflix/)에 그대로 보존합니다.

```text
talflixAndroid/
├── talflix/       # 기존 Android 앱
├── frontend/      # React Native Android/iOS 앱
├── backend/       # 향후 백엔드
└── docs/          # 마이그레이션 체크리스트
```

새 앱의 실행 방법과 Firebase 제외 정책은 [`frontend/README.md`](frontend/README.md), 기능별 검증 상태는 [`docs/migration-checklist.md`](docs/migration-checklist.md)를 확인하세요.

<!-- TODO: 배포 주소가 생기면 아래에 Google Play 또는 APK 다운로드 배지를 추가하세요. -->

## Talflix 소개

Talflix(탈플릭스)는 전 세계의 마인크래프트 탈출맵을 보관하는 **아카이브**이자, 사람들이 탈출맵을 손쉽게 발견하고 공유받을 수 있도록 만든 콘텐츠 큐레이션 앱입니다. 홈에서 추천 작품을 둘러보거나 퀄리티, 난이도, 플레이 시간, 장르, 원산지 등의 조건으로 원하는 맵을 찾을 수 있습니다.

현재 앱에는 600개 이상의 맵 정보가 포함되어 있으며, 각 작품의 이미지, 제작자, 출시일, 예상 플레이 시간, 장르와 출처를 확인할 수 있습니다.

## 주요 기능

- **맞춤형 홈**: 추천 콘텐츠, 최신작, 인기 작품, 장르별 컬렉션을 제공합니다.
- **상세 검색**: 작품명 또는 제작자로 검색하고 여러 필터를 조합할 수 있습니다.
- **작품 상세 정보**: 스크린샷, 퀄리티, 난이도, 플레이 시간, 인원, 장르, 제작자와 원본 출처를 보여줍니다.
- **맵 다운로드**: Firebase에서 `.mcworld` 파일을 받아 기기의 다운로드 폴더에 저장합니다.
- **찜과 좋아요**: 관심 있는 작품을 기기에 저장하고 마이 페이지에서 다시 볼 수 있습니다.
- **취향 기반 추천**: 다운로드 기록을 바탕으로 선호 장르를 반영한 콘텐츠를 추천합니다.
- **공유 및 앱 링크**: `https://talflix.com/post` 링크를 공유하고, 앱이 설치된 기기에서는 작품 상세 화면을 바로 엽니다.
- **프로필 설정**: 프로필 이미지와 이름을 기기에 저장해 사용할 수 있습니다.

## 화면 미리보기

<!--
TODO: 실제 앱 스크린샷을 `docs/images/`에 추가한 뒤 아래 주석을 해제하세요.
권장 파일명: home.png, search.png, detail.png, profile.png

| 홈 | 검색 | 작품 상세 | 마이 페이지 |
|:---:|:---:|:---:|:---:|
| <img src="docs/images/home.png" width="200" /> | <img src="docs/images/search.png" width="200" /> | <img src="docs/images/detail.png" width="200" /> | <img src="docs/images/profile.png" width="200" /> |
-->

| 화면 | 설명 |
| --- | --- |
| 홈 | 추천 배너와 주제별 탈출맵 컬렉션 |
| 검색 | 작품명·제작자 검색과 상세 조건 필터 |
| 새로운 작품 | 신규 콘텐츠를 위한 탭(현재 준비 중) |
| 마이 페이지 | 프로필, 찜 목록, 좋아요 목록과 설정 |
| 작품 상세 | 작품 정보, 추천작, 다운로드와 공유 기능 |

## 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| 언어 | Kotlin |
| UI | Android XML, View Binding, 일부 Jetpack Compose |
| 화면 이동 | AndroidX Navigation, ViewPager2 |
| 디자인 | Material Components, Lottie |
| 로컬 저장소 | SharedPreferences, Gson |
| 백엔드 | Firebase Firestore, Firebase Storage, Analytics |
| 빌드 | Gradle Kotlin DSL, Android Gradle Plugin 8.9.0 |

## 개발 환경

- Android Studio
- JDK 17 이상
- Android SDK 35
- Android 7.0(API 24) 이상을 실행하는 기기 또는 에뮬레이터
- Firebase 프로젝트 접근 권한(다운로드 기능을 사용할 경우)

## 시작하기

### 1. 저장소 가져오기

```bash
git clone <REPOSITORY_URL>
cd talflixAndroid
```

<!-- TODO: <REPOSITORY_URL>을 실제 저장소 주소로 교체하세요. -->

### 2. Firebase 연결 확인

앱 모듈은 `talflix/google-services.json`을 사용합니다. 별도의 Firebase 프로젝트로 실행하려면 Firebase Console에서 Android 앱 패키지 `com.thisisdebellob.talflix`를 등록하고 발급받은 파일로 교체하세요.

다운로드 기능을 사용하려면 Firestore 및 Storage의 문서 구조와 보안 규칙도 앱의 조회 방식에 맞게 구성되어 있어야 합니다.

### 3. 빌드 및 실행

Android Studio에서 프로젝트를 열고 Gradle 동기화가 끝난 후 `talflix` 실행 구성을 선택해 실행합니다.

터미널에서는 다음 명령으로 디버그 APK를 빌드할 수 있습니다.

```bash
./gradlew :talflix:assembleDebug
```

생성된 APK는 다음 경로에서 확인할 수 있습니다.

```text
talflix/build/outputs/apk/debug/talflix-debug.apk
```

## 딥링크 테스트

작품 UUID를 쿼리에 담은 HTTPS 앱 링크로 상세 화면을 열 수 있습니다.

```bash
adb shell am start \
  -a android.intent.action.VIEW \
  -d "https://talflix.com/post?uuid=talchulmapContent001029"
```

공유 링크 형식은 다음과 같습니다.

```text
https://talflix.com/post?uuid={작품_UUID}
```

앱이 설치되지 않은 모바일 기기에서는 공개 랜딩 페이지를 거쳐 해당 플랫폼의 스토어로 이동합니다.

## 프로젝트 구조

```text
talflixAndroid/
├── talflix/
│   ├── build.gradle.kts              # 앱 모듈 설정과 의존성
│   ├── google-services.json           # Firebase Android 설정
│   └── src/main/
│       ├── AndroidManifest.xml        # Activity, 권한, 딥링크 선언
│       ├── java/com/example/talflix/
│       │   ├── MainActivity.kt        # 하단 내비게이션과 딥링크 처리
│       │   ├── Code001.kt             # 작품 상세, 다운로드, 공유
│       │   ├── Data.kt                # 탈출맵 메타데이터
│       │   ├── Utils.kt               # 검색, 저장, 공통 UI 유틸리티
│       │   └── ui/                     # 홈, 검색, 신규 작품, 사용자 화면
│       └── res/                        # 레이아웃, 이미지, 색상과 문자열
├── build.gradle.kts                   # 루트 플러그인 설정
└── settings.gradle.kts                # 프로젝트 및 저장소 설정
```

## 데이터 안내

작품 메타데이터는 현재 `Data.kt`에 배열 형태로 관리됩니다. 각 항목에는 작품 코드, 퀄리티, 난이도, 플레이 시간, 제목, 출시일, 권장 인원, 원산지, 제작자, 장르, 출처와 다운로드 관련 정보가 포함됩니다.

작품 이미지 리소스는 작품 코드에 맞춰 다음 규칙으로 연결됩니다.

```text
img_{6자리 작품 코드}{이미지 순번}
```

예: `img_0010291`, `img_0010292`

## 로드맵

- [ ] 새로운 작품 탭에 실제 콘텐츠 연결
- [ ] README에 앱 스크린샷 및 데모 영상 추가
- [ ] 검색 및 필터 로직 테스트 보강
- [ ] 작품 데이터를 로컬 배열에서 원격 데이터 소스로 분리
- [ ] 다크 모드와 접근성 개선
- [ ] 배포 및 업데이트 절차 문서화

<!-- TODO: 현재 계획과 맞지 않는 항목은 자유롭게 수정하거나 삭제하세요. -->

## 기여하기

이슈를 등록하거나 Pull Request를 보내기 전에 변경 목적과 테스트 결과를 함께 남겨 주세요. 기능을 추가할 때는 세로·가로 화면과 최소 지원 버전(API 24)에서의 동작을 함께 확인하는 것을 권장합니다.

<!--
TODO: 협업 규칙이 정해지면 브랜치 전략, 커밋 규칙, 코드 스타일과 PR 템플릿 링크를 추가하세요.
-->

## 문의

<!-- TODO: 운영자 이름과 연락처 또는 이슈 페이지 주소를 입력하세요. -->

프로젝트에 관한 제안이나 오류 제보는 저장소의 Issue를 이용해 주세요.

## 라이선스

<!-- TODO: 라이선스를 결정한 뒤 LICENSE 파일을 추가하고 아래 문장을 교체하세요. -->

이 프로젝트의 라이선스는 아직 지정되지 않았습니다. 앱에 포함된 탈출맵과 이미지의 권리는 각 원작자에게 있으며, 상세 화면에 원본 출처를 표시합니다.
