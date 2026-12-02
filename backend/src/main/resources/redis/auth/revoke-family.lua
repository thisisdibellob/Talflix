-- 로그인 하나를 폐기한다. 리프레시 토큰 키는 남겨서 이후 요청이 무효로 처리되게 한다.
-- KEYS: 1 family
-- ARGV: 1 familyId, 2 회원의 family 목록 키 접두사, 3 액세스 토큰 키 접두사
local family = redis.call('HMGET', KEYS[1], 'memberId', 'access')
if not family[1] then
  return 0
end
redis.call('DEL', KEYS[1], ARGV[3] .. family[2])
redis.call('SREM', ARGV[2] .. family[1], ARGV[1])
return 1
