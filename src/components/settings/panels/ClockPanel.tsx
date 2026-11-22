// 时间日期（对齐参考 clockAndDate 注册表）
import { Input, InputNumber, Select } from 'antd';
import { useSite } from '../../../store/site';
import { Pane, Section, Group, Row, Label, Toggle, itemCard } from './ui';

export function ClockPanel() {
  const { settings, updateSettings } = useSite();
  const s = settings;
  return (
    <Pane>
      <Section title="时钟">
        <Group>
          <Row label="时钟开关">
            <Toggle checked={s.showClock} onChange={(v) => updateSettings({ showClock: v })} />
          </Row>
          <Row label="时间格式（24 小时制）">
            <Toggle checked={s.clock24h} onChange={(v) => updateSettings({ clock24h: v })} />
          </Row>
          <Row label="秒钟">
            <Toggle checked={s.clockSeconds} onChange={(v) => updateSettings({ clockSeconds: v })} />
          </Row>
        </Group>
        <div>
          <Label>时间高度（{s.clockHeight}px）</Label>
          <InputNumber min={20} max={120} value={s.clockHeight} onChange={(v) => updateSettings({ clockHeight: Number(v ?? 56) })} className="w-full" />
        </div>
      </Section>
      <Section title="日期">
        <Group>
          <Row label="日期开关">
            <Toggle checked={s.showDate} onChange={(v) => updateSettings({ showDate: v })} />
          </Row>
        </Group>
        {s.showDate && (
          <Section title="日期显示">
            <div className="space-y-2">
              <div className="text-xs fg-muted">阳历</div>
              <div className="grid grid-cols-3 gap-2">
                {([['dateYear', '年'], ['dateMonth', '月'], ['dateDay', '日']] as const).map(([k, label]) => (
                  <div key={k} className={`${itemCard} flex items-center justify-between gap-1 !px-2`}>
                    <span className="min-w-0 text-[11px] leading-tight fg">阳历{label}</span>
                    <Toggle checked={s[k]} onChange={(v) => updateSettings({ [k]: v })} />
                  </div>
                ))}
              </div>
            </div>
            <Group>
              <Row label="星期/周">
                <Toggle checked={s.showWeek} onChange={(v) => updateSettings({ showWeek: v })} />
              </Row>
            </Group>
            <div className="space-y-2">
              <div className="text-xs fg-muted">农历</div>
              <div className="grid grid-cols-3 gap-2">
                {([['lunarYear', '年'], ['lunarMonth', '月'], ['lunarDay', '日']] as const).map(([k, label]) => (
                  <div key={k} className={`${itemCard} flex items-center justify-between gap-1 !px-2`}>
                    <span className="min-w-0 text-[11px] leading-tight fg">农历{label}</span>
                    <Toggle checked={s[k]} onChange={(v) => updateSettings({ [k]: v })} />
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}
      </Section>
      <Section title="外观">
        <Group>
          <Row label="时间日期阴影">
            <Toggle checked={s.clockShadow} onChange={(v) => updateSettings({ clockShadow: v })} />
          </Row>
        </Group>
        <div>
          <Label>时间日期透明度（{s.clockOpacity}）</Label>
          <InputNumber min={0.1} max={1} step={0.1} value={s.clockOpacity} onChange={(v) => updateSettings({ clockOpacity: Number(v ?? 1) })} className="w-full" />
        </div>
      </Section>
      <Section title="时间日期对齐方式">
        <Select
          value={s.clockAlign}
          onChange={(v) => updateSettings({ clockAlign: v })}
          options={[
            { value: 'left', label: '左对齐' },
            { value: 'center', label: '居中' },
            { value: 'right', label: '右对齐' },
          ]}
          className="w-full"
        />
      </Section>
      <Section title="时钟日期替换">
        <Select
          value={s.clockReplace}
          onChange={(v) => updateSettings({ clockReplace: v })}
          options={[
            { value: 'none', label: '不替换' },
            { value: 'text', label: '自定义文本' },
            { value: 'image', label: '图片 logo' },
            { value: 'html', label: '自定义 HTML' },
          ]}
          className="w-full"
        />
        {s.clockReplace === 'text' && (
          <>
            <div>
              <Label>主文本内容</Label>
              <Input value={s.clockMainText} onChange={(e) => updateSettings({ clockMainText: e.target.value })} placeholder="主文本内容" />
            </div>
            <Group>
              <Row label="主文本加粗">
                <Toggle checked={s.clockMainBold} onChange={(v) => updateSettings({ clockMainBold: v })} />
              </Row>
            </Group>
            <div>
              <Label>主文本高度（{s.clockMainHeight}px）</Label>
              <InputNumber min={12} max={160} value={s.clockMainHeight} onChange={(v) => updateSettings({ clockMainHeight: Number(v ?? 56) })} className="w-full" />
            </div>
            <Group>
              <Row label="副文本开关">
                <Toggle checked={s.clockSubOn} onChange={(v) => updateSettings({ clockSubOn: v })} />
              </Row>
            </Group>
            {s.clockSubOn && (
              <>
                <div>
                  <Label>副文本内容</Label>
                  <Input value={s.clockSubText} onChange={(e) => updateSettings({ clockSubText: e.target.value })} placeholder="副文本内容" />
                </div>
                <div>
                  <Label>副文本高度（{s.clockSubHeight}px）</Label>
                  <InputNumber min={10} max={80} value={s.clockSubHeight} onChange={(v) => updateSettings({ clockSubHeight: Number(v ?? 20) })} className="w-full" />
                </div>
              </>
            )}
          </>
        )}
        {s.clockReplace === 'image' && (
          <>
            <div>
              <Label>图片地址</Label>
              <Input value={s.clockImage} onChange={(e) => updateSettings({ clockImage: e.target.value })} placeholder="图片地址" />
            </div>
            <div>
              <Label>图片高度（{s.clockImageHeight}px）</Label>
              <InputNumber min={20} max={300} value={s.clockImageHeight} onChange={(v) => updateSettings({ clockImageHeight: Number(v ?? 80) })} className="w-full" />
            </div>
          </>
        )}
        {s.clockReplace === 'html' && (
          <div>
            <Label>自定义 HTML</Label>
            <Input.TextArea value={s.clockHtml} maxLength={2000} rows={4} onChange={(e) => updateSettings({ clockHtml: e.target.value })} placeholder="自定义 HTML 内容" />
          </div>
        )}
      </Section>
    </Pane>
  );
}
