/* ============================================================
   5. 默认数据与状态
   ============================================================ */
/* 默认 6 大节（南京信息工程大学作息），导入课表后按各自课表自动校准 */
const DEFAULT_PERIODS = [
  { start:'08:00', end:'09:40' }, { start:'10:10', end:'11:50' },
  { start:'13:45', end:'15:25' }, { start:'15:55', end:'17:35' },
  { start:'18:45', end:'20:25' }, { start:'20:35', end:'21:20' }
].map((p, i) => ({ no: i + 1, start: p.start, end: p.end }));

/* 旧版 12 小节默认值，仅用于识别需要压缩的老数据 */
const LEGACY_PERIODS = [
  '08:00-08:45', '08:55-09:40', '10:00-10:45', '10:55-11:40',
  '14:00-14:45', '14:55-15:40', '16:00-16:45', '16:55-17:40',
  '19:00-19:45', '19:55-20:40', '20:50-21:35', '21:45-22:30'
];

/* 默认学期：2026 秋季学期，2026-08-31（周一）开学，20 周 */
const DEFAULT_SEMESTER = { name: '2026 秋季学期', startDate: '2026-08-31', weeks: 20 };
const DEFAULT_SEMESTER_UNTIL = '2027-02-28';
function makeDefaultSemester() {
  const now = new Date();
  if (ymd(now) <= DEFAULT_SEMESTER_UNTIL) {
    return { id: uid(), name: DEFAULT_SEMESTER.name, auto: false, startDate: DEFAULT_SEMESTER.startDate, weeks: DEFAULT_SEMESTER.weeks };
  }
  return { id: uid(), name: semesterName(), auto: true, startDate: ymd(mondayOf(now)), weeks: 20 };
}

function semesterNameOf(d) {
  const y = d.getFullYear();
  if (LANG === 'en-US') return (d.getMonth() < 7 ? 'Spring ' : 'Fall ') + y;
  return y + (d.getMonth() < 7 ? ' 春季学期' : ' 秋季学期');
}
function semesterName() { return semesterNameOf(new Date()); }
function semLabel(sem) {
  if (!sem) return '';
  if (sem.auto) { const d = parseD(sem.startDate || ymd(new Date())); return semesterNameOf(d); }
  return sem.name;
}

function defaultState() {
  const sem0 = makeDefaultSemester();
  const cat = (key, order) => ({ id: uid(), name: t(key), key, order, custom: false });
  return {
    version: 1,
    profile: { nickname: '', avatar: '' },
    settings: {
      lang: 'zh-CN', theme: 'sky', mode: 'auto',
      periods: DEFAULT_PERIODS.map(p => ({ ...p })),
      classLead: 10, todoTime: '09:00', examDays: 3, notify: false
    },
    semesters: [sem0],
    currentSemesterId: sem0.id,
    courses: [],
    events: [],
    todos: [],
    categories: [
      cat('categories.default1', 0), cat('categories.default2', 1),
      cat('categories.default3', 2), cat('categories.default4', 3),
      cat('categories.other', 4)
    ],
    clubs: [],
    exams: [],
    goals: [],
    adjustments: []
  };
}

function normalizeState(raw) {
  const def = defaultState();
  const s = Object.assign(def, raw || {});
  s.profile = Object.assign(def.profile, s.profile || {});
  s.settings = Object.assign(def.settings, s.settings || {});
  if (!Array.isArray(s.settings.periods) || !s.settings.periods.length) s.settings.periods = def.settings.periods;
  s.settings.periods = s.settings.periods.map((p, i) => ({ no: i + 1, start: p.start || '08:00', end: p.end || '08:45' }));
  if (!Array.isArray(s.semesters) || !s.semesters.length) { s.semesters = def.semesters; s.currentSemesterId = def.currentSemesterId; }
  if (!s.currentSemesterId || !s.semesters.some(x => x.id === s.currentSemesterId)) s.currentSemesterId = s.semesters[0].id;
  ['courses','events','todos','categories','clubs','exams','goals','adjustments'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
  if (!s.categories.length) s.categories = def.categories;
  const DEF_CAT_KEYS = ['categories.default1','categories.default2','categories.default3','categories.default4','categories.other'];
  s.categories.forEach((c, i) => { if (!c.custom && !c.key) c.key = DEF_CAT_KEYS[c.order] || DEF_CAT_KEYS[i] || ''; });
  s.semesters.forEach(sem => {
    if (sem.auto === undefined) sem.auto = /^(\d{4}) (春季|秋季)学期$/.test(sem.name || '') || /^(Spring|Fall) \d{4}$/.test(sem.name || '');
  });
  s.courses = s.courses.map(c => Object.assign({
    teacher: '', building: '', room: '', note: '', color: COURSE_COLORS[0],
    weekType: 'all', startWeek: 1, endWeek: 16, startPeriod: 1, endPeriod: 1
  }, c));
  s.todos = s.todos.map(x => Object.assign({ priority: 'medium', categoryId: s.categories[0] && s.categories[0].id, done: false, note: '', reminder: 0 }, x));
  s.events = s.events.map(x => Object.assign({ type: 'other', start: '09:00', end: '10:00', location: '', note: '', repeat: 'none', reminder: 0 }, x));
  s.exams = s.exams.map(x => Object.assign({ subject: '', location: '', note: '', datetime: x.date ? x.date + 'T' + (x.time || '09:00') : '' }, x));
  s.goals = s.goals.map(x => Object.assign({ scope: 'semester', checks: [], note: '' }, x));
  s.adjustments = s.adjustments.map(x => Object.assign({ type: 'cancel', courseId: '', fromDate: '', fromStartPeriod: 0, toDate: '', startPeriod: 1, endPeriod: 1, building: '', room: '', note: '' }, x));
  s.clubs = s.clubs.map(c => Object.assign({ activities: [] }, c));
  s.clubs.forEach(c => {
    c.activities = (c.activities || []).map(a => Object.assign({ title: '', datetime: '', location: '', owner: '', tasks: [] }, a));
    c.activities.forEach(a => { a.tasks = (a.tasks || []).map(x => Object.assign({ text: '', done: false }, x)); });
  });
  migrateState(s);
  return s;
}

/* 一次性迁移，靠 s.migrations 标记保证只跑一次 */
function migrateState(s) {
  if (!s.migrations || typeof s.migrations !== 'object') s.migrations = {};

  /* 1. 学期：2026 秋季学期 / 2026-08-31 / 20 周 */
  if (!s.migrations.sem2026f) {
    const cur = s.semesters.find(x => x.id === s.currentSemesterId) || s.semesters[0];
    if (cur) {
      const name = String(cur.name || '');
      const is2026Fall = /^2026\s*秋季学期$/.test(name) || /^Fall 2026$/i.test(name) ||
        String(cur.startDate || '').slice(0, 4) === '2026';
      if (is2026Fall) {
        cur.name = DEFAULT_SEMESTER.name;
        cur.auto = false;
        cur.startDate = DEFAULT_SEMESTER.startDate;
        cur.weeks = DEFAULT_SEMESTER.weeks;
      }
    }
    s.migrations.sem2026f = true;
  }

  /* 2. 社团：清掉自动种下的「春晖行动协会」，有活动记录的只改名保留 */
  if (!s.migrations.clubSeed) {
    const seeds = ['春晖行动协会', 'Chunhui Association'];
    s.clubs = s.clubs.filter(c => {
      if (seeds.indexOf(c.name) < 0) return true;
      if ((c.activities || []).length) { c.name = '我的社团'; return true; }
      return false;
    });
    s.migrations.clubSeed = true;
  }

  /* 3. 节次：旧 12 小节 → 6 大节，课程节次同步压缩 */
  if (!s.migrations.bigPeriods) {
    const ps = s.settings.periods || [];
    const isLegacy = ps.length === LEGACY_PERIODS.length &&
      ps.every((p, i) => (p.start + '-' + p.end) === LEGACY_PERIODS[i]);
    if (isLegacy) {
      s.settings.periods = DEFAULT_PERIODS.map(p => ({ ...p }));
      const big = n => Math.min(DEFAULT_PERIODS.length, Math.max(1, Math.ceil((Number(n) || 1) / 2)));
      s.courses.forEach(c => {
        const a = big(c.startPeriod);
        const b = big(c.endPeriod);
        c.startPeriod = a;
        c.endPeriod = Math.max(a, b);
      });
      s.adjustments.forEach(a => {
        if (a.startPeriod) a.startPeriod = big(a.startPeriod);
        if (a.endPeriod) a.endPeriod = big(a.endPeriod);
        if (a.fromStartPeriod) a.fromStartPeriod = big(a.fromStartPeriod);
      });
    }
    s.migrations.bigPeriods = true;
  }
}

/* ============================================================
   6. 存储（IndexedDB + localStorage 兜底）
   ============================================================ */
const DB_NAME = 'campus-life-db';
const DB_STORE = 'kv';
const LS_KEY = 'campus-life-state-v1';
let _db = null;
let _idbUsable = true;

function openDB() {
  return new Promise(resolve => {
    if (!('indexedDB' in window)) { _idbUsable = false; return resolve(null); }
    let req;
    try { req = indexedDB.open(DB_NAME, 1); } catch (e) { _idbUsable = false; return resolve(null); }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { _idbUsable = false; resolve(null); };
    req.onblocked = () => { _idbUsable = false; resolve(null); };
  });
}

async function dbGet(key) {
  if (!_db) return null;
  return new Promise(resolve => {
    try {
      const tx = _db.transaction(DB_STORE, 'readonly');
      const r = tx.objectStore(DB_STORE).get(key);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}

async function dbSet(key, val) {
  if (!_db) return false;
  return new Promise(resolve => {
    try {
      const tx = _db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch (e) { resolve(false); }
  });
}

async function loadState() {
  _db = await openDB();
  let raw = null;
  if (_db) raw = await dbGet('state');
  if (!raw) {
    try { const ls = localStorage.getItem(LS_KEY); if (ls) raw = JSON.parse(ls); } catch (e) {}
  }
  return normalizeState(raw);
}

let _saveTimer = 0;
function persist() {
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(persistNow, 400);
}
async function persistNow() {
  const data = JSON.parse(JSON.stringify(S.state));
  let ok = false;
  if (_idbUsable && _db) ok = await dbSet('state', data);
  if (!ok) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(data)); ok = true; } catch (e) { ok = false; }
  }
  if (!ok) toast(t('msg.saveFail'));
  return ok;
}
function commit(showToast) {
  persist();
  render();
  if (showToast) toast(showToast);
}

/* ============================================================
   7. 全局运行状态
   ============================================================ */
const S = {
  state: null,
  ready: false,
  ui: {
    courseWeek: null,
    schedView: 'month',
    schedDate: null,
    schedMonth: null,
    todoTab: 'today',
    goalTab: 'semester',
    importRows: null,
    importMode: null,
    sheet: null,
    courseRecordsId: null,
    themePreview: null
  },
  fired: {}
};

function curSemester() {
  const s = S.state;
  return s.semesters.find(x => x.id === s.currentSemesterId) || s.semesters[0];
}
function curWeek() {
  const sem = curSemester();
  return clamp(termWeek(todayStr(), sem), 1, Math.max(1, sem.weeks));
}
function courseWeek() {
  const sem = curSemester();
  const max = Math.max(1, Number(sem.weeks) || 20);
  const w = S.ui.courseWeek == null ? curWeek() : S.ui.courseWeek;
  return clamp(w, 1, max);
}
function coursesOfSemester() {
  const id = curSemester().id;
  return S.state.courses.filter(c => c.semesterId === id);
}
function activeCoursesInWeek(week) {
  return coursesOfSemester().filter(c => isActiveWeek(c, week));
}
function coursesOn(dateStr) {
  const sem = curSemester();
  const week = termWeek(dateStr, sem);
  const day = isoDay(parseD(dateStr));
  return activeCoursesInWeek(week).filter(c => Number(c.day) === day)
    .sort((a, b) => a.startPeriod - b.startPeriod);
}
function courseLocation(c) {
  return [c.building, c.room].filter(Boolean).join(' ');
}
function courseWeekText(c) {
  const range = t('courses.weekRange', { a: c.startWeek, b: c.endWeek });
  if (c.weekType === 'odd') return range + ' · ' + t('f.weekOdd');
  if (c.weekType === 'even') return range + ' · ' + t('f.weekEven');
  return range;
}
function courseStatus(c, dateStr) {
  if (!dateStr || dateStr !== todayStr()) return 'future';
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  const s = timeToMin(periodTime(c.startPeriod).start);
  const e = timeToMin(periodTime(c.endPeriod).end);
  if (now >= s && now <= e) return 'ongoing';
  if (now > e) return 'past';
  return 'future';
}
function nextCourseToday() {
  const list = coursesOn(todayStr());
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  for (const c of list) {
    if (timeToMin(periodTime(c.startPeriod).start) > now) return c;
  }
  return null;
}
function ongoingCourseToday() {
  const list = coursesOn(todayStr());
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  return list.find(c => {
    const s = timeToMin(periodTime(c.startPeriod).start), e = timeToMin(periodTime(c.endPeriod).end);
    return now >= s && now <= e;
  }) || null;
}
function todosToday() {
  const d = todayStr();
  return S.state.todos.filter(x => !x.done && x.due && x.due <= d)
    .sort((a, b) => (a.due || '').localeCompare(b.due || '') || prioRank(b) - prioRank(a));
}
function prioRank(x) { return x.priority === 'high' ? 3 : x.priority === 'medium' ? 2 : 1; }
function todoProgressToday() {
  const d = todayStr();
  const list = S.state.todos.filter(x => x.due && x.due <= d);
  const done = list.filter(x => x.done).length;
  return { done, total: list.length };
}
function eventsOnDate(dateStr) {
  const base = parseD(dateStr);
  const dayStr = ymd(base);
  const out = [];
  S.state.events.forEach(e => {
    const d0 = parseD(e.date);
    if (ymd(d0) === dayStr) { out.push(e); return; }
    if (d0 > base || dayStr < e.date) return;
    const diff = diffDays(dayStr, e.date);
    if (e.repeat === 'daily' && diff > 0 && diff <= 365) out.push(e);
    else if (e.repeat === 'weekly' && diff > 0 && diff % 7 === 0) out.push(e);
    else if (e.repeat === 'monthly' && diff > 0 && base.getDate() === d0.getDate()) out.push(e);
  });
  return out.sort((a, b) => timeToMin(a.start) - timeToMin(b.start));
}
function allEventsInRange(fromStr, toStr) {
  const out = [];
  let d = parseD(fromStr);
  const end = parseD(toStr);
  while (d <= end) { eventsOnDate(ymd(d)).forEach(e => out.push({ e, date: ymd(d) })); d = addDays(d, 1); }
  return out.sort((a, b) => (a.date + a.e.start).localeCompare(b.date + b.e.start));
}
function examDate(ex) {
  if (!ex.datetime) return '';
  return ex.datetime.slice(0, 10);
}
function examTime(ex) { return ex.datetime ? ex.datetime.slice(11, 16) : ''; }
function examDaysLeft(ex) {
  const d = examDate(ex); if (!d) return null;
  return diffDays(d, todayStr());
}
function upcomingExams(limit) {
  const list = S.state.exams
    .map(x => ({ x, left: examDaysLeft(x) }))
    .filter(o => o.left != null && o.left >= 0)
    .sort((a, b) => a.left - b.left || (a.x.datetime || '').localeCompare(b.x.datetime || ''));
  return limit ? list.slice(0, limit) : list;
}
function upcomingImportant(limit) {
  const items = [];
  const today = todayStr();
  const horizon = ymd(addDays(new Date(), 21));
  allEventsInRange(today, horizon).forEach(o => {
    if (['exam','meeting','activity','club'].includes(o.e.type)) {
      items.push({ kind: 'event', date: o.date, start: o.e.start, title: o.e.title, type: o.e.type, obj: o.e });
    }
  });
  S.state.exams.forEach(ex => {
    const d = examDate(ex);
    if (d && d >= today && d <= horizon) items.push({ kind: 'exam', date: d, start: examTime(ex), title: ex.name || ex.subject || t('exams.title'), type: 'exam', obj: ex });
  });
  items.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  return limit ? items.slice(0, limit) : items;
}
function weekStats() {
  const w = curWeek();
  const classes = activeCoursesInWeek(w).length;
  const sem = curSemester();
  const from = ymd(weekStart(sem, w)), to = ymd(addDays(weekStart(sem, w), 6));
  const events = allEventsInRange(from, to).length;
  const done = S.state.todos.filter(x => x.done && x.completedAt && x.completedAt.slice(0, 10) >= from && x.completedAt.slice(0, 10) <= to).length;
  return { classes, events, done, from, to };
}
/* ============================================================
   课程进度统计
   ============================================================ */
function courseFamily(c) {
  if (!c) return [];
  const sem = curSemester();
  return S.state.courses.filter(x => x.semesterId === sem.id && x.name === c.name && (x.teacher || '') === (c.teacher || ''));
}
function courseBaseOccurrences(c, sem) {
  const out = [];
  const from = clamp(Number(c.startWeek) || 1, 1, 60);
  const to = clamp(Number(c.endWeek) || from, from, 60);
  const startPeriod = clamp(Number(c.startPeriod) || 1, 1, S.state.settings.periods.length);
  const endPeriod = clamp(Number(c.endPeriod) || startPeriod, startPeriod, S.state.settings.periods.length);
  for (let w = from; w <= to; w++) {
    if (!isActiveWeek(c, w)) continue;
    const date = ymd(addDays(parseD(sem.startDate), (w - 1) * 7 + (Number(c.day) - 1)));
    out.push({
      key: 'base:' + c.id + ':' + w,
      courseId: c.id,
      courseName: c.name,
      date,
      week: w,
      startPeriod, endPeriod,
      building: c.building || '',
      room: c.room || '',
      source: 'regular',
      excluded: false,
      tag: ''
    });
  }
  return out;
}
function courseOccurrencesFor(c, sem) {
  const occ = courseBaseOccurrences(c, sem);
  const adj = (S.state.adjustments || []).filter(a => a.courseId === c.id);
  adj.forEach(a => {
    const period = clamp(Number(a.startPeriod) || Number(c.startPeriod) || 1, 1, S.state.settings.periods.length);
    const endPeriod = clamp(Number(a.endPeriod) || period, period, S.state.settings.periods.length);
    if (a.type === 'cancel') {
      const hit = occ.find(o => !o.excluded && o.date === a.fromDate &&
        (!a.fromStartPeriod || Number(o.startPeriod) === Number(a.fromStartPeriod)));
      if (hit) { hit.excluded = true; hit.tag = 'cancel'; hit.adjustId = a.id; }
      return;
    }
    if (a.type === 'move') {
      const hit = occ.find(o => !o.excluded && o.date === a.fromDate &&
        (!a.fromStartPeriod || Number(o.startPeriod) === Number(a.fromStartPeriod)));
      if (hit) { hit.excluded = true; hit.tag = 'move'; hit.adjustId = a.id; hit.movedTo = a.toDate; }
      if (a.toDate) {
        occ.push({
          key: 'adj:' + a.id, courseId: c.id, courseName: c.name, date: a.toDate,
          week: clamp(termWeek(a.toDate, sem), 0, 60),
          startPeriod: period, endPeriod,
          building: a.building || c.building || '', room: a.room || c.room || '',
          source: 'move', excluded: false, tag: 'move', adjustId: a.id, fromDate: a.fromDate
        });
      }
      return;
    }
    if (a.type === 'makeup' && a.toDate) {
      occ.push({
        key: 'adj:' + a.id, courseId: c.id, courseName: c.name, date: a.toDate,
        week: clamp(termWeek(a.toDate, sem), 0, 60),
        startPeriod: period, endPeriod,
        building: a.building || c.building || '', room: a.room || c.room || '',
        source: 'makeup', excluded: false, tag: 'makeup', adjustId: a.id
      });
    }
  });
  return occ.sort((a, b) => (a.date + pad2(a.startPeriod)).localeCompare(b.date + pad2(b.startPeriod)));
}
function occurrenceTimes(o) {
  const start = parseD(o.date);
  const end = parseD(o.date);
  const st = periodTime(o.startPeriod).start.split(':').map(Number);
  const et = periodTime(o.endPeriod).end.split(':').map(Number);
  start.setHours(st[0], st[1] || 0, 0, 0);
  end.setHours(et[0], et[1] || 0, 0, 0);
  return { start, end };
}
function occurrenceStatus(o, now) {
  if (o.excluded) return 'excluded';
  const t = occurrenceTimes(o);
  now = now || new Date();
  if (now > t.end) return 'completed';
  if (now >= t.start && now <= t.end) return 'ongoing';
  return 'future';
}
function computeProgress(courses, sem) {
  const now = new Date();
  let total = 0, completed = 0, ongoing = 0, future = 0, totalPeriods = 0, completedPeriods = 0, completedSessions = [];
  (courses || []).forEach(c => {
    courseOccurrencesFor(c, sem).forEach(o => {
      if (o.excluded) return;
      const st = occurrenceStatus(o, now);
      const span = Math.max(1, Number(o.endPeriod) - Number(o.startPeriod) + 1);
      total++; totalPeriods += span;
      if (st === 'completed') {
        completed++; completedPeriods += span;
        completedSessions.push(o);
      } else if (st === 'ongoing') ongoing++;
      else future++;
    });
  });
  const pct = total ? Math.round(completed / total * 100) : 0;
  const week = sem ? clamp(termWeek(todayStr(), sem), 1, Math.max(1, Number(sem.weeks) || 1)) : 1;
  return {
    total, completed, remaining: Math.max(0, total - completed), notStarted: future,
    ongoing, totalPeriods, completedPeriods, pct,
    week, weeks: sem ? Number(sem.weeks) || 1 : 0,
    weekPct: sem && sem.weeks ? Math.round(clamp(week, 1, sem.weeks) / sem.weeks * 100) : 0,
    completedSessions
  };
}
function semesterProgress() {
  return computeProgress(coursesOfSemester(), curSemester());
}
function courseProgress(c) {
  return computeProgress(courseFamily(c), curSemester());
}
function ringHtml(pct, size) {
  const off = (263.9 * (1 - clamp(pct, 0, 100) / 100)).toFixed(1);
  const fs = size >= 90 ? 25 : size >= 70 ? 19 : 16;
  return '<div class="progress-ring" style="width:' + size + 'px;height:' + size + 'px" aria-label="' + pct + '%">' +
    '<svg viewBox="0 0 100 100"><circle class="ring-track" cx="50" cy="50" r="42"></circle>' +
    '<circle class="ring-fill" cx="50" cy="50" r="42" style="--off:' + off + '"></circle></svg>' +
    '<div class="ring-center"><b style="font-size:' + fs + 'px">' + pct + '<span style="font-size:' + Math.round(fs * .44) + 'px;font-weight:600">%</span></b>' +
    '<span>' + esc(t('progress.rate')) + '</span></div></div>';
}

function categoryName(id) {
  const c = S.state.categories.find(x => x.id === id);
  if (!c) return t('categories.other');
  return (c.key && !c.custom) ? t(c.key) : c.name;
}
function defaultCategoryId() { return (S.state.categories.find(c => c.key === 'categories.other') || S.state.categories[0] || {}).id; }
function monthMatrix(year, month) {
  const first = new Date(year, month, 1);
  const start = addDays(first, 1 - isoDay(first));
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const week = [];
    for (let j = 0; j < 7; j++) week.push(addDays(start, i * 7 + j));
    rows.push(week);
    if (i >= 4 && week[6].getMonth() !== month && week[6] < first) break;
  }
  return rows;
}

/* ============================================================
   8. 示例数据
   ============================================================ */
function loadSample() {
  const sem = curSemester();
  const start = clamp(Number(sem.weeks) || 20, 1, 30);
  const mk = (name, teacher, building, room, day, sp, ep, sw, ew, wt, color) =>
    ({ id: uid(), semesterId: sem.id, name, teacher, building, room, day, startPeriod: sp, endPeriod: ep, startWeek: sw, endWeek: Math.min(ew, start), weekType: wt, color, note: '' });
  const cs = [
    mk('高等数学', '王海', '明德楼', 'A203', 1, 1, 2, 1, 16, 'all', COURSE_COLORS[0]),
    mk('大学英语', 'Sarah Lee', '语林楼', 'B105', 2, 3, 4, 1, 16, 'all', COURSE_COLORS[1]),
    mk('教育学原理', '陈静', '明德楼', 'C302', 3, 5, 6, 1, 16, 'all', COURSE_COLORS[6]),
    mk('英语听力', '刘颖', '语音室', '2-1', 4, 3, 4, 1, 16, 'all', COURSE_COLORS[2]),
    mk('体育（单周）', '赵鹏', '东操场', '', 4, 7, 8, 1, 16, 'odd', COURSE_COLORS[3]),
    mk('创新创业基础', '李想', '创业学院', '301', 5, 9, 10, 8, 14, 'all', COURSE_COLORS[4])
  ];
  S.state.courses.push(...cs);
  const ev = (title, type, date, start, end, location, repeat) =>
    ({ id: uid(), title, type, date, start, end, location, note: '', repeat, reminder: 15 });
  S.state.events.push(
    ev(t('clubs.defaultName') + ' · ' + t('clubs.defaultActivity'), 'club', ymd(addDays(new Date(), 3)), '19:00', '20:30', '大学生活动中心 302', 'weekly'),
    ev('英语四级模拟考', 'exam', ymd(addDays(new Date(), 9)), '09:00', '11:20', '明德楼 A201', 'none'),
    ev('八周年庆典筹备', 'meeting', ymd(addDays(new Date(), 1)), '12:30', '13:30', '线上会议', 'none')
  );
  S.state.todos.push(
    { id: uid(), title: '完成英语听力作业', due: todayStr(), priority: 'high', categoryId: S.state.categories[0].id, done: false, note: '', reminder: 0 },
    { id: uid(), title: '整理社团例会纪要', due: todayStr(), priority: 'medium', categoryId: S.state.categories[1].id, done: false, note: '', reminder: 0 },
    { id: uid(), title: '背 50 个专四单词', due: todayStr(), priority: 'low', categoryId: S.state.categories[0].id, done: true, completedAt: new Date().toISOString(), note: '', reminder: 0 }
  );
  S.state.exams.push({ id: uid(), name: '期末考试', subject: '大学英语', datetime: ymd(addDays(new Date(), 20)) + 'T09:00', location: '明德楼 A201', note: '' });
  S.state.goals.push(
    { id: uid(), scope: 'semester', title: '读完三本专业书', checks: [], note: '' },
    { id: uid(), scope: 'week', title: '每周运动三次', checks: [], note: '' }
  );
  persistNow();
  toast(t('data.sampled'));
  render();
}
