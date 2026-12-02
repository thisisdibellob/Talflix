import { validateAuthInput } from '../src/screens/auth/authValidation';

describe('login and signup input validation', () => {
  it('rejects an invalid email before submitting', () => {
    expect(validateAuthInput('login', 'invalid-email', 'password123', '')).toBe(
      '올바른 이메일 형식을 입력해 주세요.',
    );
  });

  it('rejects a short password before submitting', () => {
    expect(
      validateAuthInput(
        'signup',
        'member@example.com',
        'short',
        '회원',
        'short',
      ),
    ).toBe('비밀번호는 8자 이상이어야 합니다.');
  });

  it('rejects a mismatched signup password confirmation', () => {
    expect(
      validateAuthInput(
        'signup',
        'member@example.com',
        'password123',
        '회원',
        'different123',
      ),
    ).toBe('비밀번호 확인이 일치하지 않습니다.');
  });

  it('accepts valid login input', () => {
    expect(
      validateAuthInput('login', 'member@example.com', 'password123', ''),
    ).toBeNull();
  });
});
