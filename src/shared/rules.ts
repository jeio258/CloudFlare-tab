/** 账号校验规则与文案：前端表单与 Worker 校验共用这一份（唯一真源） */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_-]{2,19}$/;
export const CODE_RE = /^\d{6}$/;

export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 32;

/** 校验失败文案：与历史提示保持一致，避免已上线文案漂移 */
export const MSG = {
  username: '用户名需字母开头、3-20 位字母数字_-',
  password: `密码长度需在 ${PASSWORD_MIN}-${PASSWORD_MAX} 位`,
  email: '邮箱格式不正确',
  code: '验证码为 6 位数字',
} as const;

/** 邮箱统一小写存储与比较：建号、改资料、绑定、找回共用 */
export const normalizeEmail = (v: unknown) => String(v ?? '').trim().toLowerCase();
