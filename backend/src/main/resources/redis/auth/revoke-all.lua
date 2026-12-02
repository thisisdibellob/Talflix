-- 회원의 모든 로그인을 폐기한다.
-- KEYS: 1 회원의 family 목록
-- ARGV: 1 family 키 접두사, 2 액세스 토큰 키 접두사
local familyIds = redis.call('SMEMBERS', KEYS[1])
for _, id in ipairs(familyIds) do
  local familyKey = ARGV[1] .. id
  local access = redis.call('HGET', familyKey, 'access')
  if access then
    redis.call('DEL', familyKey, ARGV[2] .. access)
  end
end
redis.call('DEL', KEYS[1])
return #familyIds
