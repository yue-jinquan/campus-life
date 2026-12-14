/* ============================================================
   17. 日程
   ============================================================ */
function monthKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
function monthFromKey(k) { const a = k.split('-').map(Number); return new Date(a[0], a[1] - 1, 1); }
function viewSchedule() {
  const sel = S.ui.schedDate || todayStr();
  const view = S.ui.schedView || 'month';
  const mon = S.ui.schedMonth || monthKey(new Date());
  let html = '<div class="top"><div><h1 class="h1">' + t('schedule.title') + '</h1>' +
    '<div class="sub">' + fmtDate(new Date(), { month: 'long', day: 'numeric', weekday: 'long' }) + '</div></div>' +
    '<button class="icon-btn" data-act="eventNew" aria-label="' + esc(t('schedule.add')) + '">' + ico('plus', 18) + '</button></div>';

  html += '<div class="seg" style="margin-bottom:12px">' +
    [['month', t('schedule.month')],['week', t('schedule.week')],['day', t('schedule.day')]].map(o =>
      '<button class="' + (view === o[0] ? 'on' : '') + '" data-act="schedView" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>';

  if (view === 'month') {
    const d = monthFromKey(mon);
    html += '<div class="weekbar"><div class="nav"><button data-act="schedPrev">' + ico('left', 20) + '</button>' +
      '<div class="wb-title">' + fmtMonthYear(d) + '<small>' + t('schedule.tapDay') + '</small></div>' +
      '<button data-act="schedNext">' + ico('right', 20) + '</button></div>' +
      '<button class="btn sm soft" data-act="schedToday">' + t('common.today') + '</button></div>';
    html += '<div class="month"><div class="mweek-head">' + [1,2,3,4,5,6,7].map(i => '<span>' + t('weekday.short.' + i) + '</span>').join('') + '</div><div class="mgrid">';
    monthMatrix(d.getFullYear(), d.getMonth()).forEach(row => {
      row.forEach(dd => {
        const ds = ymd(dd);
        const inMonth = dd.getMonth() === d.getMonth();
        const evs = eventsOnDate(ds);
        const isSel = ds === sel, isToday = ds === todayStr();
        html += '<button class="mcell ' + (inMonth ? '' : 'dim ') + (isSel ? 'on ' : '') + (isToday ? 'today' : '') + '" data-act="schedPick" data-date="' + ds + '">' +
          '<span class="num">' + dd.getDate() + '</span>' +
          '<span class="dots">' + (evs.length ? '<i></i>' : '') + (evs.length > 1 ? '<i></i>' : '') + (evs.length > 2 ? '<i></i>' : '') + '</span></button>';
      });
    });
    html += '</div></div>';
    html += daySection(sel, false);
  } else if (view === 'week') {
    const ws = mondayOf(parseD(sel));
    html += '<div class="weekbar"><div class="nav"><button data-act="schedPrev">' + ico('left', 20) + '</button>' +
      '<div class="wb-title">' + fmtMonthDay(ws) + ' – ' + fmtMonthDay(addDays(ws, 6)) + '<small>' + t('me.weekInfo', { n: termWeek(ymd(ws), curSemester()) }) + '</small></div>' +
      '<button data-act="schedNext">' + ico('right', 20) + '</button></div>' +
      '<button class="btn sm soft" data-act="schedToday">' + t('common.today') + '</button></div>';
    let any = false;
    for (let i = 0; i < 7; i++) {
      const dd = addDays(ws, i), ds = ymd(dd);
      const evs = eventsOnDate(ds);
      if (!evs.length) continue;
      any = true;
      html += '<div class="dayhead"><h4>' + weekdayName(isoDay(dd), true) + ' · ' + fmtMonthDay(dd) + '</h4><span>' + t('schedule.occurrences', { n: evs.length }) + '</span></div>' +
        '<div class="card flush">' + evs.map(e => eventRowHtml(e, ds)).join('') + '</div>';
    }
    if (!any) html += emptyCard('calendar', t('schedule.emptyMonth'), t('schedule.emptySub'), '<button class="btn primary" data-act="eventNew">' + ico('plus', 15) + t('schedule.add') + '</button>');
  } else {
    html += '<div class="weekbar"><div class="nav"><button data-act="schedPrev">' + ico('left', 20) + '</button>' +
      '<div class="wb-title">' + fmtDate(parseD(sel), { month: 'long', day: 'numeric' }) + '<small>' + weekdayName(isoDay(parseD(sel)), true) + '</small></div>' +
      '<button data-act="schedNext">' + ico('right', 20) + '</button></div>' +
      '<button class="btn sm soft" data-act="schedToday">' + t('common.today') + '</button></div>';
    html += daySection(sel, true);
  }
  return html;
}
function daySection(dateStr, withCourses) {
  const evs = eventsOnDate(dateStr);
  const cs = withCourses ? coursesOn(dateStr) : [];
  let html = '';
  if (withCourses && cs.length) {
    html += '<div class="dayhead"><h4>' + t('home.todayCourses') + '</h4><span>' + t('schedule.courseCount', { n: cs.length }) + '</span></div><div class="card flush">' +
      cs.map(c => '<div class="ev" data-act="openCourse" data-id="' + c.id + '">' +
        '<div class="ev-time">' + periodTime(c.startPeriod).start + '<small>' + periodTime(c.endPeriod).end + '</small></div>' +
        '<div class="ev-dot" style="background:' + c.color + '"></div>' +
        '<div class="row-main"><div class="row-title">' + esc(c.name) + '</div><div class="row-sub">' + esc(courseLocation(c) || t('common.none')) + (c.teacher ? ' · ' + esc(c.teacher) : '') + '</div></div>' +
        '<div class="row-end"><span class="pill">' + t('schedule.courseTag') + '</span></div></div>').join('') + '</div>';
  }
  html += '<div class="dayhead"><h4>' + (dateStr === todayStr() ? t('common.today') : fmtMonthDay(parseD(dateStr))) + '</h4><span>' + t('schedule.occurrences', { n: evs.length }) + '</span></div>';
  if (!evs.length) {
    html += '<div class="card pad" style="text-align:center;color:var(--text3);font-size:13px;padding:22px 14px">' + ico('calendar', 26) +
      '<div style="margin-top:8px">' + t('schedule.empty') + '</div></div>';
  } else {
    html += '<div class="card flush">' + evs.map(e => eventRowHtml(e, dateStr)).join('') + '</div>';
  }
  return html;
}
function eventRowHtml(e, dateStr) {
  const color = EVENT_TYPE_COLOR[e.type] || '#94A3B8';
  const linked = e.todoId && S.state.todos.some(x => x.id === e.todoId);
  return '<div class="ev" data-act="openEvent" data-id="' + e.id + '" data-date="' + dateStr + '">' +
    '<div class="ev-time">' + esc(e.start) + '<small>' + esc(e.end) + '</small></div>' +
    '<div class="ev-dot" style="background:' + color + '"></div>' +
    '<div class="row-main"><div class="row-title wrap">' + esc(e.title) + (e.repeat !== 'none' ? ' <span style="color:var(--text3);font-size:11px">· ' + t('schedule.repeat' + e.repeat.charAt(0).toUpperCase() + e.repeat.slice(1)) + '</span>' : '') + '</div>' +
    '<div class="row-sub">' + typeLabel(e.type) + (e.location ? ' · ' + esc(e.location) : '') + '</div></div>' +
    (linked ? '<div class="row-end" style="color:var(--accent)">' + ico('link', 15) + '</div>' : '') + '</div>';
}
function eventReminderText(n) { return Number(n) > 0 ? t('notify.minutes', { n: n }) : t('schedule.noReminder'); }
function openEventSheet(id, dateStr) {
  const e = S.state.events.find(x => x.id === id);
  if (!e) return;
  const linked = e.todoId ? S.state.todos.find(x => x.id === e.todoId) : null;
  const body = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 8px">' +
      '<span class="pill" style="background:' + hexA(EVENT_TYPE_COLOR[e.type] || '#94A3B8', .13) + ';color:' + (EVENT_TYPE_COLOR[e.type] || '#94A3B8') + '">' + typeLabel(e.type) + '</span>' +
      '<span class="pill">' + fmtDate(parseD(e.date), { month: 'long', day: 'numeric', weekday: 'long' }) + '</span>' +
      (e.repeat !== 'none' ? '<span class="pill">' + t('schedule.repeat' + e.repeat.charAt(0).toUpperCase() + e.repeat.slice(1)) + '</span>' : '') +
    '</div>' +
    '<div class="detail-title">' + esc(e.title) + '</div>' +
    '<div class="card pad">' +
      kv(t('courses.time'), e.start + '–' + e.end) +
      kv(t('courses.location'), e.location || t('common.none')) +
      kv(t('schedule.reminderLabel'), eventReminderText(e.reminder)) +
      (linked ? kv(t('schedule.linkedTodo'), linked.title) : '') +
      (e.note ? kv(t('courses.note'), e.note) : '') +
    '</div>' +
    '<button class="btn block danger" style="margin-top:14px" data-act="delEvent" data-id="' + e.id + '">' + ico('trash', 16) + t('common.delete') + '</button>';
  openSheet(t('schedule.detail'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.close') + '</button>' +
    '<button class="btn primary" data-act="editEvent" data-id="' + e.id + '">' + ico('edit', 16) + t('common.edit') + '</button>');
}
const EV = { type: 'personal' };
function eventForm(id, presetDate) {
  const editing = id ? S.state.events.find(x => x.id === id) : null;
  const e = editing || { title: '', type: 'other', date: presetDate || todayStr(), start: '09:00', end: '10:00', location: '', note: '', repeat: 'none', reminder: 0, todoId: '' };
  EV.type = e.type;
  const openTodos = S.state.todos.filter(x => !x.done);
  const todoOpts = [{ v: '', l: t('schedule.noLink') }].concat(openTodos.slice(0, 30).map(x => ({ v: x.id, l: x.title })));
  const body =
    field(t('f.title'), '<input id="f-title" class="input" maxlength="40" placeholder="' + esc(t('f.titlePh')) + '" value="' + esc(e.title) + '">', true) +
    field(t('f.type'), '<div class="seg" id="ev-type-seg" style="flex-wrap:wrap">' +
      EVENT_TYPES.map(x => '<button type="button" style="flex:1 1 22%" class="' + (EV.type === x ? 'on' : '') + '" data-act="pickEvType" data-v="' + x + '">' + typeLabel(x) + '</button>').join('') + '</div>') +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.date') + '</div><input id="f-date" class="input" type="date" value="' + e.date + '"></div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.reminder') + '</div>' + selectHtml('f-remind', [
        { v: 0, l: t('schedule.remindNone') }, { v: 5, l: t('schedule.remind5') }, { v: 15, l: t('schedule.remind15') },
        { v: 30, l: t('schedule.remind30') }, { v: 60, l: t('schedule.remind60') }, { v: 1440, l: t('schedule.remind1440') }
      ], e.reminder) + '</div>' +
    '</div>' +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.start') + '</div><input id="f-start" class="input" type="time" value="' + e.start + '"></div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.end') + '</div><input id="f-end" class="input" type="time" value="' + e.end + '"></div>' +
    '</div>' +
    field(t('f.location'), '<input id="f-location" class="input" maxlength="40" placeholder="' + esc(t('f.location')) + '" value="' + esc(e.location) + '">') +
    field(t('schedule.repeat'), selectHtml('f-repeat', [
      { v: 'none', l: t('schedule.repeatNone') }, { v: 'daily', l: t('schedule.repeatDaily') },
      { v: 'weekly', l: t('schedule.repeatWeekly') }, { v: 'monthly', l: t('schedule.repeatMonthly') }
    ], e.repeat)) +
    field(t('schedule.linkTodo'), selectHtml('f-link', todoOpts, e.todoId || '')) +
    (!editing ? '<div class="field"><div class="label">' + t('schedule.createTodo') + '</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--card);border:1px solid var(--border);border-radius:12px;padding:12px 14px">' +
      '<span style="font-size:12.5px;color:var(--text3)">' + t('schedule.makeTodoHint') + '</span>' +
      '<button type="button" class="switch" data-act="toggleSwitch" data-for="f-maketodo"><i></i></button></div></div>' : '') +
    '<input type="hidden" id="f-maketodo" value="0">' +
    field(t('f.note'), '<textarea id="f-note" maxlength="120" placeholder="' + esc(t('common.optional')) + '">' + esc(e.note) + '</textarea>');
  openSheet(editing ? t('schedule.formEdit') : t('schedule.formAdd'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveEvent" data-id="' + (id || '') + '">' + t('common.save') + '</button>');
}
function saveEventForm(id) {
  const title = inputVal('f-title');
  if (!title) { toast(t('msg.nameRequired')); return; }
  const date = inputRaw('f-date');
  if (!date) { toast(t('msg.dateRequired')); return; }
  const start = inputRaw('f-start') || '09:00';
  const end = inputRaw('f-end') || start;
  if (timeToMin(end) <= timeToMin(start)) { toast(t('msg.timeInvalid')); return; }
  const prev = id ? S.state.events.find(x => x.id === id) : null;
  const e = Object.assign({
    id: id || uid(), title, type: EV.type, date, start, end,
    location: inputVal('f-location'), note: inputVal('f-note'),
    repeat: inputVal('f-repeat') || 'none', reminder: Number(inputVal('f-remind')) || 0, todoId: inputVal('f-link') || ''
  }, prev ? { id: prev.id } : {});
  if (prev) {
    Object.assign(prev, e);
    if (prev.todoId) { const td = S.state.todos.find(x => x.id === prev.todoId); if (td) td.eventId = prev.id; }
  } else {
    S.state.events.push(e);
  }
  if (!id && inputVal('f-maketodo') === '1') {
    S.state.todos.push({ id: uid(), title, due: date, priority: 'medium', categoryId: defaultCategoryId(), done: false, note: '', reminder: 0, eventId: e.id });
  }
  if (e.todoId) { const td = S.state.todos.find(x => x.id === e.todoId); if (td) td.eventId = e.id; }
  closeSheet(); persist(); render(); toast(t('schedule.saved'));
}

/* ============================================================
   18. 待办
   ============================================================ */
function viewTodos() {
  const tab = S.ui.todoTab || 'today';
  let list = [];
  if (tab === 'today') list = S.state.todos.filter(x => !x.done && x.due && x.due <= todayStr());
  else if (tab === 'upcoming') list = S.state.todos.filter(x => !x.done && (!x.due || x.due > todayStr()));
  else list = S.state.todos.filter(x => x.done);
  if (tab === 'upcoming') list.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || prioRank(b) - prioRank(a));
  else if (tab === 'today') list.sort((a, b) => (a.due || '').localeCompare(b.due || '') || prioRank(b) - prioRank(a));
  else list.sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));

  const left = S.state.todos.filter(x => !x.done).length;
  let html = '<div class="top"><div><h1 class="h1">' + t('todos.title') + '</h1>' +
    '<div class="sub">' + t('todos.countLeft', { n: left }) + '</div></div>' +
    '<button class="icon-btn" data-act="todoNew" aria-label="' + esc(t('todos.add')) + '">' + ico('plus', 18) + '</button></div>' +
    '<div class="seg">' + [['today', t('todos.tab.today')],['upcoming', t('todos.tab.upcoming')],['done', t('todos.tab.done')]].map(o =>
      '<button class="' + (tab === o[0] ? 'on' : '') + '" data-act="todoTab" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>';

  if (!list.length) {
    html += '<div class="card pad" style="margin-top:18px;text-align:center;padding:34px 16px">' + ico(tab === 'done' ? 'checkcircle' : 'check', 30) +
      '<div style="font-size:14.5px;font-weight:600;margin-top:9px">' + (tab === 'done' ? t('todos.emptyDone') : tab === 'today' ? (todoProgressToday().total ? t('todos.allDone') : t('todos.empty')) : t('todos.empty')) + '</div>' +
      '<div style="font-size:12.5px;color:var(--text3);margin-top:5px">' + t('todos.emptySub') + '</div>' +
      (tab !== 'done' ? '<button class="btn primary" style="margin-top:16px" data-act="todoNew">' + ico('plus', 15) + t('todos.add') + '</button>' : '') + '</div>';
    return html;
  }

  if (tab === 'today') {
    html += '<div class="card flush" style="margin-top:14px">' + list.map(x => todoRowHtml(x, true)).join('') + '</div>';
  } else if (tab === 'upcoming') {
    const groups = {};
    list.forEach(x => { const k = x.due || '__none'; (groups[k] = groups[k] || []).push(x); });
    Object.keys(groups).sort((a, b) => (a === '__none' ? 1 : b === '__none' ? -1 : a.localeCompare(b))).forEach(k => {
      const label = k === '__none' ? t('todos.dueNone') : (k === todayStr() ? t('common.today') : fmtDate(parseD(k), { month: 'long', day: 'numeric', weekday: 'short' }));
      html += '<div class="todo-group"><div class="dayhead"><h4>' + label + '</h4><span>' + t('common.items') + ' ' + groups[k].length + '</span></div>' +
        '<div class="card flush">' + groups[k].map(x => todoRowHtml(x, false)).join('') + '</div></div>';
    });
  } else {
    html += '<div class="card flush" style="margin-top:14px">' + list.map(x => todoRowHtml(x, false)).join('') + '</div>';
  }
  return html;
}
function todoSheet(id) {
  const x = S.state.todos.find(t => t.id === id);
  if (!x) return;
  const prio = x.priority === 'high' ? t('priority.high') : x.priority === 'medium' ? t('priority.medium') : t('priority.low');
  const remind = x.reminder === 0 ? t('todos.remindToday') : x.reminder > 0 ? t('todos.remind' + x.reminder) : t('todos.remindNone');
  const body =
    '<div class="todo-row" style="border:0;padding:6px 0 10px" data-act="toggleTodo" data-id="' + x.id + '">' +
      '<button class="ck ' + (x.done ? 'on' : '') + '" data-act="toggleTodo" data-id="' + x.id + '">' + ico('check', 14) + '</button>' +
      '<div class="row-title wrap" style="font-size:16px;font-weight:' + (x.done ? '500' : '600') + '">' + esc(x.title) + '</div></div>' +
    '<div class="card pad">' +
      kv(t('courses.time'), x.due ? fmtDate(parseD(x.due), { month: 'long', day: 'numeric', weekday: 'long' }) : t('todos.dueNone')) +
      kv(t('todos.priorityLabel'), prio) +
      kv(t('f.category'), categoryName(x.categoryId)) +
      kv(t('todos.reminderLabel'), remind) +
      (x.note ? kv(t('courses.note'), x.note) : '') +
      (x.eventId && S.state.events.some(e => e.id === x.eventId) ? kv(t('todos.fromEvent'), S.state.events.find(e => e.id === x.eventId).title) : '') +
    '</div>' +
    '<button class="btn block danger" style="margin-top:14px" data-act="delTodo" data-id="' + x.id + '">' + ico('trash', 16) + t('common.delete') + '</button>';
  openSheet(t('todos.detail'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.close') + '</button>' +
    '<button class="btn primary" data-act="editTodo" data-id="' + x.id + '">' + ico('edit', 16) + t('common.edit') + '</button>');
}
const P = { priority: 'medium' };
function todoForm(id, presetDue) {
  const editing = id ? S.state.todos.find(t => t.id === id) : null;
  const x = editing || { title: '', due: presetDue || todayStr(), priority: 'medium', categoryId: defaultCategoryId(), note: '', reminder: 0 };
  P.priority = x.priority;
  const catOpts = S.state.categories.map(c => ({ v: c.id, l: c.name }));
  const body =
    field(t('f.todoTitle'), '<input id="f-title" class="input" maxlength="60" placeholder="' + esc(t('f.todoTitlePh')) + '" value="' + esc(x.title) + '">', true) +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.due') + '</div><input id="f-due" class="input" type="date" value="' + (x.due || '') + '"></div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.category') + '</div>' + selectHtml('f-cat', catOpts, x.categoryId) + '</div>' +
    '</div>' +
    field(t('f.priority'), '<div class="seg" id="prio-seg">' + ['high','medium','low'].map(p =>
      '<button type="button" class="' + (P.priority === p ? 'on' : '') + '" data-act="pickPrio" data-v="' + p + '">' + t('priority.' + p) + '</button>').join('') + '</div>') +
    field(t('f.reminder'), selectHtml('f-remind', [
      { v: 0, l: t('todos.remindToday') }, { v: 1, l: t('todos.remind1') }, { v: 3, l: t('todos.remind3') }
    ], x.reminder)) +
    field(t('f.note'), '<textarea id="f-note" maxlength="120" placeholder="' + esc(t('common.optional')) + '">' + esc(x.note) + '</textarea>');
  openSheet(editing ? t('todos.formEdit') : t('todos.formAdd'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveTodo" data-id="' + (id || '') + '">' + t('common.save') + '</button>');
}
function saveTodoForm(id) {
  const title = inputVal('f-title');
  if (!title) { toast(t('msg.nameRequired')); return; }
  const due = inputRaw('f-due') || '';
  const data = {
    title, due: due || '', priority: P.priority, categoryId: inputVal('f-cat') || defaultCategoryId(),
    note: inputVal('f-note'), reminder: Number(inputVal('f-remind')) || 0
  };
  if (id) {
    const t0 = S.state.todos.find(x => x.id === id);
    if (t0) Object.assign(t0, data);
  } else {
    S.state.todos.push(Object.assign({ id: uid(), done: false }, data));
  }
  closeSheet(); persist(); render(); toast(t('todos.saved'));
}

/* ============================================================
   19. 社团
   ============================================================ */
function viewClubs() {
  let html = backbar(t('clubs.title')) +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('clubs.title') + '</h1>' +
    '<div class="sub">' + (LANG === 'en-US' ? S.state.clubs.length + ' clubs' : S.state.clubs.length + ' 个社团') + '</div></div>' +
    '<button class="icon-btn" data-act="clubNew" aria-label="' + esc(t('clubs.add')) + '">' + ico('plus', 18) + '</button></div>';
  if (!S.state.clubs.length) {
    html += emptyCard('users', t('clubs.empty'), t('clubs.emptySub'), '<button class="btn primary" data-act="clubNew">' + ico('plus', 15) + t('clubs.add') + '</button>');
    return html;
  }
  html += '<div class="card flush">' + S.state.clubs.map(c => {
    const tasks = c.activities.reduce((n, a) => n + (a.tasks || []).length, 0);
    return '<div class="row" data-act="openClub" data-id="' + c.id + '">' +
      '<div class="settings-icon g5">' + ico('users', 17) + '</div>' +
      '<div class="row-main"><div class="row-title">' + esc(c.name) + '</div>' +
      '<div class="row-sub">' + t('clubs.activityCount', { n: c.activities.length }) + (tasks ? ' · ' + t('clubs.tasksCount', { n: tasks }) : '') + '</div></div>' +
      '<div class="row-end">' + ico('right', 15) + '</div></div>';
  }).join('') + '</div>';
  return html;
}
function viewClubDetail(id) {
  const c = S.state.clubs.find(x => x.id === id);
  if (!c) return backbar(t('clubs.title'), '/clubs') + emptyState('users', t('clubs.empty'), '');
  let html = backbar(t('clubs.title'), '/clubs') +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + esc(c.name) + '</h1>' +
    '<div class="sub">' + (c.leader ? t('clubs.leader') + ' · ' + esc(c.leader) + ' · ' : '') + t('clubs.activityCount', { n: c.activities.length }) + '</div></div>' +
    '<div style="display:flex;gap:8px"><button class="icon-btn" data-act="editClub" data-id="' + c.id + '">' + ico('edit', 17) + '</button>' +
    '<button class="icon-btn" data-act="addActivity" data-id="' + c.id + '">' + ico('plus', 17) + '</button></div></div>';
  if (!c.activities.length) {
    html += emptyCard('calendar', t('clubs.noActivity'), '', '<button class="btn primary" data-act="addActivity" data-id="' + c.id + '">' + ico('plus', 15) + t('clubs.addActivity') + '</button>');
    return html;
  }
  c.activities.slice().sort((a, b) => (a.datetime || '').localeCompare(b.datetime || '')).forEach(a => {
    const tasks = a.tasks || [];
    const done = tasks.filter(x => x.done).length;
    html += '<div class="card pad" style="margin-top:14px">' +
      '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">' +
        '<div style="min-width:0"><div style="font-size:16px;font-weight:650;line-height:1.35">' + esc(a.title) + '</div>' +
        '<div style="font-size:12.5px;color:var(--text3);margin-top:5px">' +
          (a.datetime ? fmtDate(parseD(a.datetime.slice(0, 10)), { month: 'long', day: 'numeric' }) + ' ' + a.datetime.slice(11, 16) : t('common.none')) +
          (a.location ? ' · ' + esc(a.location) : '') + '</div>' +
        (a.owner ? '<div style="font-size:12.5px;color:var(--text3);margin-top:2px">' + t('clubs.owner') + (LANG === 'en-US' ? ': ' : '：') + esc(a.owner) + '</div>' : '') +
        '</div>' +
        '<button class="icon-btn sm" data-act="editActivity" data-id="' + c.id + '" data-aid="' + a.id + '">' + ico('edit', 15) + '</button>' +
      '</div>' +
      '<div style="height:12px"></div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">' +
        '<span style="font-size:12.5px;color:var(--text3)">' + t('clubs.tasks') + (tasks.length ? ' · ' + t('clubs.taskDone', { a: done, b: tasks.length }) : '') + '</span></div>' +
      (tasks.length ? '<div class="list" style="box-shadow:none">' + tasks.map(x =>
        '<div class="row" style="padding:9px 12px">' +
          '<button class="ck ' + (x.done ? 'on' : '') + '" data-act="toggleTask" data-id="' + c.id + '" data-aid="' + a.id + '" data-tid="' + x.id + '">' + ico('check', 13) + '</button>' +
          '<div class="row-main"><div class="row-title" style="font-size:13.5px;' + (x.done ? 'color:var(--text3);text-decoration:line-through' : '') + '">' + esc(x.text) + '</div></div>' +
        '</div>').join('') + '</div>' : '<div style="font-size:12.5px;color:var(--text3)">' + t('clubs.noTask') + '</div>') +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
        '<input class="input" id="task-input-' + a.id + '" placeholder="' + esc(t('clubs.taskPh')) + '" maxlength="60" style="padding:9px 12px;font-size:13.5px" data-enter="addTask" data-id="' + c.id + '" data-aid="' + a.id + '">' +
        '<button class="btn sm soft" data-act="addTask" data-id="' + c.id + '" data-aid="' + a.id + '">' + ico('plus', 14) + '</button>' +
      '</div>' +
    '</div>';
  });
  html += '<div style="margin-top:14px"><button class="btn block soft" data-act="addActivity" data-id="' + c.id + '">' + ico('plus', 16) + t('clubs.addActivity') + '</button></div>';
  return html;
}
function clubForm(id) {
  const c = id ? S.state.clubs.find(x => x.id === id) : null;
  const body = field(t('clubs.name'), '<input id="f-cname" class="input" maxlength="30" placeholder="' + esc(t('clubs.namePh')) + '" value="' + esc(c ? c.name : '') + '">', true) +
    field(t('clubs.leader'), '<input id="f-cleader" class="input" maxlength="20" placeholder="' + esc(t('clubs.ownerPh')) + '" value="' + esc(c && c.leader ? c.leader : '') + '">') +
    (id ? '<button class="btn block danger" style="margin-top:10px" data-act="delClub" data-id="' + id + '">' + ico('trash', 16) + t('common.delete') + '</button>' : '');
  openSheet(c ? t('clubs.formEdit') : t('clubs.formAdd'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveClub" data-id="' + (id || '') + '">' + t('common.save') + '</button>');
}
function activityForm(clubId, aid) {
  const club = S.state.clubs.find(x => x.id === clubId);
  if (!club) return;
  const a = aid ? club.activities.find(x => x.id === aid) : null;
  const v = a || { title: '', datetime: '', location: '', owner: '' };
  const body =
    field(t('clubs.activityTitle'), '<input id="f-atitle" class="input" maxlength="40" placeholder="' + esc(t('clubs.activityPh')) + '" value="' + esc(v.title) + '">', true) +
    field(t('clubs.meetingTime'), '<input id="f-adatetime" class="input" type="datetime-local" value="' + (v.datetime || '') + '">') +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('clubs.location') + '</div><input id="f-alocation" class="input" maxlength="30" value="' + esc(v.location) + '"></div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('clubs.owner') + '</div><input id="f-aowner" class="input" maxlength="20" placeholder="' + esc(t('clubs.ownerPh')) + '" value="' + esc(v.owner) + '"></div>' +
    '</div>' +
    (aid ? '<button class="btn block danger" style="margin-top:8px" data-act="delActivity" data-id="' + clubId + '" data-aid="' + aid + '">' + ico('trash', 16) + t('common.delete') + '</button>' : '');
  openSheet(a ? t('clubs.editActivity') : t('clubs.formActivity'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveActivity" data-id="' + clubId + '" data-aid="' + (aid || '') + '">' + t('common.save') + '</button>');
}

/* ============================================================
   20. 考试
   ============================================================ */
function viewExams() {
  const list = S.state.exams.slice().sort((a, b) => (a.datetime || '').localeCompare(b.datetime || ''));
  let html = backbar(t('exams.title')) +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('exams.title') + '</h1>' +
    '<div class="sub">' + t('exams.countdown') + '</div></div>' +
    '<button class="icon-btn" data-act="examNew" aria-label="' + esc(t('exams.add')) + '">' + ico('plus', 18) + '</button></div>';
  if (!list.length) {
    html += emptyCard('flag', t('exams.empty'), t('exams.emptySub'), '<button class="btn primary" data-act="examNew">' + ico('plus', 15) + t('exams.add') + '</button>');
    return html;
  }
  html += list.map(x => {
    const left = examDaysLeft(x);
    const past = left != null && left < 0;
    const label = left == null ? t('common.none') : past ? t('exams.passed') : left === 0 ? t('exams.today') : left === 1 ? t('exams.tomorrow') : t('exams.days', { n: left });
    return '<div class="card pad" style="margin-top:12px;' + (past ? 'opacity:.55' : '') + '" data-act="openExam" data-id="' + x.id + '">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">' +
        '<div style="min-width:0"><div style="font-size:16px;font-weight:650">' + esc(x.name) + '</div>' +
        '<div style="font-size:12.5px;color:var(--text3);margin-top:4px">' + esc(x.subject || t('exams.subjectEmpty')) + '</div></div>' +
        '<span class="pill ' + (past ? '' : left <= 3 ? 'danger' : 'accent') + '" style="font-size:12.5px;font-weight:650">' + label + '</span></div>' +
      '<div style="display:flex;gap:14px;margin-top:12px;font-size:12.5px;color:var(--text3);flex-wrap:wrap">' +
        (x.datetime ? '<span>' + ico('calendar', 13) + ' ' + fmtDate(parseD(x.datetime.slice(0, 10)), { month: 'short', day: 'numeric' }) + ' ' + x.datetime.slice(11, 16) + '</span>' : '') +
        (x.location ? '<span>' + ico('pin', 13) + ' ' + esc(x.location) + '</span>' : '') +
      '</div></div>';
  }).join('');
  return html;
}
function examSheet(id) {
  const x = S.state.exams.find(e => e.id === id);
  if (!x) return;
  const left = examDaysLeft(x);
  const body = '<div class="detail-title">' + esc(x.name) + '</div>' +
    '<div style="font-size:13px;color:var(--text3);margin-bottom:10px">' + esc(x.subject || t('exams.subjectEmpty')) + '</div>' +
    '<div class="card pad">' +
      kv(t('courses.time'), x.datetime ? fmtDate(parseD(x.datetime.slice(0, 10)), { month: 'long', day: 'numeric', weekday: 'long' }) + ' ' + x.datetime.slice(11, 16) : t('common.none')) +
      kv(t('courses.location'), x.location || t('common.none')) +
      kv(t('exams.countdown'), left == null ? t('common.none') : left < 0 ? t('exams.passed') : left === 0 ? t('exams.today') : t('exams.days', { n: left })) +
      (x.note ? kv(t('courses.note'), x.note) : '') +
    '</div>' +
    '<button class="btn block danger" style="margin-top:14px" data-act="delExam" data-id="' + x.id + '">' + ico('trash', 16) + t('common.delete') + '</button>';
  openSheet(t('exams.detail'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.close') + '</button>' +
    '<button class="btn primary" data-act="editExam" data-id="' + x.id + '">' + ico('edit', 16) + t('common.edit') + '</button>');
}
function examForm(id) {
  const x = id ? S.state.exams.find(e => e.id === id) : null;
  const v = x || { name: '', subject: '', datetime: '', location: '', note: '' };
  const body =
    field(t('exams.name'), '<input id="f-name" class="input" maxlength="40" placeholder="' + esc(t('exams.namePh')) + '" value="' + esc(v.name) + '">', true) +
    field(t('exams.subject'), '<input id="f-subject" class="input" maxlength="30" placeholder="' + esc(t('exams.subjectPh')) + '" value="' + esc(v.subject) + '">') +
    field(t('exams.time'), '<input id="f-datetime" class="input" type="datetime-local" value="' + (v.datetime || '') + '">') +
    field(t('exams.place'), '<input id="f-location" class="input" maxlength="40" placeholder="' + esc(t('exams.placePh')) + '" value="' + esc(v.location) + '">') +
    field(t('exams.note'), '<textarea id="f-note" maxlength="120">' + esc(v.note) + '</textarea>');
  openSheet(x ? t('exams.formEdit') : t('exams.formAdd'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveExam" data-id="' + (id || '') + '">' + t('common.save') + '</button>');
}

/* ============================================================
   21. 目标
   ============================================================ */
function viewGoals() {
  const scope = S.ui.goalTab || 'semester';
  const list = S.state.goals.filter(g => g.scope === scope);
  let html = backbar(t('goals.title')) +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('goals.title') + '</h1>' +
    '<div class="sub">' + t('goals.scope.' + scope) + ' · ' + list.length + '</div></div>' +
    '<button class="icon-btn" data-act="goalNew" aria-label="' + esc(t('goals.add')) + '">' + ico('plus', 18) + '</button></div>' +
    '<div class="seg">' + ['semester','month','week'].map(s =>
      '<button class="' + (scope === s ? 'on' : '') + '" data-act="goalTab" data-v="' + s + '">' + t('goals.scope.' + s) + '</button>').join('') + '</div>';
  if (!list.length) {
    html += emptyCard('target', t('goals.empty'), t('goals.emptySub'), '<button class="btn primary" data-act="goalNew">' + ico('plus', 15) + t('goals.add') + '</button>');
    return html;
  }
  html += '<div class="card flush" style="margin-top:14px">' + list.map(g => {
    const checks = g.checks || [];
    const target = Math.max(1, Number(g.target) || 10);
    const today = todayStr();
    const doneToday = checks.indexOf(today) >= 0;
    const pct = Math.min(100, Math.round(checks.length / target * 100));
    const last7 = [];
    for (let i = 6; i >= 0; i--) { const ds = ymd(addDays(new Date(), -i)); last7.push({ ds, on: checks.indexOf(ds) >= 0, label: fmtDate(parseD(ds), { weekday: 'short' }).slice(0, 2) }); }
    return '<div class="goal">' +
      '<div class="goal-top"><div style="min-width:0"><div class="goal-title">' + esc(g.title) + '</div>' +
      '<div class="goal-meta">' + t('goals.progressOf', { a: checks.length, b: target }) + (checks.length >= target ? ' · <span style="color:var(--success)">' + t('goals.done') + '</span>' : '') + '</div></div>' +
      '<button class="btn sm ' + (doneToday ? 'soft' : 'primary') + '" data-act="goalCheck" data-id="' + g.id + '" ' + (doneToday ? 'disabled' : '') + '>' + ico('check', 14) + (doneToday ? t('goals.checked') : t('goals.check')) + '</button></div>' +
      '<div class="progress" style="margin-top:10px"><i style="width:' + pct + '%"></i></div>' +
      '<div class="streak">' + last7.map(d => '<span class="day ' + (d.on ? 'on' : '') + '">' + d.label + '</span>').join('') +
      '<button class="icon-btn sm" data-act="delGoal" data-id="' + g.id + '" style="margin-left:auto">' + ico('trash', 14) + '</button></div></div>';
  }).join('') + '</div>';
  return html;
}
function goalForm() {
  const scope = S.ui.goalTab || 'semester';
  GOAL.scope = scope;
  const body = field(t('goals.titleField'), '<input id="f-gtitle" class="input" maxlength="50" placeholder="' + esc(t('goals.titlePh')) + '">', true) +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.category') + '</div>' +
      '<div class="seg" id="goal-scope-seg">' + ['semester','month','week'].map(s =>
        '<button type="button" style="font-size:12px" class="' + (GOAL.scope === s ? 'on' : '') + '" data-act="pickGoalScope" data-v="' + s + '">' + t('goals.scope.' + s) + '</button>').join('') + '</div></div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('goals.target') + '</div><input id="f-gtarget" class="input" type="number" min="1" max="365" value="' + (scope === 'week' ? 3 : scope === 'month' ? 10 : 20) + '"></div>' +
    '</div>';
  openSheet(t('goals.formAdd'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveGoal">' + t('common.save') + '</button>');
}
const GOAL = { scope: 'semester' };
