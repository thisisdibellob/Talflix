-- 로그인 세션을 Redis로 옮겼으므로 DB 세션 테이블을 삭제한다.
-- 배포 전에 로그인한 사용자는 다시 로그인해야 한다.
-- 이 마이그레이션 이후에는 이전 버전 서버가 테이블 검증에 실패해 시작되지 않는다.
DROP TABLE IF EXISTS auth_session;
DROP TABLE IF EXISTS refresh_session;
DROP TABLE IF EXISTS refresh_session_family;
