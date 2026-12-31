# 临渊羡鱼 · 新标签页 Chrome 扩展

将 Chrome / Edge 新标签页替换为「临渊羡鱼」导航页，支持自定义站点地址（云端 Pages 或自建 Workers / Docker）。

## 安装

1. 打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
2. 打开右上角「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择本目录（包含 `manifest.json` 的文件夹）。
4. 新建标签页即可进入导航页；点击工具栏扩展图标可打开设置或导航页。

也可以使用打包好的 `cloudflare-tab-chrome.zip` 解压后加载。

## 说明

- 默认站点：`https://cloudflare-tab.pages.dev/`
- 自建站点：在扩展「选项」中填写自己的站点根地址，例如 `https://tab.example.com/`
- 权限：仅 `storage`（保存站点地址），不读取浏览历史、书签或页面内容。
- 新标签页加载期间会显示与站点一致的壁纸 + 时钟骨架，再跳转到导航页。

## 打包

在项目根目录执行：

```bash
npm run build:extension
```

生成 `public/downloads/cloudflare-tab-chrome.zip` 与 `public/downloads/cloudflare-tab-extension.json`。
