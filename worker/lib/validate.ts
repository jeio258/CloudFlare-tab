/** 注册/改密/建号共用的一套校验：文案与规则只在这里维护 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_-]{2,19}$/;
const CODE_RE = /^\d{6}$/;

export const isEmail = (v: string) => EMAIL_RE.test(v);
export const usernameError = (v: string) => (USERNAME_RE.test(v) ? null : '用户名需字母开头、3-20 位字母数字_-');
export const passwordError = (v: string) => (v.length >= 6 && v.length <= 32 ? null : '密码长度需在 6-32 位');
export const emailError = (v: string, optional = false) =>
  !v && optional ? null : isEmail(v) ? null : '邮箱格式不正确';
export const codeError = (v: string) => (CODE_RE.test(v) ? null : '验证码为 6 位数字');
