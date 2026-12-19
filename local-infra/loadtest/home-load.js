// 홈 API(/api/home) 부하 테스트
// 초당 요청 수를 단계적으로 올려서 서버 한 대가 버티는 한계 RPS를 찾는다
// 실행: k6 run -e BASE_URL=http://127.0.0.1:8080 local-infra/loadtest/home-load.js
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8080';

export const options = {
  scenarios: {
    home_ramp: {
      // 응답 속도와 상관없이 정해진 RPS로 요청을 보내는 방식 (한계점 찾기에 적합)
      executor: 'ramping-arrival-rate',
      startRate: 50,
      timeUnit: '1s',
      preAllocatedVUs: 100,
      maxVUs: 1000,
      stages: [
        { target: 50, duration: '30s' },   // 워밍업
        { target: 100, duration: '1m' },
        { target: 200, duration: '1m' },
        { target: 400, duration: '1m' },
        { target: 800, duration: '1m' },
        { target: 1200, duration: '1m' },
        { target: 0, duration: '15s' },    // 정리
      ],
    },
  },
  thresholds: {
    // 기준: 실패율 1% 미만, p95 500ms 미만
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

export default function () {
  // 앱(OkHttp)처럼 gzip 응답을 받는다
  const res = http.get(`${BASE_URL}/api/home`, {
    headers: { 'Accept-Encoding': 'gzip' },
    tags: { name: 'GET /api/home' },
  });
  check(res, { 'status 200': (r) => r.status === 200 });
}
