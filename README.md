# Campus Life 3.1 · 我的大学

大学生个人生活管理 PWA：课程表、日程、待办、社团、考试、目标，外加 3.1 新增的「今天吃什么」。

原生 HTML + CSS + JavaScript 单文件应用，**零运行时依赖、无框架、无打包器**（Node 只用于把源码分段拼成一个 `index.html`）。
数据全部存在浏览器本地（IndexedDB + localStorage），不需要账号、不需要后端。

- 当前版本：3.1.0
- 构建产物：`dist/index.html`，453,047 字节
- 部署方式：Cloudflare Pages（静态），构建命令 `npm run build`，输出目录 `dist`

---

## 1. 目录

```
.
├─ src/                     # 权威源码，按构建顺序分段，最终拼成一个 <script>
│  ├─ 01_head.html          # <head>、全部 CSS、启动动画舞台、页面外壳
│  ├─ 02_i18n.js            # 国际化、图标、基础工具
│  ├─ 03_state.js           # 状态、存储、学期与课程进度引擎
│  ├─ 04_shell.js           # 主题、路由、弹层、表单组件
│  ├─ 05_home.js            # 首页
│  ├─ 06_courses.js         # 课程列表、详情、上课记录、调课
│  ├─ 07_schedule_todos.js  # 日程、待办、社团、考试、目标
│  ├─ 08_me.js              # 我的、设置、关于
│  ├─ 09_import.js          # CSV / XLSX / 图片 OCR 导入
│  ├─ 09a_food_db.js        # 「今天吃什么」公共美食库（310 道）
│  ├─ 09b_food.js           # 「今天吃什么」存储 / 算法 / 页面 / 动作
│  └─ 10_boot.js            # 备份恢复、动作分发、PWA、启动控制
├─ scripts/
│  ├─ build.mjs             # 拼接 src → dist（同时复制 manifest、sw、图标）
│  ├─ check.mjs             # 课程/清单完整性自检
│  └─ serve.mjs             # 零依赖本地服务器（默认 4173）
├─ legacy/sw.js             # Service Worker 源文件，构建时复制为 dist/sw.js
├─ public/manifest.json     # PWA 清单（相对路径，适配任意域名）
├─ assets/                  # 192 / 512 / maskable / apple-touch 图标
├─ dist/                    # 构建结果，可直接静态托管
├─ data/                    # 旧快照导出（见第 5 节，仅供参考）
├─ docs/                    # 数据模型、技术栈、源码映射等文档
├─ platform/                # 豆包平台时期的清单存档，独立部署不需要
├─ CLOUDFLARE_DEPLOY.md     # Cloudflare Pages 部署细节
└─ GITHUB_SETUP.md          # 推到 GitHub 的步骤
```

## 2. 本地运行

需要 Node.js 18 或更新版本，**不需要 `npm install`**（没有任何依赖）。

```bash
npm run build     # 重新生成 dist/index.html、manifest.json、sw.js、图标
npm run check     # 自检：38 条课程 / 15 个课程名 / 6 个节次 / 无外部域名依赖 / SW 回退有效
npm run serve     # http://localhost:4173/
```

改代码请改 `src/`，不要直接编辑 `dist/index.html`。

构建是确定性的：同样的 `src/` 一定产出同样的 `dist/index.html`（源码是纯文本拼接，没有时间戳、没有随机量）。

## 3. 部署到 Cloudflare Pages

```
Framework preset      : None
Build command         : npm run build
Build output directory: dist
Root directory        : /
```

连上 GitHub 仓库后每次 push 自动构建，一分钟左右上线。详见 `CLOUDFLARE_DEPLOY.md`。

## 4. 版本 3.1 的主要变化

| 模块 | 内容 |
|---|---|
| 今天吃什么（新） | 底部导航第 2 个 Tab。首次引导选地区/过敏原/不喜欢；首页三张美食卡片、换一批、帮我直接决定、今日口味；详情页、我的画像、饮食记录、个人美食库、设置 |
| 美食库 | 310 道真实菜品（全国常见 120 / 各地特色 130 / 日常大众 60），按城市→省份匹配地方菜，不写死任何默认省市 |
| 推荐引擎 | 过敏硬过滤（含「配料未知」一律跳过）、不喜欢软偏好、餐次匹配、当天去重 + 7 天冷却、候选不足可分级放宽（永不放宽过敏）、长期 70/30 偏好探索倾向 |
| 启动动画 | 原生 CSS + SVG 内联：蓝色渐变、白色展开书本、黄色太阳、光环、星光、CAMPUS LIFE 文字，约 2.3 秒，只用 transform/opacity，支持 prefers-reduced-motion |
| 启动速度 | Service Worker 导航改缓存优先 + 后台更新，冷启动不再等整份 HTML 下载 |
| 学期 | 默认 2026 秋季学期，2026-08-31 开学，20 周；每天 6 节大课 |
| 其他 | 课程表导入支持粘贴文本、关于页署名 |

## 5. 数据

应用内存储：

| 键 | 说明 |
|---|---|
| IndexedDB `campus-life-db` | 主数据（课程、学期、待办、日程、社团、考试、目标……） |
| IndexedDB `campus-life-food-db` | 「今天吃什么」的个人数据，与主库完全隔离 |
| localStorage `campus-life-state-v1` | 主库不可用时的回退 |
| localStorage `campus-life-food-v1` | 美食库不可用时的回退 |

`data/` 里的三个 JSON 是 **2026-12-03 的旧快照**（学期为 18 周、社团里还有春晖行动协会），只作历史参考：

- `data/full-backup.json` —— 可在「我的 → 数据 → 恢复备份」里导入的完整备份
- `data/courses.json` / `data/user-data.json` —— 同一份快照的拆分版本，便于查看

新装应用**不需要**导入它们：默认学期就是 2026 秋季 8-31 开学 20 周。恢复旧备份会把 18 周和旧社团带回来，恢复后可在学期设置里改。

浏览器存储按域名隔离，换域名后旧数据不会自动跟随，必须靠备份文件迁移。

## 6. 不要做的事

- 不要把 `dist/index.html` 当源码改，改 `src/` 再 build。
- 不要用 `platform/manifest.doubao.json` 覆盖 `public/manifest.json`。
- 不要在 `data/full-backup.json` 还在用的时候删掉它。
- 不要改 Service Worker 的 `CACHE_VERSION` 之外还改缓存策略——改了版本号，已安装的 PWA 才会拉新。
