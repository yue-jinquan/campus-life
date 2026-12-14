/* ============================================================
   今天吃什么 · 模块（数据 / 算法 / 视图 / 动作）
   依赖：09a_food_db.js 的 FOOD_DB 等公共数据、02_i18n 的 STR/ICONS
   本地存储：独立 IndexedDB（campus-life-food-db），不影响主应用库
   ============================================================ */

/* ---------- 0. 运行时注册（不改动原文件） ---------- */
ICONS.bowl = '<ellipse cx="12" cy="13.5" rx="7.6" ry="2.8"/><path d="M4.4 13.5c0 4 3.4 6.4 7.6 6.4s7.6-2.4 7.6-6.4"/><path d="M9.2 6.6c.8-1.6 2.6-2.4 3.4-1.4"/><path d="M14.6 6.6c.6-1 1.6-1.4 2.2-1"/>';
if (!STR['nav.food']) STR['nav.food'] = ['吃啥', 'Eat'];
if (!TABS.some(x => x.key === 'food')) TABS.splice(1, 0, { key: 'food', icon: 'bowl', label: 'nav.food' });
SUB_ROUTE_TO_TAB.fooddetail = 'food';
SUB_ROUTE_TO_TAB.foodprofile = 'food';
SUB_ROUTE_TO_TAB.foodlogs = 'food';
SUB_ROUTE_TO_TAB.foodmine = 'food';
SUB_ROUTE_TO_TAB.foodsettings = 'food';

/* 一次性注册文案键，返回当前语言文案 */
function F_T(key, zh, en) {
  if (!STR[key]) STR[key] = [zh, en || zh];
  return t(key);
}

const F_MEAL_CN = { b: '早餐', l: '午餐', s: '下午加餐', d: '晚餐', n: '夜宵' };
const F_MEAL_EN = { b: 'Breakfast', l: 'Lunch', s: 'Afternoon snack', d: 'Dinner', n: 'Late night' };
const F_SRC_CN = { local: '当地特色', common: '全国常见·外地特色', daily: '日常大众', user: '我自己添加' };
const F_SRC_EN = { local: 'Local', common: 'National', daily: 'Everyday', user: 'My dish' };
function F_mealName(m) { return LANG === 'en-US' ? F_MEAL_EN[m] : F_MEAL_CN[m]; }
function F_srcName(s) { return LANG === 'en-US' ? (F_SRC_EN[s] || '') : (F_SRC_CN[s] || ''); }

/* ---------- 1. 本地存储（独立 DB） ---------- */
const FOOD_DB_NAME = 'campus-life-food-db';
const FOOD_DB_STORE = 'kv';
const FOOD_LS_KEY = 'campus-life-food-v1';
let _fdb = null;

function F_openDB() {
  return new Promise(resolve => {
    if (!('indexedDB' in window)) return resolve(null);
    let req;
    try { req = indexedDB.open(FOOD_DB_NAME, 1); } catch (e) { return resolve(null); }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FOOD_DB_STORE)) db.createObjectStore(FOOD_DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
}
async function F_read(key) {
  if (_fdb) {
    try {
      const v = await new Promise(res => {
        const tx = _fdb.transaction(FOOD_DB_STORE, 'readonly');
        const r = tx.objectStore(FOOD_DB_STORE).get(key);
        r.onsuccess = () => res(r.result === undefined ? null : r.result);
        r.onerror = () => res(null);
      });
      if (v !== null) return v;
    } catch (e) {}
  }
  try {
    const all = JSON.parse(localStorage.getItem(FOOD_LS_KEY) || 'null') || {};
    return all[key] === undefined ? null : all[key];
  } catch (e) { return null; }
}
async function F_write(key, val) {
  if (_fdb) {
    try {
      const ok = await new Promise(res => {
        const tx = _fdb.transaction(FOOD_DB_STORE, 'readwrite');
        tx.objectStore(FOOD_DB_STORE).put(val, key);
        tx.oncomplete = () => res(true);
        tx.onerror = () => res(false);
        tx.onabort = () => res(false);
      });
      if (ok) return true;
    } catch (e) {}
  }
  try {
    const all = JSON.parse(localStorage.getItem(FOOD_LS_KEY) || 'null') || {};
    all[key] = val;
    localStorage.setItem(FOOD_LS_KEY, JSON.stringify(all));
    return true;
  } catch (e) { return false; }
}

/* ---------- 2. 数据对象 ---------- */
const FOOD = {
  ready: false,
  profile: { region: { prov: '', city: '' }, onboarded: false, personalize: true },
  allergy: { keys: [], note: '' },
  dislike: { tags: [] },
  prefs: {},        // id -> { k: like|neutral|less, at }
  hist: [],         // { id, dk, mk, at }
  sels: [],         // { id, dk, mk, kind: pick|choice, at }
  logs: [],         // { id, name, dishId, date, fromRec, at }
  mine: [],         // { id, name, cat, flavor, ing, allergens, allergenStatus, enabled, at }
  temp: { dk: '', tags: [], skip: [] },
  batch: null
};
const _fTimers = {};
function FS(key) {
  clearTimeout(_fTimers[key]);
  _fTimers[key] = setTimeout(() => {
    const v = key === 'profile' ? FOOD.profile : key === 'allergy' ? FOOD.allergy
      : key === 'dislike' ? FOOD.dislike : key === 'temp' ? FOOD.temp
      : key === 'batch' ? FOOD.batch : FOOD[key];
    F_write(key, v);
  }, 250);
}

let _fInitPromise = null;
function FoodInit() {
  if (_fInitPromise) return _fInitPromise;
  _fInitPromise = (async () => {
    _fdb = await F_openDB();
    const keys = ['profile', 'allergy', 'dislike', 'prefs', 'hist', 'sels', 'logs', 'mine', 'temp', 'batch'];
    for (const k of keys) {
      const v = await F_read(k);
      if (v == null) continue;
      if (k === 'profile') FOOD.profile = Object.assign({}, FOOD.profile, v || {});
      else if (k === 'allergy') FOOD.allergy = Object.assign({ keys: [], note: '' }, v || {});
      else if (k === 'dislike') FOOD.dislike = Object.assign({ tags: [] }, v || {});
      else if (k === 'prefs') FOOD.prefs = (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
      else if (k === 'temp') FOOD.temp = Object.assign({ dk: '', tags: [], skip: [] }, v || {});
      else if (k === 'batch') FOOD.batch = (v && typeof v === 'object') ? v : null;
      else FOOD[k] = Array.isArray(v) ? v : [];
    }
    if (!Array.isArray(FOOD.allergy.keys)) FOOD.allergy.keys = [];
    if (!Array.isArray(FOOD.dislike.tags)) FOOD.dislike.tags = [];
    if (!Array.isArray(FOOD.temp.tags)) FOOD.temp.tags = [];
    if (!Array.isArray(FOOD.temp.skip)) FOOD.temp.skip = [];
    F_tilts();
    FOOD.ready = true;
    if (S.state) { try { render(); } catch (e) {} }
  })();
  return _fInitPromise;
}

/* ---------- 3. 时间 / 餐次 ---------- */
function F_minute(d) { return (d || new Date()).getHours() * 60 + (d || new Date()).getMinutes(); }
function F_meal(d) {
  const m = F_minute(d);
  if (m >= 1260 || m < 300) return 'n';
  if (m < 600) return 'b';
  if (m < 840) return 'l';
  if (m < 1020) return 's';
  return 'd';
}
/* 夜宵 21:00–次日05:00 视为同一周期：0–5 点沿用前一天的键 */
function F_dayKey(d) {
  const x = d || new Date();
  return F_meal(x) === 'n' && x.getHours() < 5 ? ymd(addDays(x, -1)) : ymd(x);
}
function F_ctx(d) {
  const x = d || new Date();
  return { meal: F_meal(x), dk: F_dayKey(x), tk: ymd(x), min: F_minute(x) };
}
function F_dayDiff(a, b) {
  if (!a || !b) return 999;
  return Math.round((parseD(b) - parseD(a)) / 86400000);
}

/* ---------- 4. 取菜 / 过滤 ---------- */
function F_byId(id) {
  return FOOD_BY_ID[id] || FOOD.mine.find(m => m.id === id) || null;
}
function F_mineDish(m) {
  return {
    id: m.id, name: m.name, cat: m.cat || 'dish', src: 'user', origin: '',
    areas: ['国'], flavor: m.flavor || [], ing: m.ing || [],
    meals: m.meals || ['b', 'l', 's', 'd', 'n'],
    allergens: m.allergens || [], allergenStatus: m.allergenStatus || 'u',
    desc: m.desc || '', story: '', img: null, source: '我自己添加', verified: 'user', isMine: true
  };
}
function F_pool(includeMine) {
  const localSet = F_localSet();
  const out = [];
  FOOD_DB.forEach(d => {
    if (d.src === 'local' && localSet.indexOf(d) < 0) return;
    out.push(d);
  });
  if (includeMine !== false) {
    FOOD.mine.filter(m => m.enabled !== false).forEach(m => out.push(F_mineDish(m)));
  }
  return out;
}
/* 地区名归一：江苏省/南京市/广西壮族自治区 → 江苏/南京/广西 */
const F_AREA_SUFFIX = ['特别行政区', '维吾尔自治区', '壮族自治区', '回族自治区', '自治区', '自治州', '地区', '省', '市', '州'];
function F_normArea(s) {
  let x = String(s || '').trim();
  for (let i = 0; i < F_AREA_SUFFIX.length; i++) {
    const suf = F_AREA_SUFFIX[i];
    if (x.length > suf.length && x.slice(-suf.length) === suf) { x = x.slice(0, -suf.length); break; }
  }
  return x;
}
function F_areaKeys() {
  const r = FOOD.profile.region || {};
  const keys = [F_normArea(r.city), F_normArea(r.prov)].filter(Boolean);
  return keys;
}
/* 当前城市（含所在省）的地方特色；城市没有专属数据时按省回落，都没有则不给地方菜 */
let _fLocalCacheKey = '';
let _fLocalCache = null;
function F_localSet() {
  const keys = F_areaKeys();
  const ck = keys.join('|');
  if (_fLocalCacheKey === ck && _fLocalCache) return _fLocalCache;
  const all = FOOD_DB.filter(d => d.src === 'local');
  if (!keys.length) { _fLocalCacheKey = ck; _fLocalCache = all; return all; }
  const norm = all.map(d => ({ d, areas: (d.areas || []).map(F_normArea) }));
  const hit = norm.filter(o => o.areas.some(a => keys.indexOf(a) >= 0)).map(o => o.d);
  _fLocalCacheKey = ck;
  _fLocalCache = hit;
  return hit;
}
/* 过敏过滤：k 命中排除；u 在用户有任何过敏时排除（绝不认定安全）*/
function F_safety(d) {
  if (!FOOD.allergy.keys.length) return null;
  const al = d.allergens || [];
  if (d.allergenStatus === 'k' && al.some(a => FOOD.allergy.keys.indexOf(a) >= 0)) return 'allergy';
  if (d.allergenStatus === 'u') return 'unknown';
  return null;
}
function F_disliked(d) {
  const tags = FOOD.dislike.tags || [];
  if (!tags.length) return false;
  const hay = [d.name, (d.ing || []).join('|'), (d.flavor || []).join('|'), FOOD_CAT_NAME[d.cat] || '', d.origin || ''].join(' ');
  return tags.some(x => x && hay.indexOf(x) >= 0);
}
function F_tempActive(c) { return FOOD.temp.dk === c.tk; }
function F_histOf(id) {
  let last = '';
  let todayShown = false;
  const c = F_ctx();
  for (const h of FOOD.hist) {
    if (h.id !== id) continue;
    if (h.dk > last) last = h.dk;
    if (h.dk === c.tk) todayShown = true;
  }
  const recent = !!last && F_dayDiff(last, c.tk) <= 6;
  return { last, todayShown, recent };
}
function F_candidates(level) {
  const c = F_ctx();
  const skip = F_tempActive(c) ? FOOD.temp.skip : [];
  const out = [];
  let blocked = 0, unknown = 0, cool = 0, mealMiss = 0;
  F_pool().forEach(d => {
    if (!d || !d.name) return;
    if (skip.indexOf(d.id) >= 0) return;
    const sf = F_safety(d);
    if (sf) { blocked++; if (sf === 'unknown') unknown++; return; }
    if (F_disliked(d)) return;
    const h = F_histOf(d.id);
    if (h.todayShown && level < 3) return;
    if (h.recent && !h.todayShown && level < 2) { cool++; return; }
    if (level < 1 && (d.meals || []).indexOf(c.meal) < 0) { mealMiss++; return; }
    out.push(d);
  });
  return { list: out, blocked, unknown, cool, mealMiss, skip: skip.length };
}

/* ---------- 5. 打分 / 抽取 ---------- */
let FOOD_CAT_TILT = {};
let FOOD_FLAVOR_TILT = {};
function F_tilts() {
  const cat = {}, fl = {};
  Object.keys(FOOD.prefs).forEach(id => {
    const p = FOOD.prefs[id]; const d = F_byId(id);
    if (!d || !p) return;
    const w = p.k === 'like' ? 1 : p.k === 'less' ? -1 : 0;
    if (!w) return;
    cat[d.cat] = (cat[d.cat] || 0) + w;
    (d.flavor || []).forEach(f => { fl[f] = (fl[f] || 0) + w; });
  });
  Object.keys(cat).forEach(k => { cat[k] = clamp(cat[k] * 0.45, -1.6, 1.6); });
  Object.keys(fl).forEach(k => { fl[k] = clamp(fl[k] * 0.35, -1.2, 1.2); });
  FOOD_CAT_TILT = cat; FOOD_FLAVOR_TILT = fl;
}
function F_score(d, chosen) {
  const c = F_ctx();
  let s = 1;
  const p = FOOD.prefs[d.id];
  if (p && p.k === 'like') s += 2.2;
  else if (p && p.k === 'less') s *= 0.38;
  if (!p && FOOD.profile.personalize) s += 0.9;
  if (FOOD.profile.personalize) {
    s += (FOOD_CAT_TILT[d.cat] || 0);
    (d.flavor || []).forEach(f => { s += (FOOD_FLAVOR_TILT[f] || 0); });
  }
  if ((d.meals || []).indexOf(c.meal) >= 0) s += 0.5;
  if (F_tempActive(c)) {
    FOOD.temp.tags.forEach(tg => {
      if (!tg) return;
      if (tg === '清淡' && (d.flavor || []).indexOf('清淡') >= 0) s += 1.2;
      else if (tg === '辛辣' && (d.flavor || []).some(x => x === '麻辣' || x === '香辣')) s += 1.2;
      else if (tg === '热乎' && ((d.meals || []).indexOf('d') >= 0 || d.cat === 'soup' || d.cat === 'hot')) s += 0.8;
      else if (tg === '不吃面食' && (d.cat === 'mian' || (d.ing || []).indexOf('小麦') >= 0)) s *= 0.15;
      else if (['清淡', '辛辣', '热乎', '不吃面食'].indexOf(tg) < 0) {
        const hay = d.name + (d.ing || []).join('') + (d.flavor || []).join('');
        if (hay.indexOf(tg) >= 0) s += 1;
      }
    });
  }
  (chosen || []).forEach(o => {
    if (o.cat === d.cat) s *= 0.42;
    const shared = (o.ing || []).filter(x => (d.ing || []).indexOf(x) >= 0).length;
    if (shared >= 2) s *= 0.5;
    else if (shared === 1) s *= 0.82;
  });
  return Math.max(0.04, s);
}
function F_wpick(list) {
  const ws = list.map(d => Math.max(0.04, F_score(d)));
  let total = 0; ws.forEach(w => { total += w; });
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}
function F_select(list, n) {
  let pool = list.slice();
  const out = [];
  for (let i = 0; i < n && pool.length; i++) {
    let cands = pool;
    /* 探索位：前两格都命中“喜欢”时，最后一格优先没被点赞的菜（长期约 70/30）*/
    if (i === n - 1 && FOOD.profile.personalize && out.length && out.some(d => FOOD.prefs[d.id] && FOOD.prefs[d.id].k === 'like')) {
      const ex = pool.filter(d => !(FOOD.prefs[d.id] && FOOD.prefs[d.id].k === 'like'));
      if (ex.length) cands = ex;
    }
    const pick = F_wpick(cands);
    out.push(pick);
    pool = pool.filter(x => x !== pick);
  }
  return out;
}
function F_trimHist() {
  const c = F_ctx();
  FOOD.hist = FOOD.hist.filter(h => F_dayDiff(h.dk, c.tk) <= 20).slice(-600);
}
/* 生成 / 恢复当前餐次批次 */
function F_batch(force) {
  const c = F_ctx();
  const key = c.dk + '#' + c.meal;
  if (!force && FOOD.batch && FOOD.batch.key === key && Array.isArray(FOOD.batch.ids)) {
    const valid = FOOD.batch.ids.map(F_byId).filter(Boolean).filter(d =>
      !F_safety(d) && !F_disliked(d) && !(F_tempActive(c) && FOOD.temp.skip.indexOf(d.id) >= 0));
    if (valid.length === FOOD.batch.ids.length) {
      return { ids: valid.map(d => d.id), restored: true, level: FOOD.batch.level || 0, short: valid.length < 3 };
    }
    /* 条件变化后旧结果不再展示符合要求的菜 → 重新生成 */
  }
  let level = 0;
  let res = F_candidates(0);
  let list = res.list;
  while (list.length < 3 && level < 3) { level++; res = F_candidates(level); list = res.list; }
  const picked = F_select(list, 3);
  const ids = picked.map(d => d.id);
  FOOD.batch = { key, ids, level, at: Date.now() };
  FS('batch');
  ids.forEach(id => FOOD.hist.push({ id, dk: c.dk, mk: c.meal, at: Date.now() }));
  F_trimHist();
  FS('hist');
  return {
    ids, restored: false, level, short: ids.length < 3,
    blocked: res.blocked, unknown: res.unknown, cool: res.cool, mealMiss: res.mealMiss
  };
}
function F_invalidateBatch() {
  FOOD.batch = null;
  FS('batch');
}

/* ---------- 6. 素材（程序化占位图，不伪造实拍） ---------- */
const F_GLYPH = {
  noodle: '<path d="M4.4 15.5a7.6 5 0 0 0 15.2 0z"/><path d="M7 13.2c0-2 1.8-2.6 1.6-4.4"/><path d="M10.4 13.2c0-2 1.8-2.6 1.6-4.4"/><path d="M13.8 13.2c0-2 1.8-2.6 1.6-4.4"/>',
  rice: '<path d="M4.4 15a7.6 5 0 0 0 15.2 0z"/><path d="M6.6 13.4c1.4-3.4 4-4.8 5.4-4.8 2 0 4.4 1.8 5.4 4.8"/>',
  dish: '<ellipse cx="12" cy="13.6" rx="8.6" ry="3.6"/><ellipse cx="12" cy="13.6" rx="4.2" ry="1.7"/>',
  snack: '<path d="M7.6 9.4h8.8l1 8.4a2 2 0 0 1-2 2H8.6a2 2 0 0 1-2-2z"/><path d="M9.6 9.4V7.6a2.4 2.4 0 0 1 4.8 0v1.8"/>',
  hot: '<path d="M5 12h14a2 2 0 0 1-2 5.6H7A2 2 0 0 1 5 12z"/><path d="M9.4 12V9.4"/><path d="M14.6 12V9.4"/><path d="M8.6 7.4h6.8"/>',
  soup: '<path d="M4.4 14.4a7.6 4.4 0 0 0 15.2 0z"/><path d="M9.4 10.4c0-2.2 2.6-2.4 2.6-4.6"/><path d="M13.6 10.4c0-1.6 1.8-2 1.8-3.6"/>',
  bao: '<circle cx="12" cy="13.2" r="6"/><path d="M9.2 9.6l2.8 2.2 2.8-2.2"/><path d="M12 11.8v3.2"/>',
  sweet: '<path d="M7.4 9.6h9.2l-1 8.4a2 2 0 0 1-2 1.8h-3.2a2 2 0 0 1-2-1.8z"/><path d="M14.4 9.6l1.8-4"/><path d="M7.4 13h9.2"/>',
  fast: '<path d="M5.4 12.4a6.6 6.6 0 0 1 13.2 0z"/><path d="M5 14.6h14"/><path d="M6.4 17.4h11.2"/>',
  light: '<path d="M17.4 6.6c0 6.2-4.2 9.4-9.4 9.6 0-6.2 4.2-9.6 9.4-9.6z"/><path d="M8 16.4l6.4-6.4"/>'
};
const F_CAT_HUE = { mian: 28, rice: 36, dish: 12, snack: 44, hot: 4, soup: 30, bao: 38, sweet: 330, fast: 20, light: 130 };
function F_art(d, big) {
  const cat = FOOD_CATS.find(c => c.key === d.cat) || FOOD_CATS[0];
  const hue = F_CAT_HUE[d.cat] || 26;
  const glyph = F_GLYPH[cat.glyph] || F_GLYPH.dish;
  const h = big ? 'fo-art lg' : 'fo-art';
  const bg = 'linear-gradient(140deg,hsl(' + hue + ' 82% 95%),hsl(' + hue + ' 68% 87%))';
  return '<div class="' + h + '" style="background:' + bg + '">' +
    '<svg viewBox="0 0 24 24" width="' + (big ? 62 : 40) + '" height="' + (big ? 62 : 40) + '" fill="none" stroke="hsl(' + hue + ' 52% 34%)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + glyph + '</svg>' +
    (d.img ? '' : '') + '</div>';
}

/* ---------- 7. 视图 ---------- */
function F_loading() {
  return '<div class="top"><h1 class="h1">' + F_T('food.title', '今天吃什么', 'What to eat') + '</h1></div><div class="empty"><strong>' + F_T('food.loading', '正在准备美食库…', 'Loading…') + '</strong></div>';
}
function F_nav(title, fallback) { return backbar(title, fallback); }

function F_allergenChips(selected) {
  const on = selected || [];
  return '<div class="chips">' + FOOD_ALLERGENS.map(a =>
    '<button class="chip ' + (on.indexOf(a.key) >= 0 ? 'on' : '') + '" data-act="foodAllergyToggle" data-k="' + a.key + '">' + esc(a.name) + '</button>'
  ).join('') + '</div>';
}

function viewFoodOnboard() {
  const prof = FOOD.profile.region || {};
  const prov = FOOD_PROVINCES.find(p => p.name === prof.prov);
  const cities = prov ? prov.cities : [];
  return '<div class="top"><div><h1 class="h1">' + F_T('food.title', '今天吃什么', 'What to eat') + '</h1>' +
    '<div class="sub">' + F_T('food.intro', '先花一分钟设置地区和饮食限制，之后打开就能看到三个推荐。', 'Set your region and food limits once.') + '</div></div></div>' +
    '<div class="card pad" style="margin-top:12px">' +
      '<div class="fo-step">1</div>' +
      '<div class="fo-label">' + F_T('food.region', '常驻地区', 'Region') + '</div>' +
      '<div class="hint" style="margin:2px 0 10px">' + F_T('food.regionHint', '只用于提供地域特色背景，不会限制你能看到的美食，也不读取定位。', 'Only used as local flavor. No GPS.') + '</div>' +
      '<div class="grid2">' +
        '<div class="field"><div class="label">' + F_T('food.province', '省份', 'Province') + '</div><select id="food-prov">' +
          '<option value="">' + F_T('food.choose', '请选择', 'Select') + '</option>' +
          FOOD_PROVINCES.map(p => '<option value="' + esc(p.name) + '"' + (p.name === prof.prov ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') +
        '</select></div>' +
        '<div class="field"><div class="label">' + F_T('food.city', '城市', 'City') + '</div><select id="food-city">' +
          '<option value="">' + F_T('food.choose', '请选择', 'Select') + '</option>' +
          cities.map(c => '<option value="' + esc(c) + '"' + (c === prof.city ? ' selected' : '') + '>' + esc(c) + '</option>').join('') +
        '</select></div>' +
      '</div>' +
    '</div>' +
    '<div class="card pad" style="margin-top:12px">' +
      '<div class="fo-step">2</div>' +
      '<div class="fo-label">' + F_T('food.allergy', '过敏食物（严格过滤）', 'Allergies (hard filter)') + '</div>' +
      '<div class="hint" style="margin:2px 0 10px">' + F_T('food.allergyHint', '选中的过敏原相关菜品会被直接排除；配料信息不完整的菜品也会跳过，不会当成安全。', 'Matching dishes are excluded; incomplete ingredient info is skipped.') + '</div>' +
      F_allergenChips(FOOD.allergy.keys) +
      '<div class="hint" style="margin-top:10px">' + F_T('food.allergyWarn', '外出就餐仍请自行核实实际配料与交叉接触风险。', 'Please still verify with the restaurant.') + '</div>' +
    '</div>' +
    '<div class="card pad" style="margin-top:12px">' +
      '<div class="fo-step">3</div>' +
      '<div class="fo-label">' + F_T('food.dislike', '不喜欢的食物（可跳过）', 'Dislikes (optional)') + '</div>' +
      '<div class="hint" style="margin:2px 0 10px">' + F_T('food.dislikeHint', '可以填食材或口味，比如“香菜”“内脏”“甜”。只会降低推荐概率，和过敏严格区分。', 'Ingredients or flavors, e.g. cilantro. Only lowers priority.') + '</div>' +
      '<input class="input" id="food-dislike" placeholder="' + F_T('food.dislikePh', '香菜、内脏、甜（可留空）', 'cilantro, offal, sweet (optional)') + '" value="' + esc((FOOD.dislike.tags || []).join('、')) + '">' +
    '</div>' +
    '<div style="margin-top:16px"><button class="btn primary block" data-act="foodOnboardDone">' + F_T('food.start', '开始用', 'Start') + '</button></div>';
}

function F_card(d) {
  const catName = FOOD_CAT_NAME[d.cat] || '';
  return '<div class="fo-card" data-act="foodOpen" data-id="' + esc(d.id) + '">' +
    F_art(d) +
    '<div class="fo-card-b">' +
      '<div class="fo-name">' + esc(d.name) + '</div>' +
      '<div class="fo-desc">' + esc(d.desc || '') + '</div>' +
      '<div class="fo-tags"><span class="pill">' + esc(catName) + '</span>' +
        '<span class="pill accent">' + esc(F_srcName(d.src)) + '</span>' +
        (d.origin ? '<span class="pill">' + esc(d.origin) + '</span>' : '') + '</div>' +
    '</div></div>';
}

function viewFood() {
  if (!FOOD.ready) return F_loading();
  if (!FOOD.profile.onboarded) return viewFoodOnboard();
  const c = F_ctx();
  const b = F_batch(false);
  const dishes = b.ids.map(F_byId).filter(Boolean);
  const pick = (FOOD.batch && FOOD.batch.pick && dishes.some(d => d.id === FOOD.batch.pick)) ? F_byId(FOOD.batch.pick) : null;
  const reg = FOOD.profile.region || {};
  const where = [reg.prov, reg.city].filter(Boolean).join(' · ');

  let head = '<div class="top"><div><h1 class="h1">' + F_T('food.title', '今天吃什么', 'What to eat') + '</h1>' +
    '<div class="sub">' + esc(F_mealName(c.meal)) + (where ? ' · ' + esc(where) : '') + '</div></div>' +
    '<button class="icon-btn" data-act="goFoodSettings" aria-label="' + esc(F_T('food.settings', '设置', 'Settings')) + '">' + ico('settings', 20) + '</button></div>';

  let body = '';
  if (pick) {
    body += '<div class="card pad fo-lucky">' +
      '<div class="fo-lucky-t">' + F_T('food.lucky', '今日幸运美食', "Today's pick") + '</div>' +
      '<div class="fo-lucky-row">' + F_art(pick) + '<div><div class="fo-name">' + esc(pick.name) + '</div>' +
      '<div class="fo-desc">' + esc(pick.desc || '') + '</div></div></div>' +
      '<div class="fo-2btn"><button class="btn sm soft" data-act="foodDecide">' + F_T('food.again', '重新抽', 'Pick again') + '</button>' +
      '<button class="btn sm soft" data-act="foodSkipToday" data-id="' + esc(pick.id) + '">' + F_T('food.skipToday', '今天不想吃', 'Not today') + '</button>' +
      '<button class="btn sm primary" data-act="foodLogNow" data-id="' + esc(pick.id) + '">' + F_T('food.logIt', '记下我吃了', 'I ate this') + '</button></div></div>';
  }
  body += '<div class="fo-list">' + dishes.map(F_card).join('') + '</div>';

  if (b.short) {
    body += '<div class="notice warn" style="margin-top:12px">' + F_T('food.short', '当前符合条件的美食较少，可以尝试扩大推荐范围。', 'Few matches now. Try expanding.') +
      '<div style="margin-top:8px"><button class="btn sm soft" data-act="foodExpand">' + F_T('food.expand', '扩大推荐范围', 'Expand range') + '</button></div></div>';
  }
  const noteBits = [];
  if (b.level > 0) noteBits.push(F_T('food.levelNote', '已放宽条件（第 {n} 级）', 'Relaxed level {n}').replace('{n}', String(b.level)));
  if (b.blocked) noteBits.push(F_T('food.blockedNote', '因过敏设置跳过 {n} 道', 'Skipped {n} for allergies').replace('{n}', String(b.blocked)));
  if (b.unknown) noteBits.push(F_T('food.unknownNote', '其中 {n} 道配料信息不完整', '{n} with incomplete info').replace('{n}', String(b.unknown)));
  if (b.cool) noteBits.push(F_T('food.coolNote', '{n} 道因近 7 天推荐过而避开', '{n} in cooldown').replace('{n}', String(b.cool)));
  if (noteBits.length) body += '<div class="hint" style="margin-top:10px">' + noteBits.join(' · ') + '</div>';

  body += '<div class="fo-acts">' +
    '<button class="btn primary block" data-act="foodShuffle">' + ico('sparkles', 18) + ' ' + F_T('food.shuffle', '换一批', 'Shuffle') + '</button>' +
    '<div class="fo-2btn">' +
      '<button class="btn soft" data-act="foodDecide">' + ico('target', 18) + ' ' + F_T('food.decide', '帮我直接决定', 'Decide for me') + '</button>' +
      '<button class="btn soft" data-act="foodTemp">' + ico('flag', 18) + ' ' + F_T('food.temp', '今日口味', "Today's taste") + '</button>' +
    '</div>' +
    '<div class="fo-3btn">' +
      '<button class="btn soft sm" data-act="goFoodLogs">' + ico('checkcircle', 17) + ' ' + F_T('food.logs', '美食记录', 'Log') + '</button>' +
      '<button class="btn soft sm" data-act="goFoodProfile">' + ico('user', 17) + ' ' + F_T('food.profile', '我的画像', 'Profile') + '</button>' +
      '<button class="btn soft sm" data-act="goFoodMine">' + ico('layers', 17) + ' ' + F_T('food.mine', '我的美食库', 'My dishes') + '</button>' +
    '</div>' +
    (FOOD.profile.personalize ? '' : '<div class="hint" style="text-align:center">' + F_T('food.noPersonalize', '个性化推荐已关闭，当前只按安全 / 餐次 / 去重随机推荐。', 'Personalization off.') + '</div>') +
    '</div>';
  return head + body;
}

function F_statusText(d) {
  if (d.allergenStatus === 'k') {
    const list = (d.allergens || []).map(a => FOOD_ALLERGEN_NAME[a] || a).join('、');
    return { t: F_T('food.stK', '已知含有：', 'Contains: ') + (list || F_T('food.unknownItem', '—', '—')), c: 'danger' };
  }
  if (d.allergenStatus === 'n') return { t: F_T('food.stN', '已核实不含常见过敏原（仅限所核实范围）', 'No common allergens (verified scope)'), c: 'success' };
  return { t: F_T('food.stU', '过敏原未知或资料不完整，不能当作不含', 'Allergens unknown / incomplete'), c: 'warn' };
}
function F_reasons(d) {
  const c = F_ctx();
  const out = [];
  if ((d.meals || []).indexOf(c.meal) >= 0) out.push(F_T('food.rMeal', '适合当前餐次（{m}）', 'Fits {m}').replace('{m}', F_mealName(c.meal)));
  const p = FOOD.prefs[d.id];
  if (p && p.k === 'like') out.push(F_T('food.rLike', '你标记过喜欢这道菜', 'You liked this'));
  const catLikes = Object.keys(FOOD.prefs).filter(id => FOOD.prefs[id].k === 'like' && F_byId(id) && F_byId(id).cat === d.cat).length;
  if (catLikes >= 2) out.push(F_T('food.rCat', '你标记过喜欢的{m}有 {n} 道', 'You liked {n} {m}').replace('{m}', FOOD_CAT_NAME[d.cat]).replace('{n}', String(catLikes)));
  if (!F_histOf(d.id).recent && !p) out.push(F_T('food.rNew', '最近没推荐过，换个口味试试', 'Not shown recently'));
  if (d.src === 'local' && d.origin) out.push(F_T('food.rLocal', '来自 {o} 的地域特色', 'Local to {o}').replace('{o}', d.origin));
  if (F_tempActive(c)) out.push(F_T('food.rTemp', '符合今天设的临时口味', 'Matches today taste'));
  return out;
}
function F_prefRow(d) {
  const p = (FOOD.prefs[d.id] || {}).k;
  const b = (k, label) => '<button class="chip ' + (p === k ? 'on' : '') + '" data-act="foodPref" data-id="' + esc(d.id) + '" data-k="' + k + '">' + label + '</button>';
  return '<div class="chips">' + b('like', F_T('food.like', '喜欢', 'Like')) + b('neutral', F_T('food.neutral', '一般', 'So-so')) + b('less', F_T('food.less', '少推荐', 'Less')) + '</div>';
}

function viewFoodDetail(id) {
  if (!FOOD.ready) return F_loading();
  const d = F_byId(id);
  if (!d) return F_nav('', '/food') + emptyState('search', F_T('food.notFound', '没找到这道菜', 'Not found'), '');
  const st = F_statusText(d);
  const rs = F_reasons(d);
  return F_nav(F_T('food.detail', '美食详情', 'Dish detail'), '/food') +
    '<div class="fo-hero">' + F_art(d, true) + '</div>' +
    '<div style="margin-top:14px"><div class="fo-name big">' + esc(d.name) + '</div>' +
      '<div class="fo-tags" style="margin-top:8px"><span class="pill">' + esc(FOOD_CAT_NAME[d.cat] || '') + '</span>' +
      '<span class="pill accent">' + esc(F_srcName(d.src)) + '</span>' +
      (d.origin ? '<span class="pill">' + esc(d.origin) + '</span>' : '') +
      (d.verified === 'verified' ? '<span class="pill success">' + F_T('food.verified', '资料已核实', 'Verified') + '</span>' : '<span class="pill warn">' + F_T('food.partial', '部分资料', 'Partial') + '</span>') + '</div></div>' +
    '<div class="card pad" style="margin-top:12px"><div style="font-size:14px;line-height:1.75;color:var(--text2)">' + esc(d.desc || '') + '</div></div>' +
    (rs.length ? '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + F_T('food.why', '推荐理由', 'Why this') + '</div><div class="hint" style="margin-top:6px;line-height:1.7">' + rs.map(x => '· ' + esc(x)).join('<br>') + '</div></div>' : '') +
    '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + F_T('food.feedback', '你的反馈', 'Your feedback') + '</div>' +
      '<div class="hint" style="margin:4px 0 10px">' + F_T('food.feedbackHint', '反馈只影响推荐倾向；抽中或吃过都不等于喜欢。', 'Feedback only tunes recommendations.') + '</div>' +
      F_prefRow(d) + '</div>' +
    '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + F_T('food.allergen', '过敏原', 'Allergens') + '</div>' +
      '<div style="margin-top:8px"><span class="pill ' + st.c + '">' + esc(st.t) + '</span></div>' +
      '<div class="hint" style="margin-top:8px">' + F_T('food.allergenTip', '“未知”不等于不含，点餐前请自行核实配料。', 'Unknown is not the same as free of it.') + '</div></div>' +
    '<details class="card pad fo-more" style="margin-top:12px"><summary>' + F_T('food.more', '展开更多资料', 'More info') + '</summary>' +
      '<div style="margin-top:10px">' +
        '<div class="fo-kv"><b>' + F_T('food.ing', '主要食材', 'Ingredients') + '</b><span>' + esc((d.ing || []).join('、') || '—') + '</span></div>' +
        '<div class="fo-kv"><b>' + F_T('food.flavor', '风味', 'Flavor') + '</b><span>' + esc((d.flavor || []).join('、') || '—') + '</span></div>' +
        '<div class="fo-kv"><b>' + F_T('food.meals', '适用餐次', 'Meals') + '</b><span>' + esc((d.meals || []).map(F_mealName).join('、')) + '</span></div>' +
        '<div class="fo-kv"><b>' + F_T('food.origin', '起源地区', 'Origin') + '</b><span>' + esc(d.origin || '—') + '</span></div>' +
        '<div class="fo-kv"><b>' + F_T('food.source', '数据来源', 'Source') + '</b><span>' + esc(d.source || '—') + '</span></div>' +
        (d.story ? '<div style="margin-top:12px"><div class="fo-label">' + F_T('food.story', '美食故事', 'Story') + '</div><div style="font-size:14px;line-height:1.8;color:var(--text2);margin-top:6px">' + esc(d.story) + '</div></div>' : '') +
      '</div></details>' +
    '<div style="margin-top:14px"><button class="btn primary block" data-act="foodLogNow" data-id="' + esc(d.id) + '">' + F_T('food.logIt', '记下我吃了', 'I ate this') + '</button></div>';
}

function viewFoodProfile() {
  if (!FOOD.ready) return F_loading();
  const ids = Object.keys(FOOD.prefs);
  const like = ids.filter(id => FOOD.prefs[id].k === 'like' && F_byId(id));
  const neu = ids.filter(id => FOOD.prefs[id].k === 'neutral' && F_byId(id));
  const less = ids.filter(id => FOOD.prefs[id].k === 'less' && F_byId(id));
  const catStats = {};
  like.concat(neu, less).forEach(id => {
    const d = F_byId(id); if (!d) return;
    catStats[d.cat] = catStats[d.cat] || { like: 0, less: 0 };
    if (FOOD.prefs[id].k === 'like') catStats[d.cat].like++;
    if (FOOD.prefs[id].k === 'less') catStats[d.cat].less++;
  });
  const seen = FOOD.hist.filter((h, i, a) => a.findIndex(x => x.id === h.id) === i).length;
  const listBlock = (title, arr, emptyTxt) => '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + title + '（' + arr.length + '）</div>' +
    (arr.length ? '<div style="margin-top:8px">' + arr.map(id => {
      const d = F_byId(id);
      return '<div class="row"><div class="row-main"><div class="row-title">' + esc(d.name) + '</div>' +
        '<div class="row-sub">' + esc(FOOD_CAT_NAME[d.cat] || '') + (d.origin ? ' · ' + esc(d.origin) : '') + '</div></div>' +
        '<div class="row-end"><button class="btn sm soft" data-act="foodPrefClear" data-id="' + esc(id) + '">' + F_T('food.revert', '恢复', 'Reset') + '</button></div></div>';
    }).join('') + '</div>' : '<div class="hint" style="margin-top:6px">' + emptyTxt + '</div>') + '</div>';

  return F_nav(F_T('food.profileTitle', '我的美食画像', 'My food profile'), '/food') +
    '<div class="card pad" style="margin-top:12px">' +
      '<div class="row"><div class="row-main"><div class="row-title">' + F_T('food.personalize', '个性化推荐', 'Personalized') + '</div>' +
      '<div class="row-sub">' + F_T('food.personalizeSub', '长期目标约 70% 偏好 / 30% 探索。关闭后只按安全、餐次、去重随机推荐。', '70/30 long-term target.') + '</div></div>' +
      '<div class="row-end"><button class="switch ' + (FOOD.profile.personalize ? 'on' : '') + '" data-act="foodPersonalizeToggle" aria-label="toggle"></button></div></div>' +
    '</div>' +
    '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + F_T('food.stats', '看过与记录', 'Stats') + '</div>' +
      '<div class="fo-kv"><b>' + F_T('food.shownCount', '推荐过的不重复菜品', 'Distinct shown') + '</b><span>' + seen + '</span></div>' +
      '<div class="fo-kv"><b>' + F_T('food.logCount', '饮食记录', 'Food logs') + '</b><span>' + FOOD.logs.length + '</span></div>' +
      '<div class="fo-kv"><b>' + F_T('food.prefCount', '主动反馈', 'Feedbacks') + '</b><span>' + ids.length + '</span></div></div>' +
    listBlock(F_T('food.likes', '喜欢的菜品', 'Liked'), like, F_T('food.noLikes', '还没有标记喜欢的菜', 'None yet')) +
    listBlock(F_T('food.neutrals', '一般的菜品', 'So-so'), neu, F_T('food.noNeutrals', '没有记录', 'None')) +
    listBlock(F_T('food.lessList', '少推荐的菜品', 'Less'), less, F_T('food.noLess', '没有记录', 'None')) +
    '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + F_T('food.catTilt', '类别倾向', 'Category tilt') + '</div>' +
      (Object.keys(catStats).length ? Object.keys(catStats).map(k =>
        '<div class="fo-kv"><b>' + esc(FOOD_CAT_NAME[k]) + '</b><span>' + F_T('food.tiltVal', '喜欢 {a} · 少推荐 {b}', '{a} like / {b} less').replace('{a}', String(catStats[k].like)).replace('{b}', String(catStats[k].less)) + '</span></div>'
      ).join('') : '<div class="hint" style="margin-top:6px">' + F_T('food.noTilt', '还没有偏好数据', 'No data') + '</div>') +
    '</div>' +
    '<div style="margin-top:14px"><button class="btn soft block" data-act="foodClearPrefs">' + F_T('food.clearPrefs', '清除普通偏好数据（不影响过敏限制）', 'Clear preference data') + '</button></div>';
}

function viewFoodLogs() {
  if (!FOOD.ready) return F_loading();
  const list = FOOD.logs.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.at || 0) - (a.at || 0));
  const groups = {};
  list.forEach(l => { (groups[l.date || '—'] = groups[l.date || '—'] || []).push(l); });
  let body = F_nav(F_T('food.logsTitle', '我的美食记录', 'Food log'), '/food');
  body += '<div class="hint" style="margin:10px 2px">' + F_T('food.logsHint', '这里只记录你实际吃过的。推荐、抽中、选择都不会自动写入。', 'Only what you actually ate.') + '</div>';
  Object.keys(groups).sort().reverse().forEach(date => {
    body += '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + esc(date) + '</div>' +
      groups[date].map(l => '<div class="row"><div class="row-main"><div class="row-title">' + esc(l.name) + '</div>' +
        '<div class="row-sub">' + (l.fromRec ? F_T('food.fromRec', '来自当天推荐', 'From recommendation') : F_T('food.manual', '手动记录', 'Manual')) + '</div></div>' +
        '<div class="row-end"><button class="icon-btn sm" data-act="foodLogDel" data-id="' + esc(l.id) + '">' + ico('trash', 17) + '</button></div></div>').join('') + '</div>';
  });
  if (!list.length) body += emptyState('checkcircle', F_T('food.noLogs', '还没有饮食记录', 'No logs yet'), F_T('food.noLogsSub', '吃过什么点一下就能记下来', 'Tap to add'));
  body += '<div style="margin-top:14px"><button class="btn primary block" data-act="foodLogNew">' + F_T('food.logNew', '记一条', 'Add a log') + '</button></div>';
  return body;
}

function viewFoodMine() {
  if (!FOOD.ready) return F_loading();
  let body = F_nav(F_T('food.mineTitle', '我的美食库', 'My dishes'), '/food');
  body += '<div class="hint" style="margin:10px 2px">' + F_T('food.mineHint', '自己添加的菜也会做过敏安全检查，和公共库同等进入候选，不加权重。', 'Your dishes get the same safety checks.') + '</div>';
  if (FOOD.mine.length) {
    body += '<div class="card pad" style="margin-top:12px">' + FOOD.mine.map(m => {
      const d = F_mineDish(m);
      const st = F_safety(d);
      return '<div class="row"><div class="row-main"><div class="row-title">' + esc(m.name) + '</div>' +
        '<div class="row-sub">' + esc(FOOD_CAT_NAME[m.cat] || '') +
        (st === 'allergy' ? ' · <span style="color:var(--danger)">' + F_T('food.mineBlocked', '含过敏原，已排除', 'Allergy, excluded') + '</span>' : '') +
        (st === 'unknown' ? ' · <span style="color:var(--warn)">' + F_T('food.mineUnknown', '配料未知，已跳过', 'Unknown ingredients') + '</span>' : '') +
        (m.enabled === false ? ' · ' + F_T('food.mineOff', '未参与推荐', 'Not in pool') : '') + '</div></div>' +
        '<div class="row-end"><button class="switch ' + (m.enabled !== false ? 'on' : '') + '" data-act="foodMineToggle" data-id="' + esc(m.id) + '" aria-label="toggle"></button>' +
        '<button class="icon-btn sm" data-act="foodMineDel" data-id="' + esc(m.id) + '">' + ico('trash', 17) + '</button></div></div>';
    }).join('') + '</div>';
  } else {
    body += emptyCard('layers', F_T('food.mineEmpty', '还没有自己添加的菜', 'No dishes yet'), F_T('food.mineEmptySub', '常吃的外卖、食堂菜都可以加进来', 'Add what you often eat'), '');
  }
  body += '<div style="margin-top:14px"><button class="btn primary block" data-act="foodMineNew">' + F_T('food.mineNew', '添加一道菜', 'Add a dish') + '</button></div>';
  return body;
}

function viewFoodSettings() {
  if (!FOOD.ready) return F_loading();
  const prof = FOOD.profile.region || {};
  const prov = FOOD_PROVINCES.find(p => p.name === prof.prov);
  const cities = prov ? prov.cities : [];
  return F_nav(F_T('food.settings', '设置', 'Settings'), '/food') +
    '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + F_T('food.region', '常驻地区', 'Region') + '</div>' +
      '<div class="grid2" style="margin-top:10px">' +
        '<div class="field"><div class="label">' + F_T('food.province', '省份', 'Province') + '</div><select id="food-prov">' +
          '<option value="">' + F_T('food.choose', '请选择', 'Select') + '</option>' +
          FOOD_PROVINCES.map(p => '<option value="' + esc(p.name) + '"' + (p.name === prof.prov ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select></div>' +
        '<div class="field"><div class="label">' + F_T('food.city', '城市', 'City') + '</div><select id="food-city">' +
          '<option value="">' + F_T('food.choose', '请选择', 'Select') + '</option>' +
          cities.map(c => '<option value="' + esc(c) + '"' + (c === prof.city ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></div>' +
      '</div>' +
      '<div style="margin-top:10px"><button class="btn soft block" data-act="foodRegionSave">' + F_T('food.save', '保存', 'Save') + '</button></div></div>' +
    '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + F_T('food.allergy', '过敏食物（严格过滤）', 'Allergies') + '</div>' +
      '<div style="margin-top:10px">' + F_allergenChips(FOOD.allergy.keys) + '</div>' +
      '<div style="margin-top:10px"><button class="btn soft block" data-act="foodAllergySave">' + F_T('food.save', '保存', 'Save') + '</button></div></div>' +
    '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + F_T('food.dislike', '不喜欢的食物', 'Dislikes') + '</div>' +
      '<input class="input" id="food-dislike" style="margin-top:10px" placeholder="' + F_T('food.dislikePh', '香菜、内脏、甜（可留空）', 'cilantro, offal') + '" value="' + esc((FOOD.dislike.tags || []).join('、')) + '">' +
      '<div style="margin-top:10px"><button class="btn soft block" data-act="foodDislikeSave">' + F_T('food.save', '保存', 'Save') + '</button></div></div>' +
    '<div class="card pad" style="margin-top:12px"><div class="fo-label">' + F_T('food.dataTitle', '数据管理', 'Data') + '</div>' +
      '<div class="hint" style="margin:6px 0 10px">' + F_T('food.dataHint', '所有数据只存在这台设备本地，不上传服务器。各类数据独立清除。', 'All data stays on this device.') + '</div>' +
      '<button class="btn soft block" data-act="foodClearHist" style="margin-bottom:8px">' + F_T('food.clearHist', '清除推荐历史（不影响饮食记录）', 'Clear recommendation history') + '</button>' +
      '<button class="btn soft block" data-act="foodClearLogs" style="margin-bottom:8px">' + F_T('food.clearLogs', '清除饮食记录', 'Clear food logs') + '</button>' +
      '<button class="btn soft block" data-act="foodClearMine" style="margin-bottom:8px">' + F_T('food.clearMine', '清空我的美食库（不影响饮食记录）', 'Clear my dishes') + '</button>' +
      '<button class="btn danger block" data-act="foodResetAll">' + F_T('food.resetAll', '重置本功能全部数据', 'Reset this feature') + '</button></div>' +
    '<div class="hint" style="margin:12px 2px 0">' + F_T('food.dbInfo', '公共美食库共 {n} 道菜；其中当前城市与所在省的地方特色 {m} 道，全国常见与日常大众 {k} 道。', '{n} dishes: {m} local, {k} national.').replace('{n}', String(FOOD_DB.length)).replace('{m}', String(F_localSet().length)).replace('{k}', String(FOOD_DB.length - 130)) + '</div>';
}

/* ---------- 8. 动作 ---------- */
function F_renderIfFood() {
  const r = routeInfo();
  if (r.name.indexOf('food') === 0) render();
}
function F_saveDislikeInput() {
  const v = inputVal('food-dislike');
  FOOD.dislike.tags = v ? v.split(/[、,，\s]+/).map(x => x.trim()).filter(Boolean) : [];
  FS('dislike');
}
function F_allergyToggle(k) {
  const i = FOOD.allergy.keys.indexOf(k);
  if (i >= 0) FOOD.allergy.keys.splice(i, 1); else FOOD.allergy.keys.push(k);
  FS('allergy');
  F_invalidateBatch();
  $$('[data-act="foodAllergyToggle"]').forEach(b => b.classList.toggle('on', FOOD.allergy.keys.indexOf(b.dataset.k) >= 0));
}

function F_logDish(id, fromRec) {
  const d = F_byId(id);
  if (!d) return;
  FOOD.logs.push({ id: uid(), dishId: d.id, name: d.name, date: ymd(new Date()), fromRec: !!fromRec, at: Date.now() });
  FS('logs');
  toast(F_T('food.logged', '已记下：' + d.name, 'Logged: ' + d.name));
  if (routeInfo().name.indexOf('food') === 0) render();
}

function FoodAction(act, el) {
  const ds = el.dataset || {};
  switch (act) {
    /* 首次引导 */
    case 'foodOnboardDone': {
      const prov = inputVal('food-prov');
      if (!prov) { toast(F_T('food.needRegion', '先选一下省份', 'Pick a province')); return true; }
      FOOD.profile.region = { prov, city: inputVal('food-city') };
      F_saveDislikeInput();
      FOOD.profile.onboarded = true;
      FS('profile'); FS('dislike'); FS('allergy');
      F_invalidateBatch();
      render();
      return true;
    }
    case 'foodAllergyToggle': F_allergyToggle(ds.k); return true;

    /* 推荐 / 抽选 */
    case 'foodShuffle': {
      F_batch(true);
      render();
      toast(F_T('food.shuffled', '换了一批', 'Shuffled'));
      return true;
    }
    case 'foodDecide': {
      const c = F_ctx();
      if (!FOOD.batch || FOOD.batch.key !== c.dk + '#' + c.meal) F_batch(false);
      const ids = (FOOD.batch && FOOD.batch.ids) || [];
      if (!ids.length) { toast(F_T('food.noCand', '当前没有可用候选', 'No candidates')); return true; }
      const id = ids[Math.floor(Math.random() * ids.length)];
      FOOD.batch.pick = id;
      FOOD.batch.pickAt = Date.now();
      FS('batch');
      FOOD.sels.push({ id, dk: c.dk, mk: c.meal, kind: 'pick', at: Date.now() });
      FS('sels');
      render();
      return true;
    }
    case 'foodSkipToday': {
      const c = F_ctx();
      if (!F_tempActive(c)) FOOD.temp = { dk: c.tk, tags: [], skip: [] };
      if (FOOD.temp.skip.indexOf(ds.id) < 0) FOOD.temp.skip.push(ds.id);
      FS('temp');
      if (FOOD.batch) { FOOD.batch.pick = null; }
      F_invalidateBatch();
      render();
      toast(F_T('food.skipDone', '今天不再推荐这道', 'Hidden for today'));
      return true;
    }
    case 'foodExpand': {
      if (FOOD.batch) FOOD.batch.level = Math.min(3, (FOOD.batch.level || 0) + 1);
      F_batch(true);
      render();
      toast(F_T('food.expanded', '已扩大当前批次范围', 'Expanded'));
      return true;
    }

    /* 口味 */
    case 'foodTemp': {
      const c = F_ctx();
      const on = F_tempActive(c) ? FOOD.temp.tags : [];
      const tags = ['清淡', '辛辣', '热乎', '不吃面食'];
      openSheet(F_T('food.tempTitle', '今天想吃点什么口味', "Today's taste"),
        '<div class="hint" style="margin-bottom:10px">' + F_T('food.tempHint', '只在今天有效，不影响长期画像；过敏限制优先级最高。', 'Today only. Allergies still come first.') + '</div>' +
        '<div class="chips" id="food-temp-chips">' + tags.map(x =>
          '<button class="chip ' + (on.indexOf(x) >= 0 ? 'on' : '') + '" data-act="foodTempToggle" data-tag="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div>' +
        '<div class="field" style="margin-top:12px"><div class="label">' + F_T('food.tempCustom', '自定义', 'Custom') + '</div>' +
        '<input class="input" id="food-temp-custom" placeholder="' + F_T('food.tempCustomPh', '比如：想吃汤的、想吃米饭', 'e.g. soup, rice') + '"></div>',
        '<button class="btn" data-act="foodTempClear">' + F_T('food.tempClear', '清空', 'Clear') + '</button>' +
        '<button class="btn primary" data-act="foodTempSave">' + F_T('food.save', '保存', 'Save') + '</button>');
      return true;
    }
    case 'foodTempToggle': {
      const c = F_ctx();
      if (!F_tempActive(c)) FOOD.temp = { dk: c.tk, tags: [], skip: FOOD.temp.dk === c.tk ? FOOD.temp.skip : [] };
      const tag = ds.tag;
      const i = FOOD.temp.tags.indexOf(tag);
      if (i >= 0) FOOD.temp.tags.splice(i, 1); else FOOD.temp.tags.push(tag);
      FS('temp');
      el.classList.toggle('on');
      return true;
    }
    case 'foodTempSave': {
      const c = F_ctx();
      if (!F_tempActive(c)) FOOD.temp = { dk: c.tk, tags: [], skip: [] };
      const custom = inputVal('food-temp-custom');
      if (custom && FOOD.temp.tags.indexOf(custom) < 0) FOOD.temp.tags.push(custom);
      FS('temp');
      F_invalidateBatch();
      closeSheet(true);
      render();
      return true;
    }
    case 'foodTempClear': {
      FOOD.temp = { dk: F_ctx().tk, tags: [], skip: [] };
      FS('temp');
      F_invalidateBatch();
      closeSheet(true);
      render();
      return true;
    }

    /* 反馈 */
    case 'foodPref': {
      const k = ds.k;
      if (k === 'less') { F_lessSheet(ds.id); return true; }
      FOOD.prefs[ds.id] = { k, at: Date.now() };
      F_tilts(); FS('prefs');
      if (!FOOD.profile.personalize) { /* 关闭个性化时仍保存，但不影响推荐 */ }
      toast(F_T('food.prefSaved', '已记录反馈', 'Saved'));
      F_renderIfFood();
      return true;
    }
    case 'foodPrefClear': {
      delete FOOD.prefs[ds.id];
      F_tilts(); FS('prefs');
      render();
      return true;
    }
    case 'foodPrefLessToday': {
      const c = F_ctx();
      if (!F_tempActive(c)) FOOD.temp = { dk: c.tk, tags: [], skip: [] };
      if (FOOD.temp.skip.indexOf(ds.id) < 0) FOOD.temp.skip.push(ds.id);
      FS('temp');
      F_invalidateBatch();
      closeSheet(true); render();
      return true;
    }
    case 'foodPrefLessForever': {
      FOOD.prefs[ds.id] = { k: 'less', at: Date.now() };
      F_tilts(); FS('prefs');
      closeSheet(true);
      F_invalidateBatch();
      render();
      toast(F_T('food.lessSaved', '以后少推荐这道', 'Less of this'));
      return true;
    }

    /* 记录 */
    case 'foodLogNow': F_logDish(ds.id, true); return true;
    case 'foodLogNew': {
      openSheet(F_T('food.logNew', '记一条饮食记录', 'Add a log'),
        '<div class="field"><div class="label">' + F_T('food.logName', '吃了什么', 'What') + '<span class="req">*</span></div>' +
        '<input class="input" id="food-log-name" placeholder="' + F_T('food.logNamePh', '比如：番茄鸡蛋面', 'e.g. tomato egg noodles') + '"></div>' +
        '<div class="field" style="margin-top:12px"><div class="label">' + F_T('food.logDate', '日期', 'Date') + '</div>' +
        '<input class="input" type="date" id="food-log-date" value="' + ymd(new Date()) + '"></div>' +
        '<div class="hint" style="margin-top:10px">' + F_T('food.logHint', '同一道菜可以记录多次。', 'Same dish can be logged many times.') + '</div>',
        '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
        '<button class="btn primary" data-act="foodLogSave">' + F_T('food.save', '保存', 'Save') + '</button>');
      return true;
    }
    case 'foodLogSave': {
      const name = inputVal('food-log-name');
      if (!name) { toast(t('msg.nameRequired')); return true; }
      const date = inputVal('food-log-date') || ymd(new Date());
      FOOD.logs.push({ id: uid(), name, date, fromRec: false, at: Date.now() });
      FS('logs');
      closeSheet(true); render();
      toast(t('common.saved'));
      return true;
    }
    case 'foodLogDel': {
      askConfirm(F_T('food.logsTitle', '我的美食记录', 'Food log'), t('common.deleteConfirm'), t('common.delete'), () => {
        FOOD.logs = FOOD.logs.filter(x => x.id !== ds.id);
        FS('logs'); render(); toast(t('courses.deleted'));
      }, true);
      return true;
    }

    /* 我的美食库 */
    case 'foodMineNew': {
      openSheet(F_T('food.mineNew', '添加一道菜', 'Add a dish'),
        '<div class="field"><div class="label">' + F_T('food.dishName', '菜名', 'Name') + '<span class="req">*</span></div>' +
        '<input class="input" id="food-mine-name" placeholder="' + F_T('food.dishNamePh', '比如：食堂红烧肉', 'e.g. cafeteria braised pork') + '"></div>' +
        '<div class="field" style="margin-top:12px"><div class="label">' + F_T('food.dishCat', '类别', 'Category') + '</div>' +
        selectHtml('food-mine-cat', FOOD_CATS.map(c => ({ v: c.key, l: c.name })), 'dish') + '</div>' +
        '<div class="field" style="margin-top:12px"><div class="label">' + F_T('food.dishFlavor', '口味标签', 'Flavor tags') + '</div>' +
        '<input class="input" id="food-mine-flavor" placeholder="' + F_T('food.dishFlavorPh', '咸鲜、家常（用、分隔）', 'savory, home-style') + '"></div>' +
        '<div class="field" style="margin-top:12px"><div class="label">' + F_T('food.dishIng', '主要食材', 'Main ingredients') + '</div>' +
        '<input class="input" id="food-mine-ing" placeholder="' + F_T('food.dishIngPh', '猪肉、土豆（用、分隔）', 'pork, potato') + '"></div>' +
        '<div class="field" style="margin-top:12px"><div class="label">' + F_T('food.dishAllergen', '含有的过敏原', 'Allergens') + '</div>' +
        '<div class="chips" id="food-mine-all">' + FOOD_ALLERGENS.map(a =>
          '<button class="chip" data-act="foodMineAllToggle" data-k="' + a.key + '">' + esc(a.name) + '</button>').join('') + '</div>' +
        '<div class="hint" style="margin-top:8px">' + F_T('food.dishAllergenTip', '不确定就留空，会按“未知”处理并被过敏过滤跳过，不会当成安全。', 'Leave blank if unsure — treated as unknown.') + '</div></div>',
        '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
        '<button class="btn primary" data-act="foodMineSave">' + F_T('food.save', '保存', 'Save') + '</button>');
      return true;
    }
    case 'foodMineAllToggle': {
      el.classList.toggle('on');
      return true;
    }
    case 'foodMineSave': {
      const name = inputVal('food-mine-name');
      if (!name) { toast(t('msg.nameRequired')); return true; }
      const dup = FOOD.mine.find(m => m.name === name);
      if (dup) { toast(F_T('food.dishDup', '美食库里已经有这道菜了', 'Already exists')); return true; }
      const parts = v => v ? v.split(/[、,，\s]+/).map(x => x.trim()).filter(Boolean) : [];
      const all = $$('#food-mine-all .chip.on').map(b => b.dataset.k);
      FOOD.mine.push({
        id: 'um_' + uid(), name, cat: inputVal('food-mine-cat') || 'dish',
        flavor: parts(inputVal('food-mine-flavor')), ing: parts(inputVal('food-mine-ing')),
        allergens: all, allergenStatus: all.length ? 'k' : 'u',
        enabled: true, at: Date.now()
      });
      FS('mine');
      closeSheet(true); render();
      toast(t('common.saved'));
      return true;
    }
    case 'foodMineToggle': {
      const m = FOOD.mine.find(x => x.id === ds.id);
      if (!m) return true;
      m.enabled = m.enabled === false;
      FS('mine');
      if (!m.enabled) F_invalidateBatch();
      render();
      return true;
    }
    case 'foodMineDel': {
      askConfirm(F_T('food.mineTitle', '我的美食库', 'My dishes'), t('common.deleteConfirm') + '\n' + F_T('food.mineDelNote', '饮食记录里的同名记录会保留。', 'Food logs stay.'), t('common.delete'), () => {
        FOOD.mine = FOOD.mine.filter(x => x.id !== ds.id);
        FS('mine'); render(); toast(t('courses.deleted'));
      }, true);
      return true;
    }

    /* 设置 */
    case 'foodRegionSave': {
      const prov = inputVal('food-prov');
      if (!prov) { toast(F_T('food.needRegion', '先选一下省份', 'Pick a province')); return true; }
      FOOD.profile.region = { prov, city: inputVal('food-city') };
      FS('profile');
      F_invalidateBatch();
      toast(t('common.saved'));
      return true;
    }
    case 'foodAllergySave': {
      FS('allergy');
      F_invalidateBatch();
      toast(t('common.saved'));
      render();
      return true;
    }
    case 'foodDislikeSave': {
      F_saveDislikeInput();
      F_invalidateBatch();
      toast(t('common.saved'));
      render();
      return true;
    }
    case 'foodPersonalizeToggle': {
      FOOD.profile.personalize = !FOOD.profile.personalize;
      FS('profile');
      if (!FOOD.profile.personalize) F_invalidateBatch();
      render();
      return true;
    }
    case 'foodClearPrefs': {
      askConfirm(F_T('food.clearPrefs', '清除普通偏好数据', 'Clear prefs'), F_T('food.clearPrefsWarn', '会清掉喜欢 / 一般 / 少推荐记录，不影响过敏设置和饮食记录。', 'Won\'t touch allergies or logs.'), t('common.delete'), () => {
        FOOD.prefs = {}; F_tilts(); FS('prefs');
        closeSheet(true); render(); toast(t('data.cleared'));
      }, true);
      return true;
    }
    case 'foodClearHist': {
      askConfirm(F_T('food.clearHist', '清除推荐历史', 'Clear history'), F_T('food.clearHistWarn', '只清推荐与抽选记录，不影响饮食记录。', 'Logs stay.'), t('common.delete'), () => {
        FOOD.hist = []; FOOD.sels = []; FOOD.batch = null;
        FS('hist'); FS('sels'); FS('batch');
        closeSheet(true); render(); toast(t('data.cleared'));
      }, true);
      return true;
    }
    case 'foodClearLogs': {
      askConfirm(F_T('food.clearLogs', '清除饮食记录', 'Clear logs'), t('common.deleteConfirm'), t('common.delete'), () => {
        FOOD.logs = []; FS('logs');
        closeSheet(true); render(); toast(t('data.cleared'));
      }, true);
      return true;
    }
    case 'foodClearMine': {
      askConfirm(F_T('food.clearMine', '清空我的美食库', 'Clear my dishes'), F_T('food.clearMineWarn', '只清自己添加的菜，饮食记录保留。', 'Logs stay.'), t('common.delete'), () => {
        FOOD.mine = []; FS('mine');
        closeSheet(true); render(); toast(t('data.cleared'));
      }, true);
      return true;
    }
    case 'foodResetAll': {
      askConfirm(F_T('food.resetAll', '重置本功能全部数据', 'Reset'), F_T('food.resetAllWarn', '会清空地区、过敏、偏好、历史、记录和个人菜品。课程表等原有功能不受影响。', 'Only this feature. Other data untouched.'), t('common.confirm'), () => {
        FOOD.profile = { region: { prov: '', city: '' }, onboarded: false, personalize: true };
        FOOD.allergy = { keys: [], note: '' };
        FOOD.dislike = { tags: [] };
        FOOD.prefs = {}; FOOD.hist = []; FOOD.sels = []; FOOD.logs = []; FOOD.mine = [];
        FOOD.temp = { dk: '', tags: [], skip: [] }; FOOD.batch = null;
        F_tilts();
        ['profile', 'allergy', 'dislike', 'prefs', 'hist', 'sels', 'logs', 'mine', 'temp', 'batch'].forEach(FS);
        closeSheet(true); render(); toast(t('data.cleared'));
      }, true);
      return true;
    }

    /* 导航 */
    case 'foodOpen': go('/fooddetail/' + ds.id); return true;
    case 'goFoodLogs': go('/foodlogs'); return true;
    case 'goFoodProfile': go('/foodprofile'); return true;
    case 'goFoodMine': go('/foodmine'); return true;
    case 'goFoodSettings': go('/foodsettings'); return true;
    default: return false;
  }
}

function F_lessSheet(id) {
  const d = F_byId(id);
  openSheet(F_T('food.lessTitle', '少推荐这道菜', 'Less of this'),
    '<div class="hint" style="margin-bottom:12px">' + esc(d ? d.name : '') + ' · ' + F_T('food.lessHint', '选一种：只影响今天，或降低长期权重（仍保留少量出现机会）。', 'Today only or long-term lower weight.') + '</div>',
    '<button class="btn soft" data-act="foodPrefLessToday" data-id="' + esc(id) + '">' + F_T('food.lessToday', '今天不想吃', 'Not today') + '</button>' +
    '<button class="btn primary" data-act="foodPrefLessForever" data-id="' + esc(id) + '">' + F_T('food.lessForever', '以后少推荐', 'Less later') + '</button>');
}

/* ---------- 9. 事件（独立监听，不改动原 bindEvents） ---------- */
document.addEventListener('change', e => {
  const el = e.target;
  if (!el || !el.id) return;
  if (el.id === 'food-prov') {
    const prof = FOOD.profile.region || {};
    const prov = FOOD_PROVINCES.find(p => p.name === el.value);
    const citySel = document.getElementById('food-city');
    if (citySel) {
      citySel.innerHTML = '<option value="">' + F_T('food.choose', '请选择', 'Select') + '</option>' +
        ((prov && prov.cities) || []).map(c => '<option value="' + esc(c) + '"' + (c === prof.city ? ' selected' : '') + '>' + esc(c) + '</option>').join('');
    }
    return;
  }
  if (el.id === 'food-dislike') {
    F_saveDislikeInput();
    F_invalidateBatch();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (!FOOD.ready) return;
  const r = routeInfo();
  if (r.name.indexOf('food') === 0) {
    /* 回到前台重新识别餐次：餐次变了就重新取批次 */
    const c = F_ctx();
    if (FOOD.batch && FOOD.batch.key !== c.dk + '#' + c.meal) F_batch(false);
    render();
  }
});

window.FoodInit = FoodInit;
window.FoodAction = FoodAction;
