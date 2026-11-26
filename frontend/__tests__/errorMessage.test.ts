import { errorMessage } from '../src/utils/errorMessage';

describe('errorMessage', () => {
  it('uses the message of an Error', () => {
    expect(errorMessage(new Error('서버 오류'))).toBe('서버 오류');
  });

  it('falls back when the value is not an Error', () => {
    expect(errorMessage('boom')).toBe('요청에 실패했습니다.');
    expect(errorMessage(undefined, '맵 파일을 열 수 없습니다.')).toBe(
      '맵 파일을 열 수 없습니다.',
    );
  });
});
