/* ============================================================
   29. 数据导出 / 恢复 / 模板
   ============================================================ */
function exportAllData() {
  const payload = { app: 'campus-life', version: 1, exportedAt: new Date().toISOString(), state: S.state };
  download('campus-life-backup-' + todayStr() + '.json', JSON.stringify(payload, null, 2), 'application/json');
  toast(t('data.exported'));
}
function downloadTemplate() {
  const en = LANG === 'en-US';
  const header = en
    ? 'Class name,Day,Start period,End period,Start week,End week,Week type,Teacher,Building,Room,Note\n'
    : '课程名称,星期,开始节次,结束节次,开始周,结束周,单双周,教师,教学楼,教室,备注\n';
  const rows = en
    ? 'Advanced Mathematics,1,1,2,1,16,all,Wang,Min-de Bldg,A203,\n' +
      'College English,2,3,4,1,16,all,Sarah Lee,Yulin Bldg,B105,\n' +
      'PE,4,7,8,1,16,odd,Zhao,East Field,,\n'
    : '高等数学,周一,1,2,1,16,每周,王海,明德楼,A203,\n' +
      '大学英语,周二,3,4,1,16,每周,Sarah Lee,语林楼,B105,\n' +
      '体育,周四,7,8,1,16,单周,赵鹏,东操场,,\n';
  download(en ? 'campus-life-course-template.csv' : 'campus-life-课程导入模板.csv', '\uFEFF' + header + rows, 'text/csv;charset=utf-8');
  toast(t('data.exported'));
}
async function restoreFromFile(file) {
  if (!file) return;
  try {
    const txt = await file.text();
    const obj = JSON.parse(txt);
    const raw = obj && obj.state ? obj.state : obj;
    if (!raw || !Array.isArray(raw.semesters) || !Array.isArray(raw.courses)) throw new Error('bad');
    askConfirm(t('data.restore'), t('data.confirmRestore'), t('common.confirm'), async () => {
      S.state = normalizeState(raw);
      LANG = S.state.settings.lang || 'zh-CN';
      applyTheme();
      S.ui.courseWeek = null;
      S.ui.importRows = null;
      await persistNow();
      closeSheet();
      go('/home');
      toast(t('data.restored'));
    }, true);
  } catch (e) {
    toast(t('data.restoreFail'));
  }
}
function clearAllData() {
  askConfirm(t('data.clear'), t('data.clearConfirm'), t('common.delete'), async () => {
    S.state = defaultState();
    LANG = S.state.settings.lang;
    applyTheme();
    S.ui.courseWeek = null;
    await persistNow();
    closeSheet();
    go('/home');
    toast(t('data.cleared'));
  }, true);
}

/* ============================================================
   30. 头像处理
   ============================================================ */
function compressImage(file, size) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const s = Math.min(img.width, img.height);
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      } catch (e) { URL.revokeObjectURL(url); reject(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}

/* ============================================================
   31. 通知 / 提醒
   ============================================================ */
function canNotify() {
  return 'Notification' in window && Notification.permission === 'granted' && S.state.settings.notify;
}
function fireNotification(key, title, body) {
  if (S.fired[key]) return;
  S.fired[key] = true;
  if (!canNotify()) return;
  try {
    const n = new Notification(title, { body: body, tag: key, silent: false });
    n.onclick = () => { window.focus(); n.close(); };
  } catch (e) { console.warn(e); }
}
function reminderTick() {
  if (!S.state || !S.state.settings.notify) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = todayStr();
  const lead = Number(S.state.settings.classLead) || 0;
  if (lead > 0) {
    coursesOn(today).forEach(c => {
      const start = timeToMin(periodTime(c.startPeriod).start);
      const left = start - mins;
      if (left >= 0 && left <= lead) {
        fireNotification('class:' + c.id + ':' + today, c.name,
          (LANG === 'en-US' ? 'Starts at ' + periodTime(c.startPeriod).start : periodTime(c.startPeriod).start + ' 开始') + (courseLocation(c) ? ' · ' + courseLocation(c) : ''));
      }
    });
  }
  eventsOnDate(today).forEach(e => {
    const r = Number(e.reminder) || 0;
    if (!r) return;
    const left = timeToMin(e.start) - mins;
    if (left >= 0 && left <= r) {
      fireNotification('event:' + e.id + ':' + today, e.title, e.start + (e.location ? ' · ' + e.location : ''));
    }
  });
  const todoAt = timeToMin(S.state.settings.todoTime || '09:00');
  if (mins >= todoAt && mins <= todoAt + 1) {
    S.state.todos.filter(x => !x.done && x.due).forEach(x => {
      const left = diffDays(x.due, today);
      const leadDays = Number(x.reminder) || 0;
      if (left === leadDays) {
        fireNotification('todo:' + x.id + ':' + today, x.title, relativeDue(x.due));
      }
    });
  }
  if (mins >= 540 && mins <= 541) {
    upcomingExams().forEach(o => {
      if (o.left <= (Number(S.state.settings.examDays) || 3)) {
        fireNotification('exam:' + o.x.id + ':' + today, o.x.name, t('exams.days', { n: o.left }));
      }
    });
  }
}

/* ============================================================
   32. 动作分发
   ============================================================ */
function handleAction(act, el) {
  const id = el.dataset.id || '';
  const ds = el.dataset;
  if (typeof FoodAction === 'function' && FoodAction(act, el)) return;
  switch (act) {
    case 'closeSheet': closeSheet(); break;
    case 'doConfirm': { const fn = S.ui.pendingConfirm; S.ui.pendingConfirm = null; closeSheet(true); if (fn) fn(); break; }
    case 'backTo': go(ds.fallback || '/me'); break;

    /* 首页 */
    case 'openProfile': openProfileSheet(); break;
    case 'homeAddCourse': courseForm(); break;
    case 'homeAddTodo': todoForm(); break;

    /* 课程 */
    case 'goImport': go('/import'); break;
    case 'courseNew': courseForm(); break;
    case 'courseWeekPrev': S.ui.courseWeek = courseWeek() - 1; render(); break;
    case 'courseWeekNext': S.ui.courseWeek = courseWeek() + 1; render(); break;
    case 'courseWeekToday': S.ui.courseWeek = null; render(); break;
    case 'openCourse': openCourseSheet(id); break;
    case 'editCourse': closeSheet(true); courseForm(id); break;
    case 'dupCourse': {
      const c = S.state.courses.find(x => x.id === id);
      if (c) {
        let slot = c.day;
        const nid = uid();
        for (let d = 1; d <= 7; d++) {
          const cand = Object.assign({}, c, { id: nid, day: d });
          if (!findCourseConflict(cand)) { slot = d; break; }
        }
        S.state.courses.push(Object.assign({}, c, { id: nid, day: slot, name: c.name + t('courses.copySuffix') }));
        closeSheet(true); persist(); render(); toast(t('courses.copied'));
      }
      break;
    }
    case 'delCourse': {
      const c = S.state.courses.find(x => x.id === id);
      askConfirm(t('courses.deleteTitle'), (c ? c.name + '\n' : '') + t('common.deleteConfirm'), t('common.delete'), () => {
        S.state.courses = S.state.courses.filter(x => x.id !== id);
        closeSheet(true); persist(); render(); toast(t('courses.deleted'));
      }, true);
      break;
    }
    case 'saveCourse': saveCourseForm(id); break;
    case 'courseRecords': openCourseRecords(id); break;
    case 'adjustOccurrence': openOccurrenceAdjust(id, ds.date, ds.sp, ds.ep); break;
    case 'cancelOccurrence': cancelOccurrence(id, ds.date, ds.sp); break;
    case 'moveOccurrenceForm': courseAdjustForm(id, 'move', ds.date, ds.sp, ds.ep); break;
    case 'courseAdjustNew': courseAdjustForm(id, 'makeup', todayStr()); break;
    case 'saveCourseAdjust': saveCourseAdjust(id, ds.type, ds.from, ds.fsp); break;
    case 'delAdjustment': deleteAdjustment(id); break;
    case 'showInstallGuide': openInstallGuide(); break;
    case 'promptInstall': promptInstall(); break;
    case 'copyPwaUrl': copyPwaUrl(ds.url); break;
    case 'copyContact': copyText(ds.text); break;
    case 'pickWeekType': {
      C.weekType = ds.v;
      $$('#f-wt-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === ds.v));
      break;
    }
    case 'pickColor': {
      C.color = ds.v;
      $$('#f-swatches .swatch').forEach(b => b.classList.toggle('on', b.dataset.v === ds.v));
      break;
    }

    /* 学期 */
    case 'semesterNew': semesterForm(); break;
    case 'editSemester': semesterForm(id); break;
    case 'setSemesterCurrent': setSemesterCurrent(id); break;
    case 'delSemester': {
      const s = S.state.semesters.find(x => x.id === id);
      askConfirm(t('semester.title'), t('semester.deleteWarn'), t('common.delete'), () => {
        S.state.semesters = S.state.semesters.filter(x => x.id !== id);
        S.state.courses = S.state.courses.filter(c => c.semesterId !== id);
        if (S.state.currentSemesterId === id) S.state.currentSemesterId = (S.state.semesters[0] || {}).id;
        if (!S.state.semesters.length) { S.state = defaultState(); LANG = S.state.settings.lang; applyTheme(); }
        closeSheet(true); persist(); render(); toast(t('semester.deleted'));
      }, true);
      break;
    }
    case 'saveSemester': saveSemesterForm(id); break;

    /* 节次 */
    case 'savePeriods': savePeriods(); break;

    /* 分类 */
    case 'catNew': categoryForm(); break;
    case 'editCat': categoryForm(id); break;
    case 'saveCat': {
      const name = inputVal('f-cname');
      if (!name) { toast(t('msg.nameRequired')); return; }
      if (id) { const c = S.state.categories.find(x => x.id === id); if (c) { c.name = name; c.custom = true; c.key = null; } }
      else S.state.categories.push({ id: uid(), name, custom: true });
      closeSheet(); persist(); render(); toast(t('common.saved'));
      break;
    }
    case 'delCat': {
      const c = S.state.categories.find(x => x.id === id);
      askConfirm(t('categories.title'), (c && S.state.todos.some(x => x.categoryId === id) ? t('categories.inUse') : t('common.deleteConfirm')), t('common.delete'), () => {
        const fallback = (S.state.categories.find(x => x.name === t('categories.other')) || {}).id || defaultCategoryId();
        S.state.todos.forEach(x => { if (x.categoryId === id) x.categoryId = fallback; });
        S.state.categories = S.state.categories.filter(x => x.id !== id);
        closeSheet(true); persist(); render(); toast(t('categories.deleted'));
      }, true);
      break;
    }

    /* 日程 */
    case 'schedView': S.ui.schedView = ds.v; render(); break;
    case 'schedPrev':
    case 'schedNext': {
      const dir = act === 'schedPrev' ? -1 : 1;
      if (S.ui.schedView === 'month') {
        const d = monthFromKey(S.ui.schedMonth || monthKey(new Date()));
        const nd = new Date(d.getFullYear(), d.getMonth() + dir, 1);
        S.ui.schedMonth = monthKey(nd);
        S.ui.schedDate = ymd(nd);
      } else {
        S.ui.schedDate = ymd(addDays(parseD(S.ui.schedDate || todayStr()), dir * (S.ui.schedView === 'week' ? 7 : 1)));
        if (S.ui.schedView === 'month') S.ui.schedMonth = monthKey(parseD(S.ui.schedDate));
      }
      render(); break;
    }
    case 'schedToday': S.ui.schedDate = todayStr(); S.ui.schedMonth = monthKey(new Date()); render(); break;
    case 'schedPick': S.ui.schedDate = ds.date; S.ui.schedMonth = monthKey(parseD(ds.date)); render(); break;
    case 'eventNew': eventForm('', S.ui.schedDate || todayStr()); break;
    case 'openEvent': openEventSheet(id); break;
    case 'editEvent': closeSheet(true); eventForm(id); break;
    case 'delEvent': {
      const e = S.state.events.find(x => x.id === id);
      askConfirm(t('schedule.deleteTitle'), (e ? e.title + '\n' : '') + t('common.deleteConfirm'), t('common.delete'), () => {
        S.state.events = S.state.events.filter(x => x.id !== id);
        S.state.todos.forEach(x => { if (x.eventId === id) x.eventId = ''; });
        closeSheet(true); persist(); render(); toast(t('schedule.deleted'));
      }, true);
      break;
    }
    case 'saveEvent': saveEventForm(id); break;
    case 'pickEvType': {
      EV.type = ds.v;
      $$('#ev-type-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === ds.v));
      break;
    }
    case 'toggleSwitch': {
      el.classList.toggle('on');
      const target = document.getElementById(ds.for);
      if (target) target.value = el.classList.contains('on') ? '1' : '0';
      break;
    }

    /* 待办 */
    case 'todoNew': todoForm(); break;
    case 'todoTab': S.ui.todoTab = ds.v; render(); break;
    case 'openTodo': todoSheet(id); break;
    case 'toggleTodo': {
      const x = S.state.todos.find(t => t.id === id);
      if (x) {
        x.done = !x.done;
        x.completedAt = x.done ? new Date().toISOString() : '';
        persist(); closeSheet(true); render();
        if (x.done) toast(t('todos.completed'));
      }
      break;
    }
    case 'delTodo': {
      const x = S.state.todos.find(t => t.id === id);
      askConfirm(t('todos.deleteTitle'), (x ? x.title + '\n' : '') + t('common.deleteConfirm'), t('common.delete'), () => {
        S.state.todos = S.state.todos.filter(t => t.id !== id);
        S.state.events.forEach(e => { if (e.todoId === id) e.todoId = ''; });
        closeSheet(true); persist(); render(); toast(t('todos.deleted'));
      }, true);
      break;
    }
    case 'editTodo': closeSheet(true); todoForm(id); break;
    case 'saveTodo': saveTodoForm(id); break;
    case 'pickPrio': P.priority = ds.v; $$('#prio-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === ds.v)); break;

    /* 社团 */
    case 'clubNew': clubForm(); break;
    case 'openClub': go('/club/' + id); break;
    case 'editClub': clubForm(id); break;
    case 'saveClub': {
      const name = inputVal('f-cname');
      if (!name) { toast(t('msg.nameRequired')); return; }
      const leader = inputVal('f-cleader');
      if (id) { const c = S.state.clubs.find(x => x.id === id); if (c) { c.name = name; c.leader = leader; } }
      else S.state.clubs.push({ id: uid(), name, leader, activities: [] });
      closeSheet(); persist(); render(); toast(t('common.saved'));
      break;
    }
    case 'delClub': {
      askConfirm(t('clubs.title'), t('clubs.deleteWarn'), t('common.delete'), () => {
        S.state.clubs = S.state.clubs.filter(x => x.id !== id);
        closeSheet(true); go('/clubs'); toast(t('clubs.deleted'));
      }, true);
      break;
    }
    case 'addActivity': activityForm(id); break;
    case 'editActivity': activityForm(id, ds.aid); break;
    case 'saveActivity': {
      const club = S.state.clubs.find(x => x.id === id);
      if (!club) return;
      const title = inputVal('f-atitle');
      if (!title) { toast(t('msg.nameRequired')); return; }
      const data = { title, datetime: inputRaw('f-adatetime') || '', location: inputVal('f-alocation'), owner: inputVal('f-aowner') };
      if (ds.aid) {
        const a = club.activities.find(x => x.id === ds.aid);
        if (a) Object.assign(a, data);
      } else {
        club.activities.push(Object.assign({ id: uid(), tasks: [] }, data));
      }
      closeSheet(); persist(); render(); toast(t('common.saved'));
      break;
    }
    case 'delActivity': {
      const club = S.state.clubs.find(x => x.id === id);
      if (club) club.activities = club.activities.filter(a => a.id !== ds.aid);
      closeSheet(true); persist(); go('/club/' + id); toast(t('clubs.activityDeleted'));
      break;
    }
    case 'addTask': {
      const club = S.state.clubs.find(x => x.id === id);
      const input = document.getElementById('task-input-' + ds.aid);      const text = input ? input.value.trim() : '';
      if (!club || !text) return;
      const a = club.activities.find(x => x.id === ds.aid);
      if (!a) return;
      a.tasks = a.tasks || [];
      a.tasks.push({ id: uid(), text, done: false });
      persist(); render(); toast(t('common.saved'));
      break;
    }
    case 'toggleTask': {
      const club = S.state.clubs.find(x => x.id === id);
      if (!club) break;
      const a = club.activities.find(x => x.id === ds.aid);
      if (!a) break;
      const tk = (a.tasks || []).find(x => x.id === ds.tid);
      if (tk) { tk.done = !tk.done; persist(); render(); }
      break;
    }

    /* 考试 */
    case 'examNew': examForm(); break;
    case 'openExam': examSheet(id); break;
    case 'editExam': closeSheet(true); examForm(id); break;
    case 'saveExam': {
      const name = inputVal('f-name');
      if (!name) { toast(t('msg.nameRequired')); return; }
      const data = {
        name, subject: inputVal('f-subject'), datetime: inputRaw('f-datetime') || '', location: inputVal('f-location'), note: inputVal('f-note')
      };
      if (id) { const x = S.state.exams.find(e => e.id === id); if (x) Object.assign(x, data); }
      else S.state.exams.push(Object.assign({ id: uid() }, data));
      closeSheet(); persist(); render(); toast(t('common.saved'));
      break;
    }
    case 'delExam': {
      askConfirm(t('exams.title'), t('exams.deleteWarn'), t('common.delete'), () => {
        S.state.exams = S.state.exams.filter(x => x.id !== id);
        closeSheet(true); persist(); render(); toast(t('exams.deleted'));
      }, true);
      break;
    }

    /* 目标 */
    case 'goalNew': goalForm(); break;
    case 'goalTab': S.ui.goalTab = ds.v; render(); break;
    case 'pickGoalScope': GOAL.scope = ds.v; $$('#goal-scope-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === ds.v)); break;
    case 'saveGoal': {
      const title = inputVal('f-gtitle');
      if (!title) { toast(t('msg.nameRequired')); return; }
      S.state.goals.push({ id: uid(), scope: GOAL.scope, title, target: clamp(Number(inputVal('f-gtarget')) || 10, 1, 365), checks: [], note: '' });
      closeSheet(); persist(); render(); toast(t('goals.created'));
      break;
    }
    case 'goalCheck': {
      const g = S.state.goals.find(x => x.id === id);
      if (g && (!g.checks || g.checks.indexOf(todayStr()) < 0)) {
        g.checks = g.checks || [];
        g.checks.push(todayStr());
        persist(); render(); toast(t('goals.checkDone'));
      }
      break;
    }
    case 'delGoal': {
      const g = S.state.goals.find(x => x.id === id);
      askConfirm(t('goals.title'), t('goals.deleteWarn'), t('common.delete'), () => {
        S.state.goals = S.state.goals.filter(x => x.id !== id);
        closeSheet(true); persist(); render(); toast(t('goals.deleted'));
      }, true);
      break;
    }

    /* 资料 */
    case 'saveProfile': {
      S.state.profile.nickname = inputVal('f-nickname');
      if (S.ui.tempAvatar != null) S.state.profile.avatar = S.ui.tempAvatar;
      closeSheet(); persist(); render(); toast(t('me.profileSaved'));
      break;
    }
    case 'pickAvatar': { const f = document.getElementById('avatar-file'); if (f) f.click(); break; }

    /* 主题 / 语言 */
    case 'themeSelect': S.state.settings.theme = ds.v; if (ds.v === 'midnight') S.state.settings.mode = 'dark'; applyTheme(); persist(); render(); break;
    case 'modeSelect': S.state.settings.mode = ds.v; applyTheme(); persist(); render(); break;
    case 'langSelect': {
      LANG = ds.v;
      S.state.settings.lang = ds.v;
      try { document.documentElement.lang = ds.v; } catch (e) {}
      persist(); render(); break;
    }

    /* 通知 */
    case 'notifyToggle': toggleNotify(); break;
    case 'testNotify': {
      if (!canNotify()) { toast(t('notify.needPerm')); break; }
      try { new Notification(t('app.name'), { body: t('notify.testBody') }); toast(t('msg.notified')); } catch (e) { toast(t('msg.unsupported')); }
      break;
    }
    case 'saveNotify': {
      S.state.settings.classLead = Number(inputVal('n-class')) || 0;
      S.state.settings.todoTime = inputRaw('n-todotime') || '09:00';
      S.state.settings.examDays = Number(inputVal('n-exam')) || 3;
      persist(); render(); toast(t('notify.saved'));
      break;
    }

    /* 数据 */
    case 'exportData': exportAllData(); break;
    case 'restoreData': { const f = document.getElementById('restore-file'); if (f) f.click(); break; }
    case 'downloadTemplate': downloadTemplate(); break;
    case 'loadSample': loadSample(); break;
    case 'clearData': clearAllData(); break;

    /* 导入 */
    case 'importReset': S.ui.importRows = null; S.ui.importLoaded = false; S.ui.ocrText = null; S.ui.ocrLoading = false; render(); break;
    case 'pickImportFile': { const f = document.getElementById('import-file'); if (f) f.click(); break; }
    case 'pickImportImage': { const f = document.getElementById('import-image'); if (f) f.click(); break; }
    case 'pasteImport': openPasteImport(); break;
    case 'pasteParse': parsePasteInput(); break;
    case 'copySemester': openCopySemesterSheet(); break;
    case 'copySemesterDo': copySemester(id); break;
    case 'importToggle': {
      const r = (S.ui.importRows || [])[Number(ds.idx)];
      if (r) { r.include = !r.include; render(); }
      break;
    }
    case 'importToggleAll': {
      const rows = S.ui.importRows || [];
      const all = rows.every(r => r.include);
      rows.forEach(r => { r.include = !all; });
      render();
      break;
    }
    case 'importRemove': {
      S.ui.importRows = (S.ui.importRows || []).filter((r, i) => i !== Number(ds.idx));
      render();
      break;
    }
    case 'importConfirm': importConfirm(); break;
    case 'ocrParse': {
      const txt = $('#ocr-text');
      if (txt) {
        S.ui.ocrText = txt.value;
        S.ui.importRows = ocrToRows(txt.value);
        S.ui.importLoaded = true;
        render();
        if (!S.ui.importRows.length) toast(t('import.noRows'));
      }
      break;
    }
    default: break;
  }
}
function toggleNotify() {
  const st = S.state.settings;
  if (!('Notification' in window)) { toast(t('notify.unsupported')); return; }
  if (st.notify && Notification.permission === 'granted') {
    st.notify = false; persist(); render(); toast(t('common.off'));
    return;
  }
  if (Notification.permission === 'denied') { toast(t('notify.deniedMsg')); return; }
  Notification.requestPermission().then(p => {
    st.notify = p === 'granted';
    persist(); render();
    toast(p === 'granted' ? t('common.on') : t('notify.deniedMsg'));
  });
}

/* ============================================================
   33. 全局事件
   ============================================================ */
function bindEvents() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'closeSheet') { e.preventDefault(); closeSheet(); return; }
    try { handleAction(act, el); } catch (err) { console.error(err); toast(String(err.message || err)); }
  });

  document.addEventListener('change', e => {
    const el = e.target;
    if (!el) return;
    if (el.id === 'import-file') { const f = el.files && el.files[0]; el.value = ''; handleImportFile(f); return; }
    if (el.id === 'import-image') { const f = el.files && el.files[0]; el.value = ''; handleImportImage(f); return; }
    if (el.id === 'restore-file') { const f = el.files && el.files[0]; el.value = ''; restoreFromFile(f); return; }
    if (el.id === 'avatar-file') {
      const f = el.files && el.files[0];
      if (!f) return;
      compressImage(f, 320).then(data => {
        S.ui.tempAvatar = data;
        const prev = document.getElementById('avatar-preview');
        if (prev) prev.innerHTML = '<img src="' + data + '" alt="">';
      }).catch(() => toast(t('msg.imgFail')));
      return;
    }
    if (el.id === 'p-count') {
      const n = Number(el.value) || 12;
      $$('#p-list .row').forEach(row => {
        row.style.display = Number(row.dataset.pi) <= n ? '' : 'none';
      });
      return;
    }
  });

  document.addEventListener('input', e => {
    const el = e.target;
    if (el && el.dataset && el.dataset.idx != null && el.dataset.field) {
      const row = (S.ui.importRows || [])[Number(el.dataset.idx)];
      if (!row) return;
      const f = el.dataset.field;
      row[f] = (f === 'day' || f === 'startPeriod' || f === 'endPeriod' || f === 'startWeek' || f === 'endWeek' || f === 'color') ? (el.value === '' ? '' : el.value) : el.value;
      return;
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const el = e.target;
      if (el && el.dataset && el.dataset.enter === 'addTask') {
        e.preventDefault();
        handleAction('addTask', el);
        setTimeout(() => { const again = document.getElementById('task-input-' + el.dataset.aid); if (again) again.focus(); }, 0);
      }
    }
  });

  try {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => { if (S.state && S.state.settings.mode === 'auto') { applyTheme(); render(); } };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  } catch (e) {}
}

/* ============================================================
   33.5 PWA 安装与离线
   ============================================================ */
let deferredInstallPrompt = null;
let swRegistration = null;
let swError = false;
let pwaInstalledFlag = false;

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (S.state) render();
});
window.addEventListener('appinstalled', () => {
  pwaInstalledFlag = true;
  deferredInstallPrompt = null;
  toast(t('install.statusInstalled'));
  render();
});

function pwaRoot() {
  try {
    if (window.__CAMPUS_APP_ROOT) return location.origin + window.__CAMPUS_APP_ROOT;
  } catch (e) {}
  let p = location.pathname || '/';
  if (/\/$/.test(p)) return location.origin + p;
  if (/\.html$/.test(p)) return location.origin + p.replace(/[^/]*$/, '');
  return location.origin + p + '/';
}
function isSecureForPwa() {
  return location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
}
function isInAppPreview() {
  const ua = navigator.userAgent || '';
  if (location.protocol === 'blob:' || location.protocol === 'file:') return true;
  return /MicroMessenger|WeChat|Doubao|BytedanceWebview|NewsArticle|QQ\/|Weibo|AlipayClient/i.test(ua);
}
function isStandalone() {
  try {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.matchMedia && window.matchMedia('(display-mode: window-controls-overlay)').matches) return true;
  } catch (e) {}
  return navigator.standalone === true || pwaInstalledFlag;
}
function pwaShareUrl() {
  // 独立部署后分享当前站点地址；不再回退到豆包托管域名。
  if (isSecureForPwa()) return location.href.split('#')[0];
  return '';
}
async function setupPWA() {
  if (!('serviceWorker' in navigator) || !isSecureForPwa()) return;
  if (swRegistration || swError) return;
  try {
    const root = pwaRoot();
    swRegistration = await navigator.serviceWorker.register(new URL('sw.js', root).href, { scope: root });
    navigator.serviceWorker.addEventListener('controllerchange', () => { try { render(); } catch (e) {} });
    navigator.serviceWorker.ready.then(() => { if (S.state) render(); }).catch(() => {});
  } catch (e) {
    swError = true;
    console.warn('Service Worker 注册失败', e);
  }
}
function installCheckRow(label, value, cls) {
  return '<div class="install-check"><span>' + esc(label) + '</span><b class="' + cls + '">' + esc(value) + '</b></div>';
}
function openInstallGuide() {
  const installed = isStandalone();
  const inApp = isInAppPreview();
  const secure = isSecureForPwa();
  const manifest = !!document.querySelector('link[rel="manifest"]');
  const swOk = !!(swRegistration && (swRegistration.active || swRegistration.waiting || swRegistration.installing));
  const swLabel = swOk ? t('install.stateOk') : !secure ? t('install.stateMissing') : swError ? t('install.stateFail') : t('install.stateWaiting');
  const share = pwaShareUrl();
  let lead = '';
  if (installed) {
    lead = '<div class="notice green" style="margin-bottom:12px">' + ico('checkcircle', 16) + '<b>' + t('install.installed') + '</b><br>' + t('install.installedHint') + '</div>';
  } else if (inApp) {
    lead = '<div class="notice orange" style="margin-bottom:12px">' + ico('info', 16) + t('install.inApp') + '</div>';
  } else if (!secure) {
    lead = '<div class="notice orange" style="margin-bottom:12px">' + ico('info', 16) + t('install.notSecure') + '</div>';
  } else if (deferredInstallPrompt) {
    lead = '<div class="notice green" style="margin-bottom:12px">' + ico('checkcircle', 16) + '<b>' + t('install.statusReady') + '</b><br>' + t('install.uiReadyHint') + '</div>';
  } else {
    lead = '<div class="notice gray" style="margin-bottom:12px">' + ico('info', 16) + t('install.promptUnavailable') + '</div>';
  }
  const body =
    '<div style="font-size:12.5px;color:var(--text3);line-height:1.7;margin:2px 0 14px">' + t('install.subtitle') + '</div>' +
    lead +
    '<div class="card pad" style="margin-bottom:12px">' +
      installCheckRow(t('install.checkSecure'), secure ? t('install.stateOk') : t('install.stateMissing'), secure ? 'ok-text' : 'bad-text') +
      installCheckRow(t('install.checkManifest'), manifest ? t('install.stateOk') : t('install.stateMissing'), manifest ? 'ok-text' : 'bad-text') +
      installCheckRow(t('install.checkSW'), swLabel, swOk ? 'ok-text' : 'wait-text') +
      installCheckRow(t('install.checkDisplay'), installed ? t('install.stateOk') : t('install.stateManual'), installed ? 'ok-text' : 'wait-text') +
    '</div>' +
    '<div class="card pad" style="margin-bottom:12px">' +
      '<div class="label" style="margin-bottom:4px">' + t('install.manualTitle') + '</div>' +
      '<div style="font-size:12.5px;color:var(--text2);line-height:1.75">' + t('install.android') + '</div>' +
      '<div style="font-size:12.5px;color:var(--text2);line-height:1.75;margin-top:8px">' + t('install.ios') + '</div>' +
    '</div>' +
    '<div class="card pad" style="margin-bottom:12px">' +
      '<div class="label" style="margin-bottom:6px">' + t('install.address') + '</div>' +
      '<div style="font-size:11.5px;color:var(--text3);word-break:break-all;line-height:1.6">' + esc(share) + '</div>' +
      '<div class="hint" style="margin-top:6px">' + t('install.copiedHint') + '</div>' +
    '</div>' +
    '<div class="hint">' + t('install.updateHint') + '</div>';
  const actions = '<button class="btn" data-act="closeSheet">' + t('common.close') + '</button>' +
    '<button class="btn soft" data-act="copyPwaUrl" data-url="' + esc(share) + '">' + ico('copy', 14) + t('install.copy') + '</button>' +
    (!installed && !inApp && secure && deferredInstallPrompt ? '<button class="btn primary" data-act="promptInstall">' + ico('down', 14) + t('install.button') + '</button>' : '');
  openSheet(t('install.title'), body, actions);
}
async function promptInstall() {
  const ev = deferredInstallPrompt;
  if (!ev) { toast(t('install.promptUnavailable')); return; }
  deferredInstallPrompt = null;
  try {
    await ev.prompt();
    const choice = await ev.userChoice;
    if (choice && choice.outcome === 'accepted') {
      pwaInstalledFlag = true;
      closeSheet(true); render(); toast(t('install.statusInstalled'));
    } else {
      toast(t('install.promptDismissed'));
      render();
    }
  } catch (e) {
    toast(t('install.stateFail'));
    console.warn(e);
  }
}
async function copyText(text) {
  const val = String(text || '');
  if (!val) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(val);
    else {
      const ta = document.createElement('textarea');
      ta.value = val; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast(t('about.contactCopied'));
  } catch (e) { toast(val); }
}

async function copyPwaUrl(url) {
  const text = url || pwaShareUrl();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
    else {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast(t('install.copied'));
  } catch (e) { toast(text); }
}

/* ============================================================
   33.5 启动屏控制器
   规则：动画本身就是启动体验，播完（约 2.3s）立刻进首页；
        首页先就绪不额外加等待，动画之间不硬插 sleep；
        2.3s 仍未就绪 → 切轻量加载态继续等，就绪即刻进入；
        15s 仍未就绪 → 给重试入口，绝不永久卡在启动页。
   ============================================================ */
const BootSplash = (function () {
  const RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const MIN = RM ? 400 : 2320;
  const t0 = performance.now();
  let readyAt = 0, gone = false, exitTimer = null, loadTimer = null, guardTimer = null;

  const el = () => document.getElementById('boot');
  const elapsed = () => performance.now() - t0;

  function setLoading() {
    const b = el();
    if (b && !gone) b.setAttribute('data-loading', '1');
  }

  function exit() {
    if (gone || !readyAt) return;
    gone = true;
    clearTimeout(exitTimer); clearTimeout(loadTimer); clearTimeout(guardTimer);
    const b = el();
    document.body.classList.remove('boot-on');
    if (!b) return;
    b.removeAttribute('data-loading');
    b.removeAttribute('data-error');
    b.classList.add('leaving');
    setTimeout(() => { if (b.parentNode) b.parentNode.removeChild(b); }, RM ? 60 : 360);
  }

  function schedule() {
    if (gone || !readyAt) return;
    const wait = Math.max(0, MIN - elapsed());
    clearTimeout(exitTimer);
    if (wait <= 0) exit();
    else exitTimer = setTimeout(exit, wait);
  }

  loadTimer = setTimeout(() => { if (!readyAt) setLoading(); }, MIN + 120);
  guardTimer = setTimeout(() => {
    if (readyAt || gone) return;
    fail('启动时间有点长，可能是网络较慢。可以点下面按钮再试一次。');
  }, 15000);

  function fail(msg) {
    const b = el();
    if (!b) return;
    b.removeAttribute('data-loading');
    b.setAttribute('data-error', '1');
    const m = document.getElementById('boot-err-msg');
    if (m && msg) m.textContent = msg;
  }

  return {
    ready() { if (readyAt || gone) return; readyAt = performance.now(); schedule(); },
    fail, elapsed,
    get minShow() { return MIN; }
  };
})();
window.BootSplash = BootSplash;

/* ============================================================
   34. 启动
   ============================================================ */
async function boot() {
  S.state = await loadState();
  LANG = S.state.settings.lang || 'zh-CN';
  try { document.documentElement.lang = LANG; } catch (e) {}
  applyTheme();
  S.ui.schedDate = todayStr();
  S.ui.schedMonth = monthKey(new Date());
  S.ui.schedView = 'month';
  bindEvents();
  try { FoodInit(); } catch (e) { console.warn(e); }
  render();
  setTimeout(() => { try { setupPWA(); } catch (e) { console.warn(e); } }, 0);
  window.addEventListener('hashchange', () => render());
  setTimeout(() => { try { reminderTick(); } catch (e) {} }, 800);
  setInterval(() => { try { reminderTick(); } catch (e) {} }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { try { reminderTick(); } catch (e) {} } });
}

boot().catch(err => {
  console.error(err);
  try { BootSplash.fail('应用启动失败：' + (err && err.message ? err.message : '未知错误')); }
  catch (e) {
    const b = document.getElementById('boot');
    if (b) b.setAttribute('data-error', '1');
  }
});
</script>
</body>
</html>
