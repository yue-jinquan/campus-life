# 技术栈与版本

## 应用

| 项目 | 当前 |
| --- | --- |
| 应用名 | 我的大学 Campus Life |
| 应用版本 | v1.2 |
| 架构 | 原生单文件 HTML + hash 路由 SPA |
| 框架 | 无 React / Vue / Svelte / Angular |
| 语言 | HTML5、CSS3、原生 JavaScript（ES2018+） |
| 类型系统 | 无 TypeScript |
| 组件体系 | 无组件库；页面由模板字符串 + 原生 DOM 渲染 |
| 样式 | 单个 `<style>` 内 CSS 变量、八套主题、深色模式、响应式 |
| 图标 | 内联 SVG 路径 + PNG 应用图标 |

## 浏览器存储

| 能力 | 用法 |
| --- | --- |
| IndexedDB | `campus-life-db` / `kv` / `state`，主存储 |
| localStorage | `campus-life-state-v1`，兜底存储 |
| Blob / FileReader | JSON 备份导出与恢复 |
| Notification API | 应用打开时的本地提醒，无后台推送 |

## PWA

| 项目 | 当前 |
| --- | --- |
| Web App Manifest | 有，`public/manifest.json` |
| 安装 | Android Chrome 108+ 可从菜单安装为独立窗口 |
| Service Worker | `legacy/sw.js`；构建时复制到 `dist/sw.js`，页面启动时尝试注册 |
| 离线缓存 | 豆包线上因 SW 被 302 重定向而不可用；独立 HTTPS 静态部署可用 |
| 主题色 | `#F2F6FD` |
| 图标 | 192、512、512 maskable、180 apple-touch |

## 外部运行时依赖

| 依赖 | 版本 | 用途 | 引入方式 |
| --- | --- | --- | --- |
| Tesseract.js | 5.1.1 | 图片课表 OCR | 首次识别时从 jsDelivr 动态加载 `tesseract.min.js` |
| 系统字体 | 浏览器内置 | UI 字体 | `-apple-system`、PingFang SC、Noto Sans SC、Microsoft YaHei 等 fallback |
| 其他 JS/CSS 库 | 无 | — | — |

没有 npm 运行时依赖，也没有打包器依赖。

## 导入能力

| 格式 | 实现 |
| --- | --- |
| CSV | 原生 `FileReader` + 自写 CSV 解析 |
| XLSX | 原生 `DecompressionStream('deflate-raw')` 解压 + 自写 OOXML 解析；要求 Chrome / Edge / Safari 16.4+ |
| 图片课表 | Tesseract.js 5.1.1 + 人工确认后写入 |

## 构建环境

| 项目 | 要求 |
| --- | --- |
| Node.js | >= 18（当前验证环境 Node 22） |
| npm | 仅用于执行 scripts；无需安装依赖 |
| 构建命令 | `npm run build` |
| 构建产物 | `dist/index.html` + `manifest.json` + `sw.js` + 4 个图标 |
| 本地服务 | `npm run serve`，零依赖 Node HTTP server，默认 4173 |
| 校验 | `npm run check` |

## 浏览器兼容

| 功能 | 要求 |
| --- | --- |
| 基础应用 | 现代 Chrome / Edge / Safari / Firefox |
| XLSX 导入 | 支持 `DecompressionStream` 的浏览器（Chrome / Edge / Safari 16.4+） |
| PWA 安装 | Android Chrome 108+ |
| 离线 | 豆包线上不支持；独立 HTTPS 部署的 `dist/` 已含 `sw.js`，可自动注册 |
