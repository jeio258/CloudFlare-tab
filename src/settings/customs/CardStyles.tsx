import { useApp } from '../../model/store';
import type { CardStyle } from '../../model/types';

const STYLES: Array<{ value: CardStyle; name: string; desc: string }> = [
  { value: 'style1', name: '图文卡片', desc: '图标 + 标题 + 两行描述 + 链接行' },
  { value: 'style2', name: '竖排卡片', desc: '居中排列，适合图片墙与移动端' },
  { value: 'style3', name: '导航方标', desc: '透明底，圆角原图图标 + 下方名称' },
];

/** 卡片风格三选一：三个等宽等高的选项卡，只切换布局，不改变卡片尺寸 */
export function CardStyles() {
  const current = useApp((s) => s.settings.layout.cardStyle);
  const patch = useApp((s) => s.patchSettings);
  return (
    <div className="style-picker" role="radiogroup" aria-label="卡片风格">
      {STYLES.map((s) => (
        <button
          key={s.value}
          type="button"
          role="radio"
          aria-checked={current === s.value}
          className={`style-option${current === s.value ? ' on' : ''}`}
          onClick={() => patch('layout', { cardStyle: s.value })}
        >
          <span className="style-pv">
            {s.value === 'style1' && (
              <span className="pv-card pv-h">
                <i className="pv-ic" />
                <span className="pv-meta"><b /><em /><u /></span>
              </span>
            )}
            {s.value === 'style2' && (
              <span className="pv-card pv-v">
                <i className="pv-ic" />
                <b /><em /><u />
              </span>
            )}
            {s.value === 'style3' && (
              <span className="pv-tile">
                <i className="pv-ic big" />
                <b />
              </span>
            )}
          </span>
          <span className="style-name">{s.name}</span>
          <span className="style-desc">{s.desc}</span>
          <span className="style-tick">✓</span>
        </button>
      ))}
    </div>
  );
}
