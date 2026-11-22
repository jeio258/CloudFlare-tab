// 主界面：壁纸 / 背景色 / 挂件
import { useEffect, useState } from 'react';
import { Input, InputNumber, Select } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useSite } from '../../../store/site';
import { WALLPAPERS } from '../../home/wallpapers';
import { get } from '../../../api/request';
import { Pane, Section, Group, Row, Label, Hint, swatch, itemCard, focusRing, Toggle, GlassBtn } from './ui';

export function HomePanel() {
  const { settings, updateSettings } = useSite();
  return (
    <Pane>
      <Section title="背景模式">
        <Select
          value={settings.colorMode}
          onChange={(v) => updateSettings({ colorMode: v })}
          options={[
            { value: 'wallpaper', label: '壁纸' },
            { value: 'color', label: '纯色' },
            { value: 'gradient', label: '渐变' },
          ]}
          className="w-full"
        />
      </Section>
      {settings.colorMode === 'gradient' && (
        <Section title="双层渐变">
          <div className="flex items-center gap-2">
            <input type="color" value={settings.gradientFrom} onChange={(e) => updateSettings({ gradientFrom: e.target.value })} className={swatch} />
            <span className="text-[color:var(--fg-faint)]">→</span>
            <input type="color" value={settings.gradientTo} onChange={(e) => updateSettings({ gradientTo: e.target.value })} className={swatch} />
          </div>
        </Section>
      )}
      {settings.colorMode === 'wallpaper' ? (
        <Section title="壁纸">
          <div className="grid grid-cols-3 gap-2">
            {WALLPAPERS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => updateSettings({ wallpaper: w })}
                className={`relative h-16 overflow-hidden rounded-xl border-2 transition ${focusRing} ${
                  settings.wallpaper === w
                    ? 'border-[color:var(--accent)]'
                    : 'border-[color:var(--glass-border-soft)] hover:border-[color:var(--glass-border)]'
                }`}
              >
                <img src={w} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => updateSettings({ wallpaper: '' })}
              className={`flex h-16 items-center justify-center rounded-xl border-2 text-xs transition ${focusRing} ${
                settings.wallpaper === ''
                  ? 'border-[color:var(--accent)] fg'
                  : 'border-[color:var(--glass-border-soft)] fg-muted hover:border-[color:var(--glass-border)]'
              }`}
            >
              默认
            </button>
          </div>
          <div>
            <Label>壁纸地址（输入图片 URL 设置自定义壁纸）</Label>
            <Input
              value={/^https?:\/\//.test(settings.wallpaper) ? settings.wallpaper : ''}
              placeholder="https://…/wallpaper.jpg"
              onChange={(e) => updateSettings({ wallpaper: e.target.value.trim() })}
            />
          </div>
          <div>
            <Label>壁纸亮度</Label>
            <InputNumber
              min={0.5}
              max={1}
              step={0.05}
              value={settings.wallpaperDim}
              onChange={(v) => updateSettings({ wallpaperDim: Number(v ?? 0.8) })}
              className="w-full"
            />
          </div>
          <div>
            <Label>壁纸模糊度（{settings.wallpaperBlur}px）</Label>
            <InputNumber
              min={0}
              max={20}
              value={settings.wallpaperBlur}
              onChange={(v) => updateSettings({ wallpaperBlur: Number(v ?? 0) })}
              className="w-full"
            />
          </div>
          <Group>
            <Row label="幻灯片轮播壁纸">
              <Toggle checked={settings.wallpaperSlideshow} onChange={(v) => updateSettings({ wallpaperSlideshow: v })} />
            </Row>
          </Group>
          {settings.wallpaperSlideshow && (
            <>
              <div>
                <Label>轮播壁纸地址（每行一个）</Label>
                <Input.TextArea
                  rows={3}
                  value={settings.wallpaperUrls}
                  placeholder={'https://example.com/1.jpg\nhttps://example.com/2.jpg'}
                  onChange={(e) => updateSettings({ wallpaperUrls: e.target.value })}
                />
              </div>
              <div>
                <Label>轮播间隔（{settings.wallpaperInterval} 秒）</Label>
                <InputNumber min={5} max={3600} value={settings.wallpaperInterval} onChange={(v) => updateSettings({ wallpaperInterval: Number(v ?? 60) })} className="w-full" />
              </div>
            </>
          )}
        </Section>
      ) : (
        <Section title="背景色">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={settings.color}
              onChange={(e) => updateSettings({ color: e.target.value })}
              className={swatch}
            />
            <Input value={settings.color} onChange={(e) => updateSettings({ color: e.target.value })} />
          </div>
        </Section>
      )}
      <Group>
        <Row label="简约模式">
          <Toggle checked={settings.simpleMode} onChange={(v) => updateSettings({ simpleMode: v })} />
        </Row>
      </Group>
      <Section title="打开方式">
        <Select
          value={settings.openType}
          onChange={(v) => updateSettings({ openType: v })}
          options={[
            { value: 'newtab', label: '新标签页' },
            { value: 'new', label: '新窗口' },
            { value: 'self', label: '当前页' },
          ]}
          className="w-full"
        />
      </Section>
      <Group>
        <Row label="显示底部区域">
          <Toggle checked={settings.showBottomLinks} onChange={(v) => updateSettings({ showBottomLinks: v })} />
        </Row>
        {settings.showBottomLinks && (
          <div className="space-y-2 px-4 py-3">
            <Label>底部链接管理</Label>
            {(settings.bottomLinks || []).map((l, i) => (
              <div key={i} className={`${itemCard} space-y-2`}>
                <div className="flex items-center gap-2">
                  <Input
                    size="small"
                    value={l.name}
                    placeholder="链接名称（例如：京ICP备12345678号）"
                    onChange={(e) => {
                      const next = [...settings.bottomLinks];
                      next[i] = { ...l, name: e.target.value };
                      updateSettings({ bottomLinks: next });
                    }}
                  />
                  <GlassBtn
                    variant="danger"
                    className="w-8 !px-0"
                    onClick={() => updateSettings({ bottomLinks: settings.bottomLinks.filter((_, j) => j !== i) })}
                  >
                    <DeleteOutlined />
                  </GlassBtn>
                </div>
                <Input
                  size="small"
                  value={l.url}
                  placeholder="链接地址（例如：https://beian.miit.gov.cn）"
                  onChange={(e) => {
                    const next = [...settings.bottomLinks];
                    next[i] = { ...l, url: e.target.value };
                    updateSettings({ bottomLinks: next });
                  }}
                />
                <Input
                  size="small"
                  value={l.icon || ''}
                  placeholder="链接图标（例如：/images/beian.png，可选）"
                  onChange={(e) => {
                    const next = [...settings.bottomLinks];
                    next[i] = { ...l, icon: e.target.value };
                    updateSettings({ bottomLinks: next });
                  }}
                />
              </div>
            ))}
            <GlassBtn
              onClick={() => updateSettings({ bottomLinks: [...(settings.bottomLinks || []), { name: '', url: '' }] })}
            >
              <PlusOutlined />
              添加链接
            </GlassBtn>
          </div>
        )}
        <Row label="天气挂件">
          <Toggle checked={settings.showWeather} onChange={(v) => updateSettings({ showWeather: v })} />
        </Row>
        {settings.showWeather && (
          <div className="px-4 py-3">
            <WeatherCitySelect value={settings.weatherCity} onChange={(v) => updateSettings({ weatherCity: v })} />
          </div>
        )}
        <Row label="历史记录挂件">
          <Toggle checked={settings.showHistoryWidget} onChange={(v) => updateSettings({ showHistoryWidget: v })} />
        </Row>
        <Row label="伪装助手（F2 切换）">
          <Toggle checked={settings.disguiseEnabled} onChange={(v) => updateSettings({ disguiseEnabled: v })} />
        </Row>
        <Row label="实时热榜">
          <Toggle checked={settings.showHotEvents} onChange={(v) => updateSettings({ showHotEvents: v })} />
        </Row>
        <Row label="实时汇率">
          <Toggle checked={settings.showExchangeRate} onChange={(v) => updateSettings({ showExchangeRate: v })} />
        </Row>
        <Row label="每日一言（页脚）">
          <Toggle checked={settings.showYiyan} onChange={(v) => updateSettings({ showYiyan: v })} />
        </Row>
      </Group>
      <Section title="浏览器标签页">
        <div>
          <Label>标签页名称</Label>
          <Input
            value={settings.tabTitle}
            maxLength={60}
            placeholder="默认 CloudFlare-tab"
            onChange={(e) => updateSettings({ tabTitle: e.target.value })}
          />
        </div>
        <div>
          <Label>标签页图标（URL）</Label>
          <Input
            value={settings.tabIcon}
            placeholder="默认 /icons/logo.png"
            onChange={(e) => updateSettings({ tabIcon: e.target.value.trim() })}
          />
          <Hint className="mt-1.5">支持 http(s) 或站内路径；留空恢复默认。修改后即时生效并持久保存。</Hint>
        </div>
      </Section>
    </Pane>
  );
}

// 天气城市列表来自 /api/getCityList（A17），不在前端内置城市表
function WeatherCitySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [cities, setCities] = useState<{ label: string; value: string }[]>([]);
  useEffect(() => {
    (async () => {
      const resp = await get<{ label: string; value: string }[]>('/api/getCityList');
      if (resp.code === 200 && Array.isArray(resp.data)) setCities(resp.data);
    })();
  }, []);
  return (
    <div>
      <Label>天气城市</Label>
      <Select
        showSearch
        optionFilterProp="label"
        value={value}
        onChange={onChange}
        options={cities}
        className="w-full"
        placeholder="选择城市"
      />
    </div>
  );
}
