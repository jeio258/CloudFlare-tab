import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../model/store';
import { readJson, writeJson } from '../lib/storage';
import { DEFAULT_ENGINES } from '../model/defaults';
import { get } from '../api/client';

const HISTORY_KEY = 'search-history';
const HISTORY_LIMIT = 10;
const REMOTE_SUGGEST_DEBOUNCE = 280;
const REMOTE_SUGGEST_MAX = 8;

const readHistory = (): string[] => {
  const parsed = readJson<unknown>(HISTORY_KEY, []);
  return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, HISTORY_LIMIT) : [];
};

const writeHistory = (list: string[]) => writeJson(HISTORY_KEY, list);

/** 引擎 URL 支持 %s 占位符（可多处）；无占位符时按旧规拼在末尾 */
const engineUrl = (url: string, q: string) => {
  const enc = encodeURIComponent(q);
  return url.includes('%s') ? url.replace(/%s/g, enc) : url + enc;
};

interface Props {
  /** 时钟悬浮时传入的提示内容，显示在搜索栏内 */
  hint?: string | null;
}

export function SearchBar({ hint }: Props) {
  const { search, open } = useApp((s) => s.settings);
  const groups = useApp((s) => s.groups);
  const engines = useApp((s) => s.engines);
  const patchSettings = useApp((s) => s.patchSettings);
  const [engineIdx, setEngineIdx] = useState(0);
  // 引擎列表或所选引擎变化时同步下标
  useEffect(() => {
    const i = engines.findIndex((e) => e.key === search.engine);
    setEngineIdx(i >= 0 ? i : 0);
  }, [engines, search.engine]);
  const [value, setValue] = useState('');
  const [openPanel, setOpenPanel] = useState(false);
  const [engineMenu, setEngineMenu] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const remoteSeq = useRef(0);
  const engineWrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!engineMenu) return;
    const onDown = (e: PointerEvent) => {
      if (!engineWrap.current?.contains(e.target as Node)) setEngineMenu(false);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [engineMenu]);
  const [history, setHistory] = useState<string[]>(readHistory);
  const engine = engines[engineIdx] ?? engines[0] ?? DEFAULT_ENGINES[0];

  const allCards = useMemo(() => groups.flatMap((g) => g.cards.map((c) => ({ ...c, group: g.name }))), [groups]);
  const suggestions = useMemo<Array<{ id: string; label: string; description: string; link: string; icon: string; group: string }>>(() => {
    const q = value.trim().toLowerCase();
    if (!q || !search.localSearch) return [];
    return allCards.filter((c) => c.label.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)).slice(0, 6);
  }, [value, allCards, search.localSearch]);

  // 在线联想词：250ms 左右防抖 + 请求序号防竞态；失败静默降级为本地卡片联想
  useEffect(() => {
    const q = value.trim();
    const seq = remoteSeq.current + 1;
    remoteSeq.current = seq;
    setRemoteSuggestions([]);
    if (!search.suggest || !q) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ q, engine: engine.key, name: engine.name, url: engine.url });
      void get<{ suggestions?: string[] }>(`/api/tools/searchSuggest?${params.toString()}`).then((r) => {
        if (!alive || remoteSeq.current !== seq) return;
        const raw = r.code === 200 && Array.isArray(r.data?.suggestions) ? r.data.suggestions : [];
        setRemoteSuggestions(
          raw.filter((s): s is string => typeof s === 'string' && Boolean(s.trim())).slice(0, REMOTE_SUGGEST_MAX),
        );
      }).catch(() => {
        if (alive && remoteSeq.current === seq) setRemoteSuggestions([]);
      });
    }, REMOTE_SUGGEST_DEBOUNCE);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [value, engine.key, engine.name, engine.url, search.suggest]);

  // 输入内容或候选列表变化时重置键盘选中项
  useEffect(() => {
    setActiveIndex(-1);
  }, [value, suggestions.length, remoteSuggestions.length]);

  const pushHistory = (raw: string) => {
    if (!search.history) return;
    setHistory((prev) => {
      const next = [raw, ...prev.filter((x) => x !== raw)].slice(0, HISTORY_LIMIT);
      writeHistory(next);
      return next;
    });
  };

  const go = (raw: string, kind: 'engine' | 'local' = 'engine') => {
    const q = raw.trim();
    if (!q) return;
    pushHistory(q);
    setOpenPanel(false);
    setActiveIndex(-1);
    if (kind === 'local') {
      window.open(q, open.target === 'blank' ? '_blank' : '_self');
      return;
    }
    const isUrl = /^(https?:\/\/)/i.test(q) || /^[\w-]+(\.[\w-]+)+(\/|$)/.test(q);
    const url = isUrl ? (q.startsWith('http') ? q : `https://${q}`) : engineUrl(engine.url, q);
    window.open(url, open.target === 'blank' ? '_blank' : '_self');
  };

  /** 附加搜索：当前关键词同时提交到全部引擎 */
  const goAllEngines = () => {
    const q = value.trim();
    if (!q) return;
    pushHistory(q);
    engines.forEach((e) => window.open(engineUrl(e.url, q), '_blank', 'noopener,noreferrer'));
  };

  if (!search.show) return null;

  const remoteItems = search.suggest ? remoteSuggestions : [];
  const totalItems = suggestions.length + remoteItems.length;

  const selectActive = (index: number) => {
    if (index < 0 || index >= totalItems) return;
    if (index < suggestions.length) {
      const card = suggestions[index];
      if (card) go(card.link, 'local');
      return;
    }
    const term = remoteItems[index - suggestions.length];
    if (term) go(term);
  };

  return (
    <div className="search-wrap">
      <div className="search">
        {hint && <div className="search-hint" aria-live="polite">{hint}</div>}
        <div style={{ position: 'relative' }} ref={engineWrap}>
          <div className="engine" title={`当前引擎：${engine.name}`} onClick={() => setEngineMenu((v) => !v)}>
            <img src={engine.icon} alt={engine.name} />
            <svg width="12" height="12" viewBox="0 0 12 12" style={{ opacity: 0.3 }}>
              <path d="M2 4.5 6 8.5l4-4" stroke="currentColor" strokeWidth="1.5" fill="none" />
            </svg>
          </div>
          {engineMenu && (
            <div className="engine-menu">
              {engines.map((e) => (
                <div key={e.key}
                  className={`engine-item${e.key === engine.key ? ' active' : ''}`}
                  onClick={() => { patchSettings('search', { engine: e.key }); setEngineMenu(false); }}
                >
                  <img src={e.icon} alt="" />
                  <span>{e.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <input
          value={value}
          placeholder={search.placeholder}
          onChange={(e) => { setValue(e.target.value); setOpenPanel(true); }}
          onFocus={() => setOpenPanel(true)}
          onBlur={() => window.setTimeout(() => setOpenPanel(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && totalItems > 0) {
              e.preventDefault();
              setOpenPanel(true);
              setActiveIndex((i) => (i + 1) % totalItems);
              return;
            }
            if (e.key === 'ArrowUp' && totalItems > 0) {
              e.preventDefault();
              setOpenPanel(true);
              setActiveIndex((i) => (i <= 0 ? totalItems - 1 : i - 1));
              return;
            }
            if (e.key === 'Escape') {
              setOpenPanel(false);
              setActiveIndex(-1);
              return;
            }
            if (e.key === 'Enter') {
              if (activeIndex >= 0 && activeIndex < totalItems) {
                e.preventDefault();
                selectActive(activeIndex);
                return;
              }
              const first = suggestions[0];
              if (search.localSearch && first && value.trim()) go(first.link, 'local');
              else go(value);
            }
          }}
        />
        {search.multi && (
          <button className="multi" onClick={goAllEngines} aria-label="附加搜索" title="同时使用全部引擎搜索">∀</button>
        )}
        <button className="submit" onClick={() => go(value)} aria-label="搜索">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
        </button>
      </div>

      {openPanel && search.history && !value.trim() && history.length > 0 && (
        <div className="search-panel">
          <div className="search-panel-head">
            <span>搜索历史</span>
            <button className="link-btn" onClick={() => { setHistory([]); writeHistory([]); }}>清空</button>
          </div>
          <div className="history-list">
            {history.map((h) => (
              <button key={h} className="history-item" onMouseDown={() => go(h)}>{h}</button>
            ))}
          </div>
        </div>
      )}

      {openPanel && value.trim() && totalItems > 0 && (
        <div className="search-panel">
          {suggestions.length > 0 && (
            <>
              {remoteItems.length > 0 && (
                <div className="search-panel-head"><span>本地卡片</span></div>
              )}
              {suggestions.map((c, index) => (
                <div key={c.id}
                  className={`suggest-item${activeIndex === index ? ' active' : ''}`}
                  onMouseDown={() => go(c.link, 'local')}>
                  <img src={c.icon} alt="" />
                  <span className="suggest-label">{c.label}</span>
                  <span className="suggest-group">{c.group}</span>
                </div>
              ))}
            </>
          )}
          {remoteItems.length > 0 && (
            <>
              <div className="search-panel-head"><span>联想词</span><span>{engine.name}</span></div>
              {remoteItems.map((term, i) => {
                const index = suggestions.length + i;
                return (
                  <div key={`${term}-${i}`}
                    className={`suggest-item${activeIndex === index ? ' active' : ''}`}
                    onMouseDown={() => go(term)}>
                    <img src={engine.icon} alt="" />
                    <span className="suggest-label">{term}</span>
                    <span className="suggest-group">搜索</span>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
