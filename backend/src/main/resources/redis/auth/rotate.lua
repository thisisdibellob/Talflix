-- 리프레시 토큰을 한 번만 사용하고 새 토큰으로 교체한다.
-- KEYS: 1 받은 리프레시 토큰, 2 새 리프레시 토큰, 3 새 액세스 토큰
-- ARGV: 1 받은 리프레시 해시, 2 새 리프레시 해시, 3 새 액세스 해시, 4 리프레시 TTL(ms), 5 액세스 TTL(ms),
--       6 family 키 접두사, 7 회원의 family 목록 키 접두사, 8 액세스 토큰 키 접두사
-- 반환: {상태, 회원 정보 JSON 또는 familyId}
local familyId = redis.call('GET', KEYS[1])
if not familyId then
  return {'UNKNOWN'}
end

local familyKey = ARGV[6] .. familyId
local family = redis.call('HMGET', familyKey, 'memberId', 'member', 'current', 'access')
local memberId, member, current, access = family[1], family[2], family[3], family[4]
if not memberId then
  return {'INVALID'}
end

local memberKey = ARGV[7] .. memberId

-- 이미 사용한 토큰이면 탈취로 보고 이 로그인 전체를 폐기한다.
if current ~= ARGV[1] then
  redis.call('DEL', familyKey, ARGV[8] .. access)
  redis.call('SREM', memberKey, familyId)
  return {'REUSE', familyId}
end

redis.call('DEL', ARGV[8] .. access)
redis.call('HSET', familyKey, 'current', ARGV[2], 'access', ARGV[3])
redis.call('PEXPIRE', familyKey, ARGV[4])
redis.call('SET', KEYS[2], familyId, 'PX', ARGV[4])
redis.call('SET', KEYS[3], familyId, 'PX', ARGV[5])
redis.call('SADD', memberKey, familyId)
redis.call('PEXPIRE', memberKey, ARGV[4])
return {'OK', member}
