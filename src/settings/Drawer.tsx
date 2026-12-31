import { useState } from 'react';
import { Drawer, Input, InputNumber, Modal, Select, Slider, Switch } from 'antd';
import { AntdTheme } from '../ui/antdTheme';
import { useApp } from '../model/store';
import { SECTIONS } from './schema';
import type { Item } from './schema';
import { CUSTOMS } from './customs';
import type { Settings } from '../model/types';

/** 设置中心：全部内容由 schema 声明驱动，自定义面板由 CUSTOMS 注册表提供 */
export function SettingsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState('main');
  const settings = useApp((s) => s.settings);
  const patch = useApp((s) => s.patchSettings);
  const section = SECTIONS.find((x) => x.key === tab) ?? SECTIONS[0];

  const valueOf = (sec: keyof Settings, field: string) => (settings[sec] as unknown as Record<string, unknown>)[field];
  const setValue = (sec: keyof Settings, field: string, v: unknown) => patch(sec, { [field]: v } as never);

  const body = (
    <div className="settings-body">
      <div className="settings-nav">
        {SECTIONS.map((x) => (
          <div key={x.key} className={`item ${tab === x.key ? 'active' : ''}`} onClick={() => setTab(x.key)}>{x.label}</div>
        ))}
      </div>
      <div className="settings-pane">
        {section.groups.map((g, gi) => {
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
      </div>
    </div>
  );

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
      <Drawer className="settings-drawer" title="设置" placement="right" width={860} open={open} forceRender onClose={onClose}>
        {body}
      </Drawer>
    </AntdTheme>
  );
}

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
        return <Input style={{ width: 260 }} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />;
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
