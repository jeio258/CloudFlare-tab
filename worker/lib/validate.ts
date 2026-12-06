/** 注册/改密/建号共用的一套校验：规则与文案来自 src/shared/rules，前端表单同源 */
import { CODE_RE, EMAIL_RE, MSG, PASSWORD_MAX, PASSWORD_MIN, USERNAME_RE } from '../../src/shared/rules';

export const isEmail = (v: string) => EMAIL_RE.test(v);
export const usernameError = (v: string) => (USERNAME_RE.test(v) ? null : MSG.username);
export const passwordError = (v: string) =>
  (v.length >= PASSWORD_MIN && v.length <= PASSWORD_MAX ? null : MSG.password);
export const emailError = (v: string, optional = false) =>
  !v && optional ? null : isEmail(v) ? null : MSG.email;
export const codeError = (v: string) => (CODE_RE.test(v) ? null : MSG.code);
