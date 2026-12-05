import { useState } from 'react';
import { Drawer, Input, InputNumber, Modal, Select, Slider, Switch } from 'antd';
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
        {section.groups.map((g, gi) => (
          <div key={gi}>
            {g.title && <h4>{g.title}</h4>}
            {g.items.map((it, i) => (
              <ItemRow
                key={i}
                item={it}
                value={it.t === 'custom' ? undefined : valueOf(it.sec, it.field)}
                onChange={(v) => { if (it.t !== 'custom') setValue(it.sec, it.field, v); }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );

  if (settings.open.panel === 'modal') {
    return (
      <Modal
        className="settings-modal"
        title="设置"
        width={880}
        open={open}
        forceRender
        onCancel={onClose}
        footer={null}
        destroyOnHidden
      >
        {body}
      </Modal>
    );
  }

  return (
    <Drawer className="settings-drawer" title="设置" placement="right" width={760} open={open} forceRender onClose={onClose}>
      {body}
    </Drawer>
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
