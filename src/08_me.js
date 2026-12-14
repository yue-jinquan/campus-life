/* ============================================================
   22. 我的
   ============================================================ */
function viewMe() {
  const sem = curSemester();
  const week = curWeek();
  const counts = {
    c: new Set(S.state.courses.filter(x => x.semesterId === sem.id).map(x => x.name)).size,
    t: S.state.todos.filter(x => !x.done).length,
    e: S.state.events.length
  };
  const themeName = t(THEME_NAME_KEY[S.state.settings.theme] || 'theme.sky');
  const notifyOn = S.state.settings.notify && ('Notification' in window) && Notification.permission === 'granted';
  let html = '<div class="top"><div><h1 class="h1">' + t('me.title') + '</h1>' +
    '<div class="sub">' + t('app.sub') + '</div></div>' +
    '<button class="icon-btn" data-act="openProfile" aria-label="' + esc(t('me.editProfile')) + '">' + ico('settings', 18) + '</button></div>';

  html += '<div class="card pad" style="display:flex;align-items:center;gap:14px" data-act="openProfile">' +
    avatarHtml(56, '') +
    '<div style="flex:1;min-width:0"><div style="font-size:18px;font-weight:700;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(S.state.profile.nickname || t('me.noName')) + '</div>' +
    '<div style="font-size:12.5px;color:var(--text3);margin-top:4px">' + esc(t('me.semesterValue', { name: semLabel(sem), n: week })) + '</div>' +
    '<div style="font-size:11.5px;color:var(--text3);margin-top:6px">' + t('me.statLine', { c: counts.c, t: counts.t, e: counts.e }) + '</div></div>' +
    '<div class="row-end">' + ico('right', 16) + '</div></div>';

  html += '<div class="settings" style="margin-top:22px">';

  html += '<div><div class="group-title">' + t('me.sectionStudy') + '</div><div class="list" style="margin-top:10px">' +
    settingRow('layers', 'g5', t('me.semester'), semLabel(sem), 'href', '#/semesters') +
    settingRow('clock', 'g2', t('me.periods'), (LANG === 'en-US' ? S.state.settings.periods.length + ' periods' : S.state.settings.periods.length + ' 节/天'), 'href', '#/periods') +
    settingRow('layers', 'g4', t('me.categories'), t('me.countN', { n: S.state.categories.length }), 'href', '#/categories') +
    '</div></div>';

  html += '<div><div class="group-title">' + t('me.sectionLife') + '</div><div class="list" style="margin-top:10px">' +
    settingRow('users', 'g3', t('me.clubs'), t('me.countN', { n: S.state.clubs.length }), 'href', '#/clubs') +
    settingRow('flag', 'g2', t('me.exams'), t('me.countN', { n: S.state.exams.length }), 'href', '#/exams') +
    settingRow('target', 'g4', t('me.goals'), t('me.countN', { n: S.state.goals.length }), 'href', '#/goals') +
    '</div></div>';

  html += '<div><div class="group-title">' + t('me.sectionApp') + '</div><div class="list" style="margin-top:10px">' +
    settingRow('download', 'g2', t('me.install'), isStandalone() ? t('install.statusInstalled') : deferredInstallPrompt ? t('install.statusReady') : t('install.statusManual'), 'act', 'showInstallGuide') +
    settingRow('palette', 'g5', t('me.theme'), themeName + ' · ' + t('mode.' + S.state.settings.mode), 'href', '#/themes') +
    settingRow('globe', 'g6', t('me.language'), LANG === 'en-US' ? 'English' : '简体中文', 'href', '#/language') +
    settingRow('bell', 'g2', t('me.notify'), notifyOn ? t('common.on') : t('common.off'), 'href', '#/notify') +
    settingRow('database', 'g3', t('me.data'), t('data.short'), 'href', '#/data') +
    settingRow('info', 'g5', t('me.about'), 'v3.0', 'href', '#/about') +
    '</div></div>';

  html += '</div>';
  html += '<div style="text-align:center;font-size:11.5px;color:var(--text3);margin-top:26px">' + t('app.name') + ' · ' + t('about.madeFor') + '</div>';
  html += '<div style="height:10px"></div>';
  return html;
}
function settingRow(icon, cls, title, value, mode, target) {
  const inner = '<div class="settings-icon ' + cls + '">' + ico(icon, 17) + '</div>' +
    '<div class="row-main"><div class="row-title">' + esc(title) + '</div></div>' +
    '<div class="row-end">' + (value ? '<span style="max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(value) + '</span>' : '') + ico('right', 14) + '</div>';
  if (mode === 'href') return '<a class="row" href="' + target + '">' + inner + '</a>';
  return '<div class="row" data-act="' + target + '">' + inner + '</div>';
}
function openProfileSheet() {
  S.ui.tempAvatar = S.state.profile.avatar;
  const body =
    '<div style="display:flex;flex-direction:column;align-items:center;margin:6px 0 4px">' +
      '<div id="avatar-preview" class="avatar" style="width:88px;height:88px;font-size:26px" data-act="pickAvatar">' +
        (S.state.profile.avatar ? '<img src="' + S.state.profile.avatar + '" alt="">' : esc(initialOf(S.state.profile.nickname || t('me.noName')))) +
      '</div>' +
      '<button class="link" style="margin-top:8px;color:var(--accent);font-size:13px" data-act="pickAvatar">' + t('me.changeAvatar') + '</button>' +
      '<div class="hint" style="text-align:center;margin-top:4px">' + t('me.avatarHint') + '</div>' +
      '<input type="file" id="avatar-file" accept="image/*" style="display:none">' +
    '</div>' +
    field(t('me.nickname'), '<input id="f-nickname" class="input" maxlength="20" placeholder="' + esc(t('me.nicknamePh')) + '" value="' + esc(S.state.profile.nickname) + '">');
  openSheet(t('me.profile'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveProfile">' + t('common.save') + '</button>');
}

/* ============================================================
   23. 主题中心
   ============================================================ */
function viewThemes() {
  const st = S.state.settings;
  let html = backbar(t('theme.title'), '/me') +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('theme.center') + '</h1>' +
    '<div class="sub">' + t('theme.hint') + '</div></div></div>' +
    '<div class="card pad" style="margin-top:6px">' +
      '<div class="label">' + t('theme.mode') + '</div>' +
      '<div class="seg">' + ['auto','light','dark'].map(m =>
        '<button class="' + (st.mode === m ? 'on' : '') + '" data-act="modeSelect" data-v="' + m + '">' + t('mode.' + m) + '</button>').join('') + '</div>' +
    '</div>' +
    '<div class="section" style="margin-top:22px"><div class="sec-head"><h3>' + t('theme.current') + '</h3><span class="meta">' + t(THEME_NAME_KEY[st.theme]) + ' · ' + t('mode.' + st.mode) + '</span></div>' +
    '<div class="theme-grid">' + THEME_ORDER.map(id =>
      '<button class="theme-card ' + (st.theme === id ? 'on' : '') + '" data-act="themeSelect" data-v="' + id + '">' +
        themePreview(id) +
        '<div class="theme-name"><span>' + t(THEME_NAME_KEY[id]) + '</span>' + (st.theme === id ? ico('check', 16) : '') + '</div>' +
      '</button>').join('') + '</div></div>';
  return html;
}

/* ============================================================
   24. 语言
   ============================================================ */
function viewLanguage() {
  const cur = LANG;
  let html = backbar(t('lang.title'), '/me') +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('lang.title') + '</h1>' +
    '<div class="sub">' + t('lang.hint') + '</div></div></div>' +
    '<div class="card flush" style="margin-top:8px">' +
    [['zh-CN', 'lang.zh'], ['en-US', 'lang.en']].map(o =>
      '<div class="row" data-act="langSelect" data-v="' + o[0] + '">' +
      '<div class="row-main"><div class="row-title">' + t(o[1]) + '</div></div>' +
      (cur === o[0] ? '<div class="row-end" style="color:var(--accent)">' + ico('check', 18) + '</div>' : '') +
      '</div>').join('') + '</div>';
  return html;
}

/* ============================================================
   25. 通知设置
   ============================================================ */
function viewNotify() {
  const st = S.state.settings;
  const supported = 'Notification' in window;
  const perm = supported ? Notification.permission : 'unsupported';
  const permText = perm === 'granted' ? t('notify.granted') : perm === 'denied' ? t('notify.denied') : perm === 'unsupported' ? t('notify.unsupported') : t('notify.defaultState');
  const on = st.notify && perm === 'granted';
  const minOpts = [0, 5, 10, 15, 30].map(n => ({ v: n, l: n === 0 ? t('schedule.remindNone') : t('notify.minutes', { n }) }));
  let html = backbar(t('notify.title'), '/me') +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('notify.title') + '</h1>' +
    '<div class="sub">' + (on ? t('notify.statusOn') : perm === 'denied' ? t('notify.statusDenied') : t('notify.statusOff')) + '</div></div></div>' +
    '<div class="card flush" style="margin-top:8px">' +
      '<div class="row"><div class="settings-icon g2">' + ico('bell', 17) + '</div>' +
        '<div class="row-main"><div class="row-title">' + t('notify.enable') + '</div><div class="row-sub">' + t('notify.permission') + (LANG === 'en-US' ? ': ' : '：') + permText + '</div></div>' +
        '<button class="switch ' + (on ? 'on' : '') + '" data-act="notifyToggle"><i></i></button></div>' +
      (on ? '<div class="row" data-act="testNotify"><div class="settings-icon g3">' + ico('sparkles', 17) + '</div>' +
        '<div class="row-main"><div class="row-title">' + t('notify.test') + '</div></div><div class="row-end">' + ico('right', 14) + '</div></div>' : '') +
    '</div>' +
    '<div class="settings" style="margin-top:20px">' +
      '<div><div class="group-title">' + t('schedule.remind') + '</div><div class="list" style="margin-top:10px">' +
        '<div class="row"><div class="settings-icon g3">' + ico('book', 17) + '</div><div class="row-main"><div class="row-title">' + t('notify.class') + '</div><div class="row-sub">' + t('notify.classHint') + '</div></div>' +
          '<div style="width:118px;flex:none">' + selectHtml('n-class', minOpts, st.classLead) + '</div></div>' +
        '<div class="row"><div class="settings-icon g4">' + ico('checkcircle', 17) + '</div><div class="row-main"><div class="row-title">' + t('notify.todo') + '</div><div class="row-sub">' + t('notify.todoHint') + '</div></div>' +
          '<div style="width:118px;flex:none"><input class="input" id="n-todotime" type="time" value="' + st.todoTime + '" style="padding:8px 10px;font-size:13px"></div></div>' +
        '<div class="row"><div class="settings-icon g2">' + ico('flag', 17) + '</div><div class="row-main"><div class="row-title">' + t('notify.exam') + '</div><div class="row-sub">' + t('notify.examHint', { n: st.examDays }) + '</div></div>' +
          '<div style="width:108px;flex:none">' + selectHtml('n-exam', [1,2,3,5,7].map(n => ({ v: n, l: t('exams.days', { n }) })), st.examDays) + '</div></div>' +
      '</div></div>' +
      '<div class="notice gray">' + t('notify.limit') + '</div>' +
      '<button class="btn primary block" data-act="saveNotify">' + t('common.save') + '</button>' +
    '</div>';
  return html;
}

/* ============================================================
   26. 数据管理
   ============================================================ */
function viewData() {
  const st = S.state;
  let html = backbar(t('data.title'), '/me') +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('data.title') + '</h1>' +
    '<div class="sub">' + t('data.hint') + '</div></div></div>' +
    '<div class="card pad" style="margin-top:8px;display:flex;text-align:center">' +
      [[st.courses.length, t('data.courses')], [st.events.length, t('data.events')], [st.todos.length, t('data.todos')], [st.exams.length, t('data.exams')]].map((o, i) =>
        (i ? '<div style="width:1px;background:var(--border);margin:2px 0"></div>' : '') +
        '<div style="flex:1"><div style="font-size:22px;font-weight:750;letter-spacing:-.02em">' + o[0] + '</div><div style="font-size:11.5px;color:var(--text3);margin-top:3px">' + o[1] + '</div></div>').join('') +
    '</div>' +
    '<div class="list" style="margin-top:18px">' +
      actionRow('download', 'g3', t('data.export'), t('data.exportHint'), 'exportData') +
      actionRow('restore', 'g5', t('data.restore'), t('data.restoreHint'), 'restoreData') +
      '<input type="file" id="restore-file" accept=".json,application/json" style="display:none">' +
      actionRow('upload', 'g6', t('data.import'), t('import.file'), 'goImport') +
      actionRow('download', 'g4', t('data.template'), t('data.templateHint'), 'downloadTemplate') +
      actionRow('sparkles', 'g2', t('data.sample'), t('data.sampleHint'), 'loadSample') +
    '</div>' +
    '<div class="list" style="margin-top:18px">' +
      actionRow('trash', 'g2', t('data.clear'), t('data.clearHint'), 'clearData', true) +
    '</div>' +
    '<div class="notice gray" style="margin-top:18px">' + t('data.hint') + '</div>';
  return html;
}
function actionRow(icon, cls, title, sub, act, danger) {
  return '<div class="row" data-act="' + act + '">' +
    '<div class="settings-icon ' + cls + '">' + ico(icon, 17) + '</div>' +
    '<div class="row-main"><div class="row-title" ' + (danger ? 'style="color:var(--danger)"' : '') + '>' + esc(title) + '</div>' +
    (sub ? '<div class="row-sub">' + esc(sub) + '</div>' : '') + '</div>' +
    '<div class="row-end">' + ico('right', 14) + '</div></div>';
}

/* ============================================================
   27. 关于与帮助
   ============================================================ */
const APP_OWNER = { name: '岳锦权' }; // 所有者、最终制造者、最伟大的老大
const APP_CONTACT = { wechat: 'yjq_2030', qq: '1432904197' };
function contactRow(label, value) {
  return '<div class="row" style="gap:10px;align-items:center">' +
      '<div class="row-main">' +
        '<div class="row-sub" style="margin:0 0 3px">' + label + '</div>' +
        '<div style="font-size:16px;font-weight:600;letter-spacing:.01em;word-break:break-all;user-select:text;-webkit-user-select:text">' + esc(value) + '</div>' +
      '</div>' +
      '<button class="btn soft sm" style="flex:none" data-act="copyContact" data-text="' + esc(value) + '">' + ico('copy', 14) + t('common.copy') + '</button>' +
    '</div>';
}
function viewAbout() {
  let html = backbar(t('about.title'), '/me') +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('about.title') + '</h1></div></div>' +
    '<div class="card pad" style="text-align:center;padding:26px 18px 22px">' +
      '<div style="width:64px;height:64px;border-radius:18px;background:var(--accent);display:grid;place-items:center;margin:0 auto;color:var(--accent-ink)">' + ico('home', 32) + '</div>' +
      '<div style="font-size:20px;font-weight:750;letter-spacing:-.02em;margin-top:12px">' + t('app.name') + '</div>' +
      '<div style="font-size:12.5px;color:var(--text3);margin-top:4px">' + t('about.tagline') + '</div>' +
      '<div style="font-size:12px;color:var(--text3);margin-top:12px">' + t('about.version') + ' 3.0 · ' + t('about.dataSafe') + '</div>' +
    '</div>' +
    '<div class="section"><div class="sec-head"><h3>' + t('about.owner') + '</h3></div>' +
      '<div class="card pad" style="text-align:center;padding:20px 18px">' +
        '<div style="width:44px;height:44px;border-radius:14px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;margin:0 auto 10px">' + ico('user', 22) + '</div>' +
        '<div style="font-size:19px;font-weight:750;letter-spacing:-.01em">' + esc(APP_OWNER.name) + '</div>' +
        '<div style="font-size:12.5px;color:var(--text2);margin-top:4px">' + t('about.ownerRole') + '</div>' +
        '<div style="font-size:12px;color:var(--accent);font-weight:650;margin-top:9px">' + t('about.ownerTitle') + '</div>' +
      '</div></div>' +
    '<div class="section"><div class="sec-head"><h3>' + t('about.contact') + '</h3></div>' +
      '<div style="font-size:13px;color:var(--text2);line-height:1.7;margin-bottom:9px">' + t('about.contactIntro') + '</div>' +
      '<div class="list">' +
        contactRow(t('about.contactWechat'), APP_CONTACT.wechat) +
        contactRow('QQ', APP_CONTACT.qq) +
      '</div>' +
      '<div style="font-size:12px;color:var(--text3);margin-top:8px;line-height:1.7">' + t('about.contactHint') + '</div></div>' +
    '<div class="section"><div class="sec-head"><h3>' + t('about.install') + '</h3></div>' +
      '<div class="card pad" style="white-space:pre-line;font-size:13px;color:var(--text2);line-height:1.9">' + esc(t('about.installSteps')) + '</div>' +
      '<button class="btn soft" style="margin-top:10px;width:100%" data-act="showInstallGuide">' + ico('down', 15) + t('install.button') + '</button></div>' +
    '<div class="section"><div class="sec-head"><h3>' + t('about.features') + '</h3></div>' +
      '<div class="card pad" style="white-space:pre-line;font-size:13px;color:var(--text2);line-height:1.9">' + esc(t('about.featureList')) + '</div></div>' +
    '<div class="section"><div class="sec-head"><h3>' + t('about.limits') + '</h3></div>' +
      '<div class="card pad" style="white-space:pre-line;font-size:13px;color:var(--text2);line-height:1.9">' + esc(t('about.limitList')) + '</div></div>' +
    '<div class="section"><div class="sec-head"><h3>' + t('about.tests') + '</h3></div>' +
      '<div class="card pad" style="white-space:pre-line;font-size:13px;color:var(--text2);line-height:1.9">' + esc(t('about.testList')) + '</div></div>' +
    '<div class="section"><div class="sec-head"><h3>' + t('about.tech') + '</h3></div>' +
      '<div class="card pad"><div style="font-size:13px;color:var(--text2);line-height:1.8">' + t('about.techText') + '</div>' +
      '<div style="font-size:12px;color:var(--text3);margin-top:8px">' + t('about.storageText') + '</div></div></div>';
  return html;
}
