// 会话令牌的单一存放点：供 api client 与 store 共用，避免 store ↔ client 循环依赖
let token = '';
let onUnauthorized: (() => void) | null = null;

export const getToken = () => token;
export const setToken = (t: string) => { token = t; };
export const onExpired = (fn: () => void) => { onUnauthorized = fn; };
export const notifyExpired = () => { token = ''; onUnauthorized?.(); };
