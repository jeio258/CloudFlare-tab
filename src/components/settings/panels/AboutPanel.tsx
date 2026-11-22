// 关于 + 版本说明（对齐参考「版本说明」项）
import { Pane, Section, Hint, itemCard } from './ui';

export function AboutPanel() {
  return (
    <Pane>
      <div className="flex items-center gap-3">
        <img src="/favicon.ico" alt="logo" className="h-10 w-10" />
        <div>
          <div className="text-[13px] font-semibold fg">CloudFlare-tab</div>
          <div className="text-xs fg-muted">CloudFlare-tab 新标签页</div>
        </div>
      </div>
      <Hint>
        前端 React + Vite，后端 Cloudflare Pages Functions + D1。支持账号云同步、自定义导航卡片、挂件与后台管理。
      </Hint>
      <Section title="版本说明">
        <div className={`${itemCard} text-xs leading-5 fg-muted`}>
          <div>当前版本：v1.0.0（2026-09-27）</div>
          <div>· 桌面/移动双端自适应的导航起始页</div>
          <div>· 后端 Cloudflare Pages Functions + D1</div>
          <div>· 支持：卡片分组/批量调整、书签迁移、云同步、个性分享、挂件、简约模式、自由换位</div>
        </div>
      </Section>
      <Hint>© 2026 CloudFlare-tab · 由 Cloudflare Pages 提供支持</Hint>
    </Pane>
  );
}
