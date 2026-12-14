# 源码分段与页面模块对照

第二代没有独立 `.css`、`.ts`、`.tsx` 或组件目录。全部样式在 `01_head.html`，全部脚本按功能拆成 02–10，构建时按文件名顺序拼接。

| 分段 | 章节 | 主要内容 | 对应界面 / 功能 |
| --- | --- | --- | --- |
| `01_head.html` | — | `<!DOCTYPE>`、head、PWA meta、全部 CSS、页面外壳、tabbar 骨架 | 全局视觉、底部导航、响应式、深色变量 |
| `02_i18n.js` | 1–4 | 中英文字符串、八套主题与课程配色、SVG 图标、日期/周次/节次工具 | 语言切换、主题、图标、公共计算 |
| `03_state.js` | 5–8 | 默认节次/状态、normalizeState、IndexedDB + localStorage、课程进度引擎、示例数据 | 数据模型、持久化、首页进度与单课进度 |
| `04_shell.js` | 9–11 | 主题应用、hash 路由、tabbar、页面头、弹层、Toast、确认框、表单基础件 | 全局骨架与交互基础 |
| `05_home.js` | 12 | 首页问候、倒计时、今日课程、课程进度、今日待办、重点事项 | 首页 |
| `06_courses.js` | 13–16 | 课程表网格/列表、课程详情、单课进度、上课记录、停课/调课/补课、学期、节次、分类 | 课程、学期设置、课程时间、分类 |
| `07_schedule_todos.js` | 17–21 | 月/日日程、待办、社团与活动、考试、目标 | 日程、待办、社团、考试、目标 |
| `08_me.js` | 22–27 | 个人资料、主题中心、语言、通知、数据管理、关于/帮助 | 我的 |
| `09_import.js` | 28 | CSV/XLSX 解析、表头映射、节次/周次/单双周解析、OCR、导入预览、复制学期 | 导入课程 |
| `10_boot.js` | 29–34 | 全量导出/恢复/模板、头像压缩、提醒、动作分发、全局事件、PWA 安装、启动 | 数据、通知、PWA、启动 |

## 关键函数位置

| 功能 | 位置 |
| --- | --- |
| `defaultState()` / `normalizeState()` | `03_state.js` 第 5 节 |
| IndexedDB `openDB()` / `persistNow()` | `03_state.js` 第 6 节 |
| 课程进度 `courseBaseOccurrences()` / `courseFamily()` | `03_state.js` 第 8 节 |
| 路由 `render()` / `go()` / `tabbar()` | `04_shell.js` 第 10 节 |
| 首页 `viewHome()` | `05_home.js` 第 12 节 |
| 课程表 `viewCourses()` | `06_courses.js` 第 13 节 |
| 调课 `openOccurrenceAdjust()` / `saveCourseAdjust()` | `06_courses.js` 第 13 节 |
| 学期 `viewSemesters()` | `06_courses.js` 第 14 节 |
| 节次 `viewPeriods()` | `06_courses.js` 第 15 节 |
| 日程 `viewSchedule()` | `07_schedule_todos.js` 第 17 节 |
| 待办 `viewTodos()` | `07_schedule_todos.js` 第 18 节 |
| 社团 `viewClubs()` / `viewClubDetail()` | `07_schedule_todos.js` 第 19 节 |
| 考试 `viewExams()` | `07_schedule_todos.js` 第 20 节 |
| 目标 `viewGoals()` | `07_schedule_todos.js` 第 21 节 |
| 我的 `viewMe()` | `08_me.js` 第 22 节 |
| 数据管理 `viewData()` | `08_me.js` 第 26 节 |
| 导入 `viewImport()` / `rowsToCourses()` | `09_import.js` 第 28 节 |
| 导出 `exportAllData()` | `10_boot.js` 第 29 节 |
| PWA `openInstallGuide()` / `PWA_PUBLIC_URL` | `10_boot.js` 第 33.5 节 |
| 启动 `boot()` / `bindEvents()` | `10_boot.js` 第 34 节 |

## 构建边界

`01_head.html` 末尾打开 `<script>`；`10_boot.js` 末尾闭合 `</script></body></html>`。  
中间 02–09 是纯 JavaScript 片段，不能单独作为页面运行，必须按顺序拼接。

`npm run build` 只做拼接和资源复制，不做压缩、转译、Tree Shaking 或代码改写。  
因此 `dist/index.html` 与原始 `campus-life.html` 字节一致，便于逐行核对。
