-- map_download는 회원, 맵, 날짜(한국 시간)별로 한 행만 가지며, 이제 다운로드 수는 이 테이블에서 센다.
-- escape_map.download_count는 더 이상 쓰지 않지만, 배포 중 이전 버전이 동작하도록 남겨 둔다.

-- 같은 회원이 같은 맵을 같은 날 받은 기록은 첫 번째만 남긴다.
DELETE FROM map_download
WHERE id NOT IN (
    SELECT MIN(id)
    FROM map_download
    GROUP BY member_uuid, map_id, CAST(created_at AT TIME ZONE 'Asia/Seoul' AS DATE)
);

-- 회원이 탈퇴해도 다운로드 기록은 회원 정보 없이 남긴다 (ON DELETE CASCADE -> SET NULL).
-- V6의 외래 키는 이름을 지정하지 않아 DB마다 이름이 다르므로, 컬럼을 교체한다.
ALTER TABLE map_download ADD COLUMN withdrawable_member_uuid UUID;

UPDATE map_download SET withdrawable_member_uuid = member_uuid;

DROP INDEX idx_map_download_member_created_at;
ALTER TABLE map_download DROP COLUMN member_uuid;
ALTER TABLE map_download RENAME COLUMN withdrawable_member_uuid TO member_uuid;

ALTER TABLE map_download
    ADD CONSTRAINT fk_map_download_member
    FOREIGN KEY (member_uuid) REFERENCES member(uuid) ON DELETE SET NULL;

CREATE INDEX idx_map_download_member_created_at ON map_download(member_uuid, created_at DESC);
