-- 새 로그인의 세션을 만든다.
-- KEYS: 1 family, 2 회원의 family 목록, 3 리프레시 토큰, 4 액세스 토큰
-- ARGV: 1 familyId, 2 memberId, 3 회원 정보 JSON, 4 리프레시 해시, 5 액세스 해시,
--       6 리프레시 TTL(ms), 7 액세스 TTL(ms), 8 family 키 접두사

-- 만료된 family가 목록에 쌓이지 않게 정리한다.
for _, id in ipairs(redis.call('SMEMBERS', KEYS[2])) do
  if redis.call('EXISTS', ARGV[8] .. id) == 0 then
    redis.call('SREM', KEYS[2], id)
  end
end

redis.call('HSET', KEYS[1],
  'memberId', ARGV[2],
  'member', ARGV[3],
  'current', ARGV[4],
  'access', ARGV[5])
redis.call('PEXPIRE', KEYS[1], ARGV[6])
redis.call('SET', KEYS[3], ARGV[1], 'PX', ARGV[6])
redis.call('SET', KEYS[4], ARGV[1], 'PX', ARGV[7])
redis.call('SADD', KEYS[2], ARGV[1])
redis.call('PEXPIRE', KEYS[2], ARGV[6])
return 'OK'
