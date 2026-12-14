# 数据与本地数据库说明

## 1. 存储位置

| 层级 | 名称 | 说明 |
| --- | --- | --- |
| IndexedDB 数据库 | `campus-life-db` | 数据库版本 1 |
| 对象仓库 | `kv` | 单一 key-value 仓库 |
| 状态键 | `state` | 整个应用状态对象，无分表 |
| localStorage 兜底 | `campus-life-state-v1` | IndexedDB 不可用时保存同一状态对象的 JSON 字符串 |

写入流程：`persist()` 400ms 防抖 → `persistNow()` 先写 IndexedDB `kv/state`；失败则写 localStorage 兜底。  
读取流程：优先 IndexedDB → 没有记录再读 localStorage → `normalizeState()` 补齐缺失字段。  
没有服务端数据库、没有用户账号、没有网络同步。

## 2. 备份文件格式

应用“导出备份”生成：

```json
{
  "app": "campus-life",
  "version": 1,
  "exportedAt": "2026-12-03T23:46:14Z",
  "state": { ...完整应用状态... }
}
```

`data/full-backup.json` 即此格式，可直接在「我的 → 数据 → 恢复备份」中导入。

## 3. `state` 顶层字段

| 字段 | 类型 | 当前值 / 说明 |
| --- | --- | --- |
| `version` | number | `1`，状态结构版本 |
| `profile` | object | `{ nickname, avatar }` |
| `settings` | object | 语言、主题、节次、提醒等 |
| `semesters` | array | 学期列表 |
| `currentSemesterId` | string | 当前学期 ID，当前为 `sem1` |
| `courses` | array | 38 条课程安排 |
| `events` | array | 日程；当前 0 条 |
| `todos` | array | 待办；当前 1 条 |
| `categories` | array | 待办分类；当前 5 条 |
| `clubs` | array | 社团；当前 1 个，无活动 |
| `exams` | array | 考试；当前 0 条 |
| `goals` | array | 目标；当前 0 条 |
| `adjustments` | array | 停课/调课/补课记录；当前 0 条 |

## 4. `settings` 字段

| 字段 | 类型 | 当前值 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | `zh-CN` | `zh-CN` / `en-US` |
| `theme` | string | `sky` | 八套主题之一 |
| `mode` | string | `auto` | `light` / `dark` / `auto` |
| `periods` | array | 6 项 | `{ no, start, end }`，`no` 从 1 开始 |
| `classLead` | number | `10` | 上课提前提醒分钟数 |
| `todoTime` | string | `09:00` | 待办默认提醒时间 |
| `examDays` | number | `3` | 考试提前提醒天数 |
| `notify` | boolean | `false` | 是否开启浏览器通知 |

当前节次：

| no | start | end |
| --- | --- | --- |
| 1 | 08:00 | 09:40 |
| 2 | 10:10 | 11:50 |
| 3 | 13:45 | 15:25 |
| 4 | 15:55 | 17:35 |
| 5 | 18:45 | 20:25 |
| 6 | 20:35 | 21:20 |

## 5. `semesters[]`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 学期 ID |
| `name` | string | 学期名称 |
| `auto` | boolean | 是否自动按日期生成名称 |
| `startDate` | string | 开学日，`YYYY-MM-DD` |
| `weeks` | number | 总教学周数 |

当前：

```json
{
  "id": "sem1",
  "name": "2026-2027-1学期",
  "auto": false,
  "startDate": "2026-08-31",
  "weeks": 18
}
```

## 6. `courses[]` 课程安排

**38 条记录不是 38 门课**：同一门课按不同周次、单双周、教室拆成多条。按 `name + teacher` 聚合为 15 门。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `semesterId` | string | 是 | 关联 `semesters[].id` |
| `id` | string | 是 | 课程安排 ID |
| `name` | string | 是 | 课程名称 |
| `teacher` | string | 是 | 教师，可为空字符串 |
| `building` | string | 是 | 教学楼，可为空 |
| `room` | string | 是 | 教室，可为空 |
| `day` | number | 是 | 1=周一，2=周二，…，7=周日 |
| `startPeriod` | number | 是 | 开始节次，1-based |
| `endPeriod` | number | 是 | 结束节次，1-based，含端点 |
| `startWeek` | number | 是 | 起始教学周，1-based |
| `endWeek` | number | 是 | 结束教学周，1-based，含端点 |
| `weekType` | string | 是 | `all` 每周 / `odd` 单周 / `even` 双周 |
| `color` | string | 是 | 十六进制颜色，如 `#3B82F6` |
| `note` | string | 是 | 课程编号、班级、备注，可为空 |

示例：

```json
{
  "semesterId": "sem1",
  "id": "c1",
  "name": "大学物理Ⅱ（2）",
  "teacher": "王玲",
  "building": "滨江",
  "room": "BN501",
  "day": 2,
  "startPeriod": 1,
  "endPeriod": 1,
  "startWeek": 2,
  "endWeek": 16,
  "weekType": "even",
  "color": "#3B82F6",
  "note": "13000478 · [15] · 25软工01/计科01"
}
```

进度不落库，按 `startDate + weeks + day + startPeriod/endPeriod + weekType + adjustments` 实时计算。  
`remaining = total - completed`，进行中的课次计入 `remaining`，不计入 `completed`。单课进度按 `name + teacher` 聚合。

## 7. `adjustments[]` 停课 / 调课 / 补课

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 调整记录 ID |
| `type` | string | `cancel` 停课 / `move` 调课 / `makeup` 补课 |
| `courseId` | string | 对应 `courses[].id` |
| `fromDate` | string | 原上课日期，`YYYY-MM-DD`；停课/调课使用 |
| `fromStartPeriod` | number | 原开始节次；0 表示按课程本身节次匹配 |
| `toDate` | string | 新上课日期；调课/补课使用，停课为空 |
| `startPeriod` | number | 新开始节次 |
| `endPeriod` | number | 新结束节次 |
| `building` | string | 新教学楼，空则继承课程 |
| `room` | string | 新教室，空则继承课程 |
| `note` | string | 调整备注 |

语义：

- `cancel`：排除 `fromDate` 命中的原课次。
- `move`：排除原课次，并在 `toDate` 新增一条 `source: "move"` 课次。
- `makeup`：不改原课次，只在 `toDate` 新增一条 `source: "makeup"` 课次。

当前备份导出时 `adjustments` 为空。若浏览器内已有调整记录，需在应用内重新导出备份。

## 8. 其他集合

### `todos[]`

`{ id, title, done, due, priority, categoryId, note, reminder, eventId? }`

- `priority`：`low` / `medium` / `high`
- `due`：`YYYY-MM-DD`
- `reminder`：提前分钟数
- `eventId`：可选，关联日程

### `events[]`

`{ id, title, type, date, start, end, location, note, repeat, reminder, todoId? }`

- `type`：`study` / `club` / `life` / `exam` / `other` 等
- `repeat`：`none` / `daily` / `weekly` / `monthly` 等
- `todoId`：可选，关联待办

### `categories[]`

`{ id, name, key, order, custom }`  
默认分类：学习、社团工作、生活、个人成长、其他。`key` 用于国际化，`custom` 表示用户自建。

### `clubs[]`

`{ id, name, leader?, note, activities: [] }`

活动：

`{ id, title, datetime, location, owner, tasks: [] }`

活动任务：

`{ text, done }`

### `exams[]`

`{ id, name, subject, datetime, location, note }`  
`datetime` 为 `YYYY-MM-DDTHH:mm`。

### `goals[]`

`{ id, title, scope, target, checks: [], note }`

- `scope`：`semester` / `month` / `week`
- `target`：目标次数
- `checks`：已打卡日期数组，如 `["2026-12-03"]`

## 9. 数据完整性校验

`npm run check` 会验证：

- 课程记录数为 38；
- 课程名去重为 15；
- 每条课程都有 `semesterId`、单双周、起止周、起止节次等 14 个字段；
- `weekType` 只允许 `all/odd/even`；
- 节次为 6；
- manifest 引用的图标文件存在。

## 10. 迁移注意

- 新域名是新的 IndexedDB origin，旧数据不会自动出现。
- 迁移必须通过 `full-backup.json` 恢复，不能复制浏览器缓存目录。
- 恢复会覆盖新环境已有数据。
- 原备份没有 `adjustments`；如需保留停课/调课/补课，先在原应用导出最新备份。
