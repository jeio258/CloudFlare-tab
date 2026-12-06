import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../model/store';
import { readJson, writeJson } from '../lib/storage';

const HISTORY_KEY = 'search-history';
const HISTORY_LIMIT = 10;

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
  const engine = engines[engineIdx] ?? engines[0] ?? { key: 'baidu', name: '百度', url: 'https://www.baidu.com/s?wd=', icon: '/baidu2.svg' };

  const allCards = useMemo(() => groups.flatMap((g) => g.cards.map((c) => ({ ...c, group: g.name }))), [groups]);
  const suggestions = useMemo<Array<{ id: string; label: string; description: string; link: string; icon: string; group: string }>>(() => {
    const q = value.trim().toLowerCase();
    if (!q || !search.suggest) return [];
    return allCards.filter((c) => c.label.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)).slice(0, 6);
  }, [value, allCards, search.suggest]);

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
    if (kind === 'local') {
      window.open(q, open.resultTarget === 'blank' ? '_blank' : '_self');
      return;
    }
    const isUrl = /^(https?:\/\/)/i.test(q) || /^[\w-]+(\.[\w-]+)+(\/|$)/.test(q);
    const url = isUrl ? (q.startsWith('http') ? q : `https://${q}`) : engineUrl(engine.url, q);
    window.open(url, search.openInNewTab ? '_blank' : '_self');
  };

  /** 附加搜索：当前关键词同时提交到全部引擎 */
  const goAllEngines = () => {
    const q = value.trim();
    if (!q) return;
    pushHistory(q);
    engines.forEach((e) => window.open(engineUrl(e.url, q), '_blank', 'noopener,noreferrer'));
  };

  if (!search.show) return null;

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
            <>
              <div style={{ position: 'absolute', top: 44, left: 0, zIndex: 40, background: 'var(--panel-bg)', color: 'var(--panel-fg)', borderRadius: 8, boxShadow: '0 8px 24px rgb(0 0 0 / 16%)', padding: 4, minWidth: 132 }}>
                {engines.map((e) => (
                  <div key={e.key}
                    onClick={() => { patchSettings('search', { engine: e.key }); setEngineMenu(false); }}
                    onMouseEnter={(ev) => { if (e.key !== engine.key) (ev.currentTarget as HTMLElement).style.background = 'var(--panel-hover)'; }}
                    onMouseLeave={(ev) => { if (e.key !== engine.key) (ev.currentTarget as HTMLElement).style.background = 'transparent'; }}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 6, fontSize: 13, cursor: 'pointer', color: 'var(--panel-fg)', background: e.key === engine.key ? 'rgba(22,119,255,.08)' : 'transparent' }}>
                    <img src={e.icon} alt="" style={{ width: 16, height: 16 }} />
                    <span>{e.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        <input
          
          value={value}
          placeholder={search.placeholder}
          onChange={(e) => { setValue(e.target.value); setOpenPanel(true); }}
          onFocus={() => setOpenPanel(true)}
          onBlur={() => window.setTimeout(() => setOpenPanel(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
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

      {openPanel && suggestions.length > 0 && (
        <div className="search-panel">
          {suggestions.map((c) => (
            <div key={c.id}
              className="suggest-item"
              onMouseDown={() => go(c.link, 'local')}>
              <img src={c.icon} alt="" />
              <span className="suggest-label">{c.label}</span>
              <span className="suggest-group">{c.group}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
