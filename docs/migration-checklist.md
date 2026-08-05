# React Native 마이그레이션 체크리스트

## 이전 완료

- [x] React Native TypeScript Android/iOS 프로젝트
- [x] 615개 콘텐츠 데이터 변환
- [x] 3,718개 이미지 인덱싱 및 Lottie 로고 이전
- [x] 스플래시와 4개 하단 탭
- [x] 홈 배너, 추천, 최신작 및 17개 분류 섹션
- [x] 제목·제작자 검색과 퀄리티·난이도·시간·원산지·장르 필터
- [x] 콘텐츠 상세 정보와 이미지 캐러셀
- [x] 찜·좋아요 로컬 저장 및 목록
- [x] 프로필 사진·이름 로컬 저장
- [x] 제작자별 콘텐츠 목록
- [x] 시스템 공유와 `talflix://post` 딥링크
- [x] Firebase 의존성과 설정 파일 제외
- [x] Android와 iOS 네이티브 빌드 확인

## 의도적으로 비활성화

- [ ] Firestore·Firebase Storage 기반 맵 다운로드

다운로드 버튼과 화면 위치는 유지하지만 누르면 Firebase가 제외되었다는 안내를 표시합니다. 향후 백엔드 다운로드 API가 정해지면 `contentService.disabled.ts`를 실제 구현으로 교체합니다.

## 수동 비교가 필요한 항목

- [ ] Android 원본과 React Native 홈 화면 시각 비교
- [ ] 작은 Android 기기와 태블릿 가로 모드 확인
- [ ] iPhone과 iPad Safe Area 및 가로 모드 확인
- [ ] 실제 기기 공유 시트 확인
- [ ] Android/iOS에서 딥링크 콜드 스타트 확인
- [ ] 앱 종료 후 찜·좋아요·프로필 복원 확인
