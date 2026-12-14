/* ============================================================
   9. 外观 / 主题应用
   ============================================================ */
function effectiveDark(mode) {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; }
}
function applyTheme() {
  const st = S.state.settings;
  const theme = THEMES[st.theme] || THEMES.sky;
  const dark = effectiveDark(st.mode);
  const p = dark ? theme.dark : theme.light;
  const root = document.documentElement;
  const set = (k, v) => root.style.setProperty(k, v);
  set('--bg', p.bg); set('--card', p.card); set('--card2', p.card2);
  set('--text', p.text); set('--text2', p.text2); set('--text3', p.text3);
  set('--accent', p.accent); set('--accent-soft', p.soft);
  set('--accent-ink', readableInk(p.accent));
  set('--border', p.border);
  set('--nav', hexA(p.card, dark ? 0.82 : 0.86));
  set('--shadow', dark ? '0 2px 14px rgba(0,0,0,.28)' : '0 2px 12px rgba(24,48,96,.055)');
  root.dataset.dark = dark ? 'true' : 'false';
  root.style.colorScheme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', p.bg);
}
function readableInk(hex) {
  hex = String(hex).replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#1A1A1A' : '#FFFFFF';
}
function themePreview(id) {
  const th = THEMES[id];
  const dark = id === 'midnight' ? true : effectiveDark(S.state.settings.mode);
  const p = dark ? th.dark : th.light;
  return '<div class="theme-prev" style="background:' + p.bg + ';border:1px solid ' + p.border + '">' +
    '<div class="bar" style="background:' + p.text + ';opacity:.85"></div>' +
    '<div class="bar w2" style="background:' + p.text3 + '"></div>' +
    '<div class="blk" style="background:' + p.card + ';border:1px solid ' + p.border + '">' +
      '<div style="display:flex;gap:4px;align-items:center;padding:5px 6px">' +
        '<i style="width:14px;height:14px;border-radius:4px;background:' + p.accent + ';display:block"></i>' +
        '<i style="height:5px;width:26px;border-radius:3px;background:' + (dark ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.18)') + ';display:block"></i>' +
        '<i style="height:5px;width:5px;border-radius:50%;background:' + p.accent + ';display:block;margin-left:auto"></i>' +
      '</div>' +
    '</div>' +
    '<div class="dots">' +
      '<i style="background:' + p.accent + '"></i><i style="background:' + p.text3 + '"></i><i style="background:' + p.card + ';border:1px solid ' + p.border + '"></i>' +
    '</div></div>';
}

/* ============================================================
   10. 页面骨架 / 路由
   ============================================================ */
const TABS = [
  { key: 'home', icon: 'home', label: 'nav.home' },
  { key: 'courses', icon: 'book', label: 'nav.courses' },
  { key: 'schedule', icon: 'calendar', label: 'nav.schedule' },
  { key: 'todos', icon: 'checkcircle', label: 'nav.todos' },
  { key: 'me', icon: 'user', label: 'nav.me' }
];
const SUB_ROUTE_TO_TAB = {
  semesters: 'me', periods: 'me', categories: 'me', clubs: 'me', exams: 'me', goals: 'me',
  themes: 'me', language: 'me', notify: 'me', data: 'me', about: 'me', import: 'courses'
};
function tabbar(active) {
  return '<nav class="tabbar"><div class="tabbar-in">' + TABS.map(x =>
    '<a class="tab ' + (x.key === active ? 'on' : '') + '" href="#/' + x.key + '">' + ico(x.icon, 23) + '<span>' + t(x.label) + '</span></a>'
  ).join('') + '</div></nav>';
}
function routeInfo() {
  const hash = (location.hash || '').replace(/^#/, '') || '/home';
  const parts = hash.split('/').filter(Boolean);
  return { name: parts[0] || 'home', arg: parts[1] || '', raw: hash };
}
function go(path) {
  if (location.hash === '#' + path) { render(); return; }
  location.hash = path;
}
function pageHead(title, subtitle, right) {
  return '<div class="top"><div><h1 class="h1">' + esc(title) + '</h1>' +
    (subtitle ? '<div class="sub">' + subtitle + '</div>' : '') + '</div>' +
    (right || '') + '</div>';
}
function backbar(title, fallback) {
  return '<div class="backbar"><button data-act="backTo" data-fallback="' + (fallback || '/me') + '">' + ico('left', 20) + '<span>' + t('common.back') + '</span></button></div>';
}
function emptyState(iconName, title, sub) {
  return '<div class="empty">' + ico(iconName || 'layers', 40) +
    '<strong>' + esc(title) + '</strong>' + (sub ? '<div>' + esc(sub) + '</div>' : '') + '</div>';
}
function emptyCard(iconName, title, sub, actionHtml) {
  return '<div class="card pad" style="text-align:center">' +
    '<div style="display:grid;place-items:center;width:52px;height:52px;border-radius:16px;background:var(--accent-soft);color:var(--accent);margin:8px auto 12px">' + ico(iconName, 26) + '</div>' +
    '<div style="font-size:15.5px;font-weight:650">' + esc(title) + '</div>' +
    (sub ? '<div style="font-size:13px;color:var(--text3);margin-top:6px;line-height:1.6">' + esc(sub) + '</div>' : '') +
    (actionHtml ? '<div style="margin-top:16px">' + actionHtml + '</div>' : '') + '</div>';
}

function render() {
  if (!S.state) return;
  const r = routeInfo();
  const activeTab = TABS.some(x => x.key === r.name) ? r.name : (SUB_ROUTE_TO_TAB[r.name] || 'home');
  let body = '';
  try {
    switch (r.name) {
      case 'home': body = viewHome(); break;
      case 'food': body = viewFood(); break;
      case 'fooddetail': body = viewFoodDetail(r.arg); break;
      case 'foodprofile': body = viewFoodProfile(); break;
      case 'foodlogs': body = viewFoodLogs(); break;
      case 'foodmine': body = viewFoodMine(); break;
      case 'foodsettings': body = viewFoodSettings(); break;
      case 'courses': body = viewCourses(); break;
      case 'schedule': body = viewSchedule(); break;
      case 'todos': body = viewTodos(); break;
      case 'me': body = viewMe(); break;
      case 'semesters': body = viewSemesters(); break;
      case 'periods': body = viewPeriods(); break;
      case 'categories': body = viewCategories(); break;
      case 'clubs': body = viewClubs(); break;
      case 'club': body = viewClubDetail(r.arg); break;
      case 'exams': body = viewExams(); break;
      case 'goals': body = viewGoals(); break;
      case 'themes': body = viewThemes(); break;
      case 'language': body = viewLanguage(); break;
      case 'notify': body = viewNotify(); break;
      case 'data': body = viewData(); break;
      case 'about': body = viewAbout(); break;
      case 'import': body = viewImport(); break;
      default: body = viewHome();
    }
  } catch (e) {
    console.error(e);
    body = '<div class="content"><div class="page"><div class="notice warn">页面渲染出错：' + esc(e.message) + '</div></div></div>';
  }
  const app = $('#app');
  app.innerHTML = '<div class="content"><div class="page">' + body + '</div></div>' + tabbar(activeTab);
  if (document.getElementById('boot') && window.BootSplash) window.BootSplash.ready();
}

/* ============================================================
   11. 弹层 / Toast / 确认框
   ============================================================ */
let _sheetRoot = null;
function openSheet(title, bodyHtml, footHtml) {
  closeSheet(true);
  Array.from(document.querySelectorAll('#sheetDyn')).forEach(n => n.remove());
  _sheetRoot = document.createElement('div');
  _sheetRoot.id = 'sheetDyn';
  _sheetRoot.innerHTML =
    '<div class="backdrop" data-act="closeSheet"></div>' +
    '<div class="sheet" role="dialog" aria-modal="true">' +
      '<div class="sheet-grab"></div>' +
      '<div class="sheet-head"><h3>' + esc(title || '') + '</h3><button class="icon-btn sm" data-act="closeSheet" aria-label="' + esc(t('common.close')) + '">' + ico('x', 17) + '</button></div>' +
      '<div class="sheet-body">' + bodyHtml + '</div>' +
      (footHtml === false ? '' : '<div class="sheet-foot">' + (footHtml || ('<button class="btn" data-act="closeSheet">' + t('common.close') + '</button>')) + '</div>') +
    '</div>';
  document.body.appendChild(_sheetRoot);
  const bd = _sheetRoot.querySelector('.backdrop'), sh = _sheetRoot.querySelector('.sheet');
  requestAnimationFrame(() => { bd.classList.add('show'); sh.classList.add('show'); });
}
function closeSheet(immediate) {
  if (!_sheetRoot) return;
  const el = _sheetRoot; _sheetRoot = null;
  if (immediate) { el.remove(); return; }
  const bd = el.querySelector('.backdrop'), sh = el.querySelector('.sheet');
  if (bd) bd.classList.remove('show');
  if (sh) sh.classList.remove('show');
  setTimeout(() => el.remove(), 320);
}
let _toastTimer = 0;
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}
function askConfirm(title, message, okLabel, onOk, danger) {
  openSheet(title || t('common.confirm'),
    '<div style="font-size:14px;color:var(--text2);line-height:1.7;padding:4px 2px 8px">' + esc(message) + '</div>',
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn ' + (danger ? 'danger' : 'primary') + '" data-act="doConfirm">' + esc(okLabel || t('common.confirm')) + '</button>'
  );
  S.ui.pendingConfirm = onOk;
}
function inputVal(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
function inputRaw(id) { const el = document.getElementById(id); return el ? el.value : ''; }
function setVal(id, v) { const el = document.getElementById(id); if (el) el.value = v; }
function field(label, inner, req) {
  return '<div class="field"><div class="label">' + esc(label) + (req ? '<span class="req">*</span>' : '') + '</div>' + inner + '</div>';
}
function selectHtml(id, options, value) {
  return '<select id="' + id + '">' + options.map(o =>
    '<option value="' + esc(o.v) + '"' + (String(o.v) === String(value) ? ' selected' : '') + '>' + esc(o.l) + '</option>').join('') + '</select>';
}
