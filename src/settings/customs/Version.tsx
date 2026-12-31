export function Version() {
  return (
    <>
      <h4>关于</h4>
      <div className="settings-group">
        <div className="row">
          <div>
            <div className="label">StartTab v1.0.0</div>
            <div className="hint">个人新标签页应用，提供时钟、搜索、卡片分组、小组件、壁纸、账号同步与控制台。</div>
          </div>
        </div>
        <div className="row">
          <div className="label">作者</div>
          <div className="hint">jeio258</div>
        </div>
        <div className="row">
          <div className="label">项目仓库</div>
          <a className="link-btn" href="https://github.com/jeio258/CloudFlare-tab" target="_blank" rel="noreferrer">jeio258/CloudFlare-tab</a>
        </div>
      </div>
      <div className="hint" style={{ marginTop: 8 }}>前端使用 React、Vite 与 TypeScript；服务端运行在 Cloudflare Workers / Pages 与 D1 上，也支持 Docker 部署。</div>
    </>
  );
}
