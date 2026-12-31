import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_DATA, DEFAULT_ENGINES, createCard } from './defaults';
import type { AppData, CardItem, Engine, Settings, UserInfo } from './types';
import { get as apiGet, post } from '../api/client';
import { getToken, onExpired, setToken } from '../api/session';
import { newId } from './constants';
import { normalizeAppData, normalizeEngines } from './normalize';

export const createCardId = newId;
const HISTORY_LIMIT = 30;

type Snapshot = Pick<AppData, 'groups' | 'activeGroup' | 'settings'>;
type AppState = AppData & {
  engines: Engine[];
  token: string;
  user: UserInfo | null;
  history: Snapshot[];
  /** 上次云端同步时间（0=本设备从未同步，用于首次登录自动拉取） */
  cloudSyncedAt: number;
};

interface Actions {
  /* 认证 */
  login: (username: string, password: string) => Promise<string | null>;
  register: (username: string, password: string, email?: string) => Promise<string | null>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  /* 卡片 */
  addCard: (card: Omit<CardItem, 'id'>) => void;
  /** 批量写入同一组字段，只压入一条撤销快照 */
  updateCards: (ids: string[], patch: Partial<CardItem>) => void;
  /** 自由拖拽启用/新增卡片时补齐初始坐标（初始化数据，不进入撤销历史） */
  initCardPositions: (positions: Record<string, { x: number; y: number }>) => void;
  removeCard: (id: string) => void;
  moveCard: (from: number, to: number) => void;
  moveCardToGroup: (cardId: string, groupId: string) => void;
  copyCardToGroup: (cardId: string, groupId: string) => void;
  /* 分组 */
  addGroup: (name: string) => void;
  renameGroup: (id: string, name: string) => void;
  removeGroup: (id: string) => void;
  setActiveGroup: (id: string) => void;
  /* 设置与数据 */
  patchSettings: <K extends keyof Settings>(section: K, patch: Partial<Settings[K]>) => void;
  /* 引擎 */
  addEngine: (e: Engine) => void;
  updateEngine: (key: string, patch: Partial<Engine>) => void;
  removeEngine: (key: string) => void;
  /** 整体替换搜索引擎（云端拉取/重置用） */
  setEngines: (list: Engine[]) => void;
  /* 历史与迁移 */
  undo: () => void;
  importData: (data: AppData) => void;
  reset: () => void;
  markCloudSynced: () => void;
}

const snapshot = (s: AppState): Snapshot => ({
  groups: s.groups,
  activeGroup: s.activeGroup,
  settings: s.settings,
});

/** 所有写操作统一入口：自动压入撤销快照，避免每个 action 各写一遍 */
const apply = (s: AppState, next: Partial<AppData>): Partial<AppState> => ({
  ...next,
  history: [...s.history, snapshot(s)].slice(-HISTORY_LIMIT),
});

const replaceCards = (s: AppState, groupId: string, fn: (cards: CardItem[]) => CardItem[]) =>
  s.groups.map((g) => (g.id === groupId ? { ...g, cards: fn(g.cards) } : g));

/** 按 id 集合批量改写字段：所有“改卡片”动作的唯一写入口 */
const patchCards = (s: AppState, ids: Set<string>, patch: Partial<CardItem>) =>
  s.groups.map((g) => ({ ...g, cards: g.cards.map((c) => (ids.has(c.id) ? { ...c, ...patch } : c)) }));

const findCard = (s: AppState, id: string) => s.groups.flatMap((g) => g.cards).find((c) => c.id === id);

export const useApp = create<AppState & Actions>()(
  persist(
    (set, get: () => AppState & Actions) => ({
      ...DEFAULT_DATA,
      engines: DEFAULT_ENGINES,
      token: '',
      user: null,
      history: [],
      cloudSyncedAt: 0,

      /* ---------- 认证 ---------- */
      login: async (username, password) => {
        const r = await post<{ token: string; userInfo: UserInfo }>('/api/auth/login', { username, password });
        if (r.code !== 200) return r.msg ?? '登录失败';
        setToken(r.data.token);
        set({ token: r.data.token, user: r.data.userInfo });
        return null;
      },
      register: async (username, password, email) => {
        const r = await post('/api/auth/register', { username, password, email });
        if (r.code !== 200) return r.msg ?? '注册失败';
        return get().login(username, password);
      },
      logout: () => {
        setToken('');
        void apiGet('/api/auth/logout');
        set({ token: '', user: null });
      },
      refreshMe: async () => {
        if (!getToken()) return;
        const r = await apiGet<UserInfo>('/api/auth/me');
        if (r.code === 200) set({ user: r.data });
        else {
          setToken('');
          set({ token: '', user: null });
        }
      },

      /* ---------- 卡片 ---------- */
      addCard: (card) => set((s) => {
        const item = { ...card, id: newId() };
        const target = s.groups.find((g) => g.id === s.activeGroup);
        if (target) return apply(s, { groups: replaceCards(s, s.activeGroup, (cs) => [...cs, item]) });
        // 没有任何分组时，由用户的添加入口自动建立第一个分组
        const id = newId();
        return apply(s, { groups: [...s.groups, { id, name: `分组 ${s.groups.length + 1}`, cards: [item] }], activeGroup: id });
      }),
      updateCards: (ids, patch) => set((s) => apply(s, { groups: patchCards(s, new Set(ids), patch) })),
      initCardPositions: (positions) =>
        set((s) => ({
          groups: s.groups.map((g) => ({
            ...g,
            cards: g.cards.map((c) => (positions[c.id] ? { ...c, ...positions[c.id] } : c)),
          })),
        })),
      removeCard: (id) =>
        set((s) => {
          const keepEmpty = s.settings.layout.keepEmpty;
          return apply(s, {
            groups: s.groups.map((g) => ({
              ...g,
              cards: g.cards
                .map((c): CardItem | null => {
                  if (c.id !== id) return c;
                  if (!keepEmpty) return null;
                  return { ...createCard({ label: '空白', link: '' }), id: c.id, w: c.w, h: c.h, x: c.x, y: c.y };
                })
                .filter((c): c is CardItem => c !== null),
            })),
          });
        }),
      moveCard: (from, to) =>
        set((s) =>
          apply(s, {
            groups: replaceCards(s, s.activeGroup, (cs) => {
              const next = [...cs];
              // 选项值 insert=「位置交换」，swap=「常规」（沿用原有插入行为）
              if (s.settings.layout.sortMode === 'insert') {
                if (next[from] && next[to]) {
                  [next[from], next[to]] = [next[to], next[from]];
                }
                return next;
              }
              const [moved] = next.splice(from, 1);
              if (moved) next.splice(to, 0, moved);
              return next;
            }),
          })
        ),
      moveCardToGroup: (cardId, groupId) =>
        set((s) => {
          const card = findCard(s, cardId);
          const from = s.groups.find((g) => g.cards.some((c) => c.id === cardId));
          if (!from || !card || from.id === groupId) return s;
          return apply(s, {
            groups: s.groups.map((g) =>
              g.id === from.id ? { ...g, cards: g.cards.filter((c) => c.id !== cardId) }
                : g.id === groupId ? { ...g, cards: [...g.cards, card] } : g
            ),
          });
        }),
      copyCardToGroup: (cardId, groupId) =>
        set((s) => {
          const card = findCard(s, cardId);
          if (!card) return s;
          return apply(s, { groups: s.groups.map((g) => (g.id === groupId ? { ...g, cards: [...g.cards, { ...card, id: newId() }] } : g)) });
        }),

      /* ---------- 分组 ---------- */
      addGroup: (name) => set((s) => { const id = newId(); return apply(s, { groups: [...s.groups, { id, name, cards: [] }], activeGroup: id }); }),
      renameGroup: (id, name) => set((s) => apply(s, { groups: s.groups.map((g) => (g.id === id ? { ...g, name } : g)) })),
      removeGroup: (id) =>
        set((s) => {
          const groups = s.groups.filter((g) => g.id !== id);
          return apply(s, { groups, activeGroup: s.activeGroup === id ? (groups[0]?.id ?? '') : s.activeGroup });
        }),
      setActiveGroup: (id) => set({ activeGroup: id }),

      /* ---------- 设置 ---------- */
      patchSettings: (section, patch) =>
        set((s) => apply(s, {
          settings: { ...s.settings, [section]: { ...s.settings[section], ...patch } } as unknown as Settings,
        })),

      /* ---------- 引擎 ---------- */
      addEngine: (e) => set((s) => ({ engines: [...s.engines, e] })),
      updateEngine: (key, patch) => set((s) => ({ engines: s.engines.map((x) => (x.key === key ? { ...x, ...patch } : x)) })),
      removeEngine: (key) => set((s) => ({ engines: s.engines.filter((x) => x.key !== key) })),
      setEngines: (list) => set({ engines: normalizeEngines(list) }),
      markCloudSynced: () => set({ cloudSyncedAt: Date.now() }),

      /* ---------- 历史与迁移 ---------- */
      undo: () =>
        set((s) => {
          const last = s.history[s.history.length - 1];
          return last ? { ...last, history: s.history.slice(0, -1) } : s;
        }),
      // 所有导入（云端拉取、JSON、旧版迁移、服务端默认主页）都经归一化，避免缺字段把首页打崩
      importData: (data) => set((s) => { const next = normalizeAppData(data); return apply(s, next); }),
      reset: () => get().importData(DEFAULT_DATA),
    }),
    {
      name: 'gotab2:data',
      version: 4,
      /** v4：紧凑版默认尺寸迁移——只有当旧的某个值仍等于旧默认值时，才切到新的紧凑默认值（不动用户自定义值） */
      migrate: (persisted, version) => {
        if (version >= 4) return persisted as AppState;
        const p = (persisted ?? {}) as Partial<AppState>;
        const s = p.settings;
        if (!s) return persisted as AppState;
        const bump = <T,>(v: T, oldV: T, newV: T): T => (v === oldV ? newV : v);
        const settings: Settings = {
          ...s,
          clock: { ...s.clock, size: bump(s.clock.size, 56, 62) },
          date: { ...s.date, size: bump(s.date.size, 16, 13) },
          search: {
            ...s.search,
            radius: bump(s.search.radius, 12, 14),
            btnHeight: bump(s.search.btnHeight, 40, 36),
          },
          layout: {
            ...s.layout,
            cardRadius: bump(s.layout.cardRadius, 18, 14),
            cardGap: bump(s.layout.cardGap, 32, 24),
            gridBottom: bump(s.layout.gridBottom, 144, 88),
            topHeight: bump(s.layout.topHeight, 30, 22),
            topGap: bump(s.layout.topGap, 32, 18),
            nameSize: bump(s.layout.nameSize, 14, 13),
          },
        };
        return { ...p, settings } as AppState;
      },
      // 撤销历史只存在于内存：避免每次指针移动都把 30 份完整快照序列化进 localStorage
      partialize: (s) => ({
        groups: s.groups,
        activeGroup: s.activeGroup,
        settings: s.settings,
        engines: s.engines,
        token: s.token,
        user: s.user,
        cloudSyncedAt: s.cloudSyncedAt,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        // 用 normalizeAppData 做深合并：新设置分区补默认值，同时丢弃已删除的旧字段（如每卡 backgroundColor/fontColor）
        const data = normalizeAppData({ groups: p.groups, activeGroup: p.activeGroup, settings: p.settings });
        return {
          ...current,
          ...p,
          settings: data.settings,
          groups: p.groups?.length ? data.groups : current.groups,
          activeGroup: p.groups?.length ? data.activeGroup : current.activeGroup,
          engines: p.engines?.length ? normalizeEngines(p.engines) : current.engines,
          history: [],
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state?.token) setToken(state.token);
      },
    }
  )
);

// 令牌过期时同步清理会话（api client 触发）
onExpired(() => useApp.setState({ token: '', user: null }));
