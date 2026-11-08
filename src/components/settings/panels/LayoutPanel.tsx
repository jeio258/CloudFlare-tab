// 排版布局：统一方格网格（默认模式）
import { Pane, Hint } from './ui';

export function LayoutPanel() {
  return (
    <Pane>
      <div className="text-[13px] leading-6 fg">卡片布局已统一为方格模式：支持卡片大小调整（编辑弹窗）与行/列内拖拽换位。</div>
      <Hint>拖到同行或同列的另一张卡片上即可交换位置。</Hint>
    </Pane>
  );
}
