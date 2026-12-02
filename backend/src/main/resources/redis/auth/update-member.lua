-- 회원의 모든 로그인에 저장된 회원 정보를 바꾼다. 폐기된 로그인은 되살리지 않는다.
-- KEYS: 1 회원의 family 목록
-- ARGV: 1 회원 정보 JSON, 2 family 키 접두사
for _, id in ipairs(redis.call('SMEMBERS', KEYS[1])) do
  local familyKey = ARGV[2] .. id
  if redis.call('EXISTS', familyKey) == 1 then
    redis.call('HSET', familyKey, 'member', ARGV[1])
  end
end
return 'OK'
