import { useEffect, useMemo, useState } from 'react';
import { Drawer, Input, InputNumber, Modal, Select, Slider, Switch } from 'antd';
import { AntdTheme } from '../ui/antdTheme';
import { useApp } from '../model/store';
import { SECTIONS } from './schema';
import type { Item } from './schema';
import { CUSTOMS } from './customs';
import type { Settings } from '../model/types';
import { useIsMobile } from '../lib/useMediaQuery';
import { effectiveTabIcon, effectiveTabTitle } from '../lib/branding';

/** 设置中心：全部内容由 schema 声明驱动，自定义面板由 CUSTOMS 注册表提供 */
export function SettingsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState('main');
  const [mobileView, setMobileView] = useState<'home' | 'section'>('home');
  const [query, setQuery] = useState('');
  const mobile = useIsMobile();
  const settings = useApp((s) => s.settings);
  const patch = useApp((s) => s.patchSettings);
  const section = SECTIONS.find((x) => x.key === tab) ?? SECTIONS[0];

  useEffect(() => {
    if (!open) {
      setMobileView('home');
      setQuery('');
    }
  }, [open]);

  const valueOf = (sec: keyof Settings, field: string) => (settings[sec] as unknown as Record<string, unknown>)[field];
  const setValue = (sec: keyof Settings, field: string, v: unknown) => patch(sec, { [field]: v } as never);

  const renderPane = (current: typeof section) => (
    <>
      {current.groups.map((g, gi) => {
        const customOnly = g.items.length === 1 && g.items[0].t === 'custom';
        const rows = g.items.map((it, i) => (
          <ItemRow
            key={i}
            item={it}
            value={it.t === 'custom' ? undefined : valueOf(it.sec, it.field)}
            onChange={(v) => { if (it.t !== 'custom') setValue(it.sec, it.field, v); }}
          />
        ));
        // 自定义面板自带标题与行结构，不再套设置分组容器
        if (customOnly) return <div key={gi} className="settings-custom">{rows}</div>;
        return (
          <div key={gi}>
            {g.title && <h4>{g.title}</h4>}
            <div className="settings-group">{rows}</div>
          </div>
        );
      })}
    </>
  );

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SECTIONS;
    return SECTIONS.filter((sec) => {
      const texts = [sec.label, ...sec.groups.flatMap((g) => [
        ...(g.title ? [g.title] : []),
        ...g.items.map((it) => it.label),
      ])];
      return texts.join(' ').toLowerCase().includes(q);
    });
  }, [query]);

  const desktopBody = (
    <div className="settings-body">
      <div className="settings-nav">
        {SECTIONS.map((x) => (
          <div key={x.key} className={`item ${tab === x.key ? 'active' : ''}`} onClick={() => setTab(x.key)}>{x.label}</div>
        ))}
      </div>
      <div className="settings-pane">
        {renderPane(section)}
      </div>
    </div>
  );

  const mobileHome = (
    <div className="settings-mobile-home">
      <label className="settings-mobile-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={query}
          placeholder="搜索设置项"
          aria-label="搜索设置项"
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="settings-mobile-grid">
        {filteredSections.map((sec) => (
          <button
            key={sec.key}
            type="button"
            className="settings-mobile-tile"
            onClick={() => { setTab(sec.key); setMobileView('section'); }}
          >
            <span className="settings-mobile-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d={SECTION_ICON_PATHS[sec.key] ?? 'M4 6h16M4 12h16M4 18h16'} />
              </svg>
            </span>
            <span className="settings-mobile-tile-copy">
              <b>{sec.label}</b>
              <small>{SECTION_DESCRIPTIONS[sec.key] ?? ''}</small>
            </span>
          </button>
        ))}
      </div>
      {filteredSections.length === 0 && <div className="settings-mobile-empty">没有匹配的设置项</div>}
      <div className="settings-mobile-foot">共 {SECTIONS.length} 个设置分区 · 点击进入详情</div>
    </div>
  );

  const mobileBody = (
    <div className="settings-mobile">
      <div className="settings-mobile-head">
        {mobileView === 'section' ? (
          <button type="button" className="settings-mobile-back" onClick={() => setMobileView('home')} aria-label="返回设置">‹</button>
        ) : <span className="settings-mobile-head-gap" />}
        <h2>{mobileView === 'section' ? section.label : '设置'}</h2>
        <button type="button" className="settings-mobile-close" onClick={onClose} aria-label="关闭设置">✕</button>
      </div>
      {mobileView === 'home' ? mobileHome : <div className="settings-mobile-pane">{renderPane(section)}</div>}
    </div>
  );

  const body = mobile ? mobileBody : desktopBody;

  if (settings.open.panel === 'modal') {
    return (
      <AntdTheme>
        <Modal
          className="settings-modal"
          title="设置"
          width={860}
          open={open}
          forceRender
          onCancel={onClose}
          footer={null}
          destroyOnHidden
        >
          {body}
        </Modal>
      </AntdTheme>
    );
  }

  return (
    <AntdTheme>
      <Drawer
        rootClassName="settings-drawer-root"
        className="settings-drawer"
        title="设置"
        placement="right"
        width={860}
        open={open}
        forceRender
        onClose={onClose}
      >
        {body}
      </Drawer>
    </AntdTheme>
  );
}

const SECTION_DESCRIPTIONS: Record<string, string> = {
  main: '卡片风格 / 透明度',
  clock: '时钟 / 日期 / 农历',
  search: '宽度 / 联想 / 引擎',
  wallpaper: '图片 / 渐变 / 纯色',
  layout: '前景色 / 显隐',
  open: '内网 / 网络环境',
  simple: '启动模式 / 隐藏',
  drag: '拖拽区域 / 坐标',
  dock: '尺寸 / 间距 / 底部',
  more: '描述 / 名称滚动',
  engines: '增删 / 排序',
  groups: '重命名 / 排序',
  migrate: '书签 / JSON / 旧版',
  reset: '恢复默认',
  share: '分享码 / 开关',
  version: '项目信息与仓库',
};

const SECTION_ICON_PATHS: Record<string, string> = {
  main: 'M3 4h18v13H3zM8 21h8M12 17v4',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-3.5-3.5',
  wallpaper: 'M4 4h16v16H4zM8.5 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM21 15l-5-4.5L7 20',
  layout: 'M3 4h18v16H3zM3 10h18M9 10v10',
  open: 'M7 17 17 7M9 7h8v8',
  simple: 'M4 4h16v16H4zM8 12h8',
  drag: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  dock: 'M3 4h18v16H3zM3 15h18',
  more: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4',
  engines: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3.5 12h17M12 3.5c2.5 2.4 3.8 5.3 3.8 8.5s-1.3 6.1-3.8 8.5c-2.5-2.4-3.8-5.3-3.8-8.5S9.5 5.9 12 3.5Z',
  groups: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  migrate: 'M12 3v11M8 10l4 4 4-4M4 17v3h16v-3',
  reset: 'M4 10a8 8 0 1 1 2.3 7.2M4 5v5h5',
  share: 'M6 14a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM17 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM17 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.2 10.9l6.6-3.8M8.2 13.1l6.6 3.8',
  version: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5M12 8h.01',
};

function ItemRow({ item, value, onChange }: { item: Item; value: unknown; onChange: (v: unknown) => void }) {
  if (item.t === 'custom') {
    const Comp = CUSTOMS[item.kind];
    return Comp ? <Comp /> : null;
  }

  const control = (() => {
    switch (item.t) {
      case 'switch':
        return <Switch checked={Boolean(value)} onChange={onChange} />;
      case 'number':
        return <InputNumber value={Number(value)} min={item.min} max={item.max} step={item.step} addonAfter={item.unit} onChange={(v) => onChange(v ?? 0)} style={{ width: 130 }} />;
      case 'slider':
        return <Slider style={{ width: 200 }} min={item.min} max={item.max} step={item.step} value={Number(value)} onChange={onChange} />;
      case 'select':
        return <Select style={{ width: 160 }} value={String(value)} options={item.options} onChange={onChange} />;
      case 'input':
        return <Input style={{ width: 260 }} value={String(value ?? '')} placeholder={item.field === 'tabTitle' ? effectiveTabTitle() : item.field === 'tabIcon' ? effectiveTabIcon() : undefined} onChange={(e) => onChange(e.target.value)} />;
    }
  })();

  return (
    <div className="row">
      <div>
        <div className="label">{item.label}</div>
        {'hint' in item && item.hint && <div className="hint">{item.hint}</div>}
      </div>
      {control}
    </div>
  );
}
