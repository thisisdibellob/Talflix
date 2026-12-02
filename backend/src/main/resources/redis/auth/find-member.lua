-- 액세스 토큰이 해당 로그인의 최신 토큰일 때만 회원 정보를 반환한다.
-- KEYS: 1 액세스 토큰
-- ARGV: 1 액세스 해시, 2 family 키 접두사
local familyId = redis.call('GET', KEYS[1])
if not familyId then
  return nil
end

local family = redis.call('HMGET', ARGV[2] .. familyId, 'access', 'member')
if family[1] ~= ARGV[1] then
  return nil
end
return family[2]
