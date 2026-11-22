// 前端本地唯一 id：卡片、自定义搜索引擎等共用；前缀区分用途，避免跨类型 id 撞号
let seq = 0;
export const newId = (prefix = 'c') => `${prefix}${Date.now().toString(36)}${(seq += 1).toString(36)}`;
