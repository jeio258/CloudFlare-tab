// 简约模式：极简视图（对齐参考 simpleMode 分组，砍无契约依赖的动画/独立壁纸项）
import { Input, InputNumber } from 'antd';
import { useSite } from '../../../store/site';
import { Pane, Section, Group, Row, Label, Hint, swatch, Toggle } from './ui';

// 简约文本默认色：仅作为开启开关时的初始值，之后由用户自选
const DEFAULT_SIMPLE_TEXT_COLOR = '#333333';

export function SimpleModePanel() {
  const { settings, updateSettings } = useSite();
  const s = settings;
  const rm = s.simpleRemoveHeader;
  return (
    <Pane>
      <Group>
        <Row label="进入简约模式">
          <Toggle checked={s.simpleMode} onChange={(v) => updateSettings({ simpleMode: v })} />
        </Row>
      </Group>
      <Section title="布局更新">
        <Group>
          <Row label="移除顶部（时间搜索均禁用）">
            <Toggle checked={rm} onChange={(v) => updateSettings({ simpleRemoveHeader: v })} />
          </Row>
          <Row label="更新字体颜色">
            <input type="color" value={s.simpleFont || DEFAULT_SIMPLE_TEXT_COLOR} disabled={!s.simpleFont} onChange={(e) => updateSettings({ simpleFont: e.target.value })} className={swatch} />
            <Toggle checked={!!s.simpleFont} onChange={(v) => updateSettings({ simpleFont: v ? DEFAULT_SIMPLE_TEXT_COLOR : '' })} />
          </Row>
        </Group>
      </Section>
      {rm && (
        <Section title="移除顶部后显示文本">
          <Input.TextArea
            value={s.simpleText}
            maxLength={50}
            placeholder="在此输入您想显示的文本"
            onChange={(e) => updateSettings({ simpleText: e.target.value })}
          />
          <Group>
            <Row label="点击文本退出简约模式">
              <Toggle checked={s.simpleExitByText} onChange={(v) => updateSettings({ simpleExitByText: v })} />
            </Row>
          </Group>
          <div>
            <Label>文本高度（{s.simpleTextHeight}px）</Label>
            <InputNumber min={36} max={144} value={s.simpleTextHeight} onChange={(v) => updateSettings({ simpleTextHeight: Number(v ?? 72) })} className="w-full" />
          </div>
          <Group>
            <Row label="简约模式改变文字颜色">
              <Toggle checked={s.simpleChangeColor} onChange={(v) => updateSettings({ simpleChangeColor: v })} />
            </Row>
          </Group>
          {s.simpleChangeColor && (
            <div>
              <Label>简约模式文字颜色</Label>
              <div className="flex items-center gap-2">
                <input type="color" value={s.simpleTextColor} onChange={(e) => updateSettings({ simpleTextColor: e.target.value })} className={swatch} />
                <span className="text-xs fg-faint">{s.simpleTextColor}</span>
              </div>
            </div>
          )}
        </Section>
      )}
      <Hint>简约模式壁纸与主壁纸共用，可在「主界面」面板配置。</Hint>
    </Pane>
  );
}
