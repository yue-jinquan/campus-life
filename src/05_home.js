/* ============================================================
   12. 首页
   ============================================================ */
function countdownText(mins) {
  if (mins <= 0) return t('home.ongoingNow');
  if (mins < 60) return t('home.minLeft', { n: mins });
  const h = Math.floor(mins / 60), m = mins % 60;
  if (m === 0) return t('home.hourMin', { h: h, m: '00' });
  return t('home.hourMin', { h: h, m: m });
}
function nextClassState() {
  const ongoing = ongoingCourseToday();
  if (ongoing) return { kind: 'ongoing', course: ongoing };
  const next = nextCourseToday();
  if (next) {
    const now = new Date().getHours() * 60 + new Date().getMinutes();
    return { kind: 'next', course: next, mins: timeToMin(periodTime(next.startPeriod).start) - now };
  }
  return { kind: 'none' };
}
function viewHome() {
  const today = todayStr();
  const cs = coursesOn(today);
  const tp = todoProgressToday();
  const todos = todosToday().slice(0, 5);
  const st = weekStats();
  const imp = upcomingImportant(3);
  const nick = S.state.profile.nickname || t('me.noName');
  const nx = nextClassState();

  let html = '';
  /* 顶部问候 */
  html += '<div class="top hero-wrap"><div>' +
    '<div class="hero-date">' + fmtDateLong(new Date()) + '</div>' +
    '<h1 class="hero-title">' + esc(t('home.greetLine', { g: greeting(), name: nick })) + '</h1>' +
    '</div>' +
    '<div style="display:flex;align-items:center;gap:8px">' +
      (!isStandalone() ? '<button class="install-chip" data-act="showInstallGuide" aria-label="' + esc(t('install.button')) + '">' + ico('download', 18) + '</button>' : '') +
      avatarHtml(42, 'openProfile') +
    '</div></div>';

  /* 概览卡 */
  html += '<div class="card hero-card">' +
    '<div class="grow" style="text-align:center"><div class="num">' + cs.length + '</div><div class="lbl">' + t('home.todayCourses') + '</div></div>' +
    '<div class="divider"></div>' +
    '<div class="grow" style="text-align:center"><div class="num">' + tp.done + '<span style="font-size:15px;color:var(--text3);font-weight:500">/' + tp.total + '</span></div><div class="lbl">' + t('home.todayTodos') + '</div></div>' +
    '<div class="divider"></div>' +
    '<div class="grow" style="text-align:center"><div class="num">' + st.events + '</div><div class="lbl">' + t('home.weekEvents') + '</div></div>' +
    '</div>';

  /* 今日课程 */
  html += '<section class="section"><div class="sec-head"><h3>' + t('home.todayCourses') + '</h3>' +
    '<button class="link" data-act="homeAddCourse">+ ' + t('common.add') + '</button></div>';
  if (!cs.length) {
    html += '<div class="card pad" style="text-align:center;padding:24px 16px">' + ico('book', 28, 0) +
      '<div style="color:var(--text3);font-size:13.5px;margin-top:8px">' + t('home.emptyCourse') + '</div>' +
      '<div style="color:var(--text3);font-size:12px;opacity:.8;margin-top:3px">' + t('home.emptyCourseSub') + '</div></div>';
  } else {
    html += '<div class="card flush">' + cs.map(c => courseRowHtml(c)).join('') + '</div>';
    if (nx.kind === 'next' || nx.kind === 'ongoing') {
      const c = nx.course;
      const time = periodTime(c.startPeriod).start + '–' + periodTime(c.endPeriod).end;
      const right = nx.kind === 'ongoing' ? '<span class="pill success">' + t('home.ongoing') + '</span>'
        : '<span class="pill accent">' + countdownText(nx.mins) + '</span>';
      html += '<div class="card tight" style="margin-top:8px;display:flex;align-items:center;gap:10px" data-act="openCourse" data-id="' + c.id + '">' +
        '<div style="width:32px;height:32px;border-radius:10px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;flex:none">' + ico('clock', 18) + '</div>' +
        '<div class="row-main"><div style="font-size:12.5px;color:var(--text3)">' + (nx.kind === 'ongoing' ? t('home.ongoing') : t('home.nextClass')) + ' · ' + time + '</div>' +
        '<div style="font-size:14.5px;font-weight:600;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(c.name) + '</div></div>' + right + '</div>';
    } else if (cs.length) {
      html += '<div class="card tight" style="margin-top:8px;display:flex;align-items:center;gap:10px">' +
        '<div style="width:32px;height:32px;border-radius:10px;background:var(--card2);color:var(--text3);display:grid;place-items:center;flex:none">' + ico('check', 18) + '</div>' +
        '<div class="row-main"><div style="font-size:14px;font-weight:550">' + t('home.noNext') + '</div><div style="font-size:12px;color:var(--text3);margin-top:2px">' + t('home.noNextSub') + '</div></div></div>';
    }
  }
  html += '</section>';

  /* 本学期课程进度 */
  html += progressSectionHtml();

  /* 今日待办 */
  html += '<section class="section"><div class="sec-head"><h3>' + t('home.todayTodos') + '</h3>' +
    '<button class="link" data-act="homeAddTodo">+ ' + t('common.add') + '</button></div>';
  if (!todos.length) {
    html += '<div class="card pad" style="text-align:center;padding:22px 16px">' + ico('checkcircle', 28) +
      '<div style="color:var(--text3);font-size:13.5px;margin-top:8px">' + (tp.total ? t('todos.allDone') : t('home.emptyTodo')) + '</div>' +
      '<div style="color:var(--text3);font-size:12px;opacity:.8;margin-top:3px">' + (tp.total ? t('todos.doneCount', { n: tp.done }) : t('home.emptyTodoSub')) + '</div></div>';
  } else {
    html += '<div class="card flush">' + todos.map(x => todoRowHtml(x, true)).join('') + '</div>';
    if (tp.total) {
      const pct = Math.round(tp.done / tp.total * 100);
      html += '<div class="card tight" style="margin-top:8px">' +
        '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--text3);margin-bottom:7px">' +
        '<span>' + t('home.courseProgress', { a: tp.done, b: tp.total }) + '</span><span>' + pct + '%</span></div>' +
        '<div class="progress"><i style="width:' + pct + '%"></i></div></div>';
    }
  }
  html += '</section>';

  /* 重要日程 */
  html += '<section class="section"><div class="sec-head"><h3>' + t('home.important') + '</h3>' +
    '<a class="link" href="#/schedule">' + t('common.viewAll') + '</a></div>';
  if (!imp.length) {
    html += '<div class="card pad" style="text-align:center;padding:24px 16px">' + ico('calendar', 28) +
      '<div style="color:var(--text3);font-size:13.5px;margin-top:8px">' + t('home.emptyEvent') + '</div>' +
      '<div style="color:var(--text3);font-size:12px;opacity:.8;margin-top:3px">' + t('home.emptyEventSub') + '</div></div>';
  } else {
    html += '<div class="card flush">' + imp.map(o => importantRowHtml(o)).join('') + '</div>';
  }
  html += '</section>';

  /* 本周概览 */
  html += '<section class="section"><div class="sec-head"><h3>' + t('home.weekOverview') + '</h3><span class="meta">' + t('me.weekInfo', { n: curWeek() }) + '</span></div>' +
    '<div class="card pad"><div style="display:flex;text-align:center">' +
      '<div style="flex:1"><div style="font-size:26px;font-weight:750;letter-spacing:-.02em">' + st.classes + '</div><div style="font-size:12px;color:var(--text3);margin-top:4px">' + t('home.weekClasses') + '</div></div>' +
      '<div style="width:1px;background:var(--border);margin:2px 0"></div>' +
      '<div style="flex:1"><div style="font-size:26px;font-weight:750;letter-spacing:-.02em">' + st.events + '</div><div style="font-size:12px;color:var(--text3);margin-top:4px">' + t('home.eventsThisWeek') + '</div></div>' +
      '<div style="width:1px;background:var(--border);margin:2px 0"></div>' +
      '<div style="flex:1"><div style="font-size:26px;font-weight:750;letter-spacing:-.02em">' + st.done + '</div><div style="font-size:12px;color:var(--text3);margin-top:4px">' + t('home.weekDone') + '</div></div>' +
    '</div></div></section>';

  html += '<div style="height:14px"></div>';
  return html;
}

function progressSectionHtml() {
  const p = semesterProgress();
  const sem = curSemester();
  if (!p.total) {
    return '<section class="section"><div class="sec-head"><h3>' + t('progress.title') + '</h3>' +
      '<span class="meta">' + t('progress.weekValue', { a: p.week, b: p.weeks }) + '</span></div>' +
      '<div class="card pad" style="text-align:center;padding:22px 16px">' +
      '<div style="color:var(--text3);font-size:13.5px">' + t('progress.empty') + '</div>' +
      '<div style="color:var(--text3);font-size:12px;margin-top:4px">' + t('progress.emptySub') + '</div>' +
      '<div style="margin-top:12px"><a class="btn sm soft" href="#/courses">' + ico('book', 14) + t('nav.courses') + '</a></div></div></section>';
  }
  const periodText = t('progress.teachingValue', { a: p.completedPeriods, b: p.totalPeriods });
  return '<section class="section">' +
    '<div class="sec-head"><h3>' + t('progress.title') + '</h3><span class="meta">' + t('progress.weekValue', { a: p.week, b: p.weeks }) + '</span></div>' +
    '<div class="card progress-card">' +
      '<div style="display:flex;align-items:center;gap:15px;position:relative">' +
        ringHtml(p.pct, 94) +
        '<div class="pstat-grid">' +
          '<div class="pstat"><b>' + p.completed + '</b><span>' + t('progress.attended') + '</span></div>' +
          '<div class="pstat"><b>' + p.remaining + '</b><span>' + t('progress.remaining') + '</span></div>' +
          '<div class="pstat"><b>' + p.total + '</b><span>' + t('progress.total') + '</span></div>' +
          '<div class="pstat"><b>' + p.totalPeriods + '</b><span>' + t('progress.teaching') + '</span></div>' +
        '</div>' +
      '</div>' +
      (p.ongoing ? '<div class="progress-note" style="margin-top:10px">' + esc(t('progress.ongoingNote', { n: p.ongoing })) + '</div>' : '') +
      '<div class="progress-link" style="display:block">' +
        '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text3);margin-bottom:6px">' +
          '<span>' + t('progress.week') + '</span><span>' + t('progress.weekValue', { a: p.week, b: p.weeks }) + '</span></div>' +
        '<div class="progress-mini"><i style="width:' + p.weekPct + '%"></i></div>' +
      '</div>' +
      '<div class="progress-link" style="border-top:0;margin-top:0;padding-top:8px">' +
        '<span style="font-size:11.5px">' + t('progress.teaching') + ' · ' + esc(periodText) + '</span>' +
        '<a href="#/courses" style="font-size:12px;color:var(--accent);font-weight:600">' + t('nav.courses') + ' →</a>' +
      '</div>' +
    '</div></section>';
}

function avatarHtml(size, act) {
  const av = S.state.profile.avatar;
  const nick = S.state.profile.nickname || t('me.noName');
  if (av) return '<div class="avatar" style="width:' + size + 'px;height:' + size + 'px"' + (act ? ' data-act="' + act + '"' : '') + '><img src="' + av + '" alt=""></div>';
  return '<div class="avatar" style="width:' + size + 'px;height:' + size + 'px"' + (act ? ' data-act="' + act + '"' : '') + '>' + esc(initialOf(nick)) + '</div>';
}
function courseRowHtml(c) {
  const st = courseStatus(c, todayStr());
  const p1 = periodTime(c.startPeriod), p2 = periodTime(c.endPeriod);
  return '<div class="course-item' + (st === 'ongoing' ? ' ongoing' : '') + '" data-act="openCourse" data-id="' + c.id + '">' +
    '<div class="course-time"><b>' + p1.start + '</b><span>' + p2.end + '</span></div>' +
    '<div class="course-bar" style="background:' + c.color + '"></div>' +
    '<div class="course-body">' +
      '<div class="course-name">' + esc(c.name) + (st === 'ongoing' ? '<span class="pill success">' + t('home.ongoing') + '</span>' : '') + '</div>' +
      '<div class="course-meta">' +
        (courseLocation(c) ? '<span>' + ico('pin', 12) + ' ' + esc(courseLocation(c)) + '</span>' : '') +
        (c.teacher ? '<span>' + esc(c.teacher) + '</span>' : '') +
        '<span>' + t('courses.periodNo', { n: c.startPeriod }) + (c.endPeriod > c.startPeriod ? '–' + c.endPeriod : '') + '</span>' +
      '</div>' +
    '</div></div>';
}
function todoRowHtml(x, showDate) {
  const due = x.due ? (showDate ? relativeDue(x.due) : '') : '';
  const prioColor = x.priority === 'high' ? '#E0524A' : x.priority === 'medium' ? '#DA9427' : '#95A1B5';
  return '<div class="todo-row' + (x.done ? ' done' : '') + '" data-act="openTodo" data-id="' + x.id + '">' +
    '<button class="ck ' + (x.done ? 'on' : '') + '" data-act="toggleTodo" data-id="' + x.id + '" aria-label="' + esc(t('todos.open')) + '">' + ico('check', 14) + '</button>' +
    '<div class="prio" style="background:' + (x.done ? 'transparent' : prioColor) + '"></div>' +
    '<div class="row-main"><div class="todo-title">' + esc(x.title) + '</div>' +
      '<div class="todo-sub">' + [due, categoryName(x.categoryId)].filter(Boolean).join(' · ') + '</div></div>' +
    '</div>';
}
function importantRowHtml(o) {
  const d = parseD(o.date);
  let right = '';
  if (o.kind === 'exam') {
    const left = examDaysLeft(o.obj);
    right = '<span class="pill danger">' + (left === 0 ? t('exams.today') : left === 1 ? t('exams.tomorrow') : t('exams.days', { n: left })) + '</span>';
  } else {
    right = '<span class="pill" style="background:' + hexA(EVENT_TYPE_COLOR[o.type] || '#94A3B8', .12) + ';color:' + (EVENT_TYPE_COLOR[o.type] || '#94A3B8') + '">' + typeLabel(o.type) + '</span>';
  }
  return '<div class="row" data-act="' + (o.kind === 'exam' ? 'openExam' : 'openEvent') + '" data-id="' + o.obj.id + '">' +
    '<div style="width:44px;flex:none;text-align:center"><div style="font-size:18px;font-weight:700;letter-spacing:-.02em">' + d.getDate() + '</div>' +
    '<div style="font-size:10.5px;color:var(--text3);margin-top:1px">' + fmtDate(d, { month: 'short' }) + '</div></div>' +
    '<div class="row-main"><div class="row-title">' + esc(o.title) + '</div>' +
    '<div class="row-sub">' + (o.start ? o.start + ' · ' : '') + weekdayName(isoDay(d), true) + '</div></div>' + right + '</div>';
}
