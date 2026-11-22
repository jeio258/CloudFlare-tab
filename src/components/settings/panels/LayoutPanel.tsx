// 排版布局：统一方格网格（默认模式）
import { Pane, Section, Hint } from './ui';

export function LayoutPanel() {
  return (
    <Pane>
      <Section
        title="卡片布局"
        desc="卡片布局已统一为方格模式：支持卡片大小调整（编辑弹窗）与行/列内拖拽换位。"
      >
        <Hint>拖到同行或同列的另一张卡片上即可交换位置。</Hint>
      </Section>
    </Pane>
  );
}
