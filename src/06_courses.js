/* ============================================================
   13. 课程表
   ============================================================ */
function viewCourses() {
  const sem = curSemester();
  const week = courseWeek();
  const list = activeCoursesInWeek(week);
  const all = coursesOfSemester();

  let html = '<div class="top"><div><h1 class="h1">' + t('courses.title') + '</h1>' +
    '<div class="sub">' + esc(semLabel(sem)) + ' · ' + t('me.weekInfo', { n: week }) + '</div></div>' +
    '<div style="display:flex;gap:8px">' +
      '<button class="icon-btn" data-act="goImport" aria-label="' + esc(t('courses.import')) + '">' + ico('upload', 18) + '</button>' +
      '<button class="icon-btn" data-act="courseNew" aria-label="' + esc(t('courses.add')) + '">' + ico('plus', 18) + '</button>' +
    '</div></div>';

  html += '<div class="weekbar">' +
    '<div class="nav"><button data-act="courseWeekPrev" aria-label="' + esc(t('courses.prevWeek')) + '">' + ico('left', 20) + '</button>' +
    '<div class="wb-title">' + t('courses.weekN', { n: week }) + '<small>' + weekRangeLabel(sem, week) + '</small></div>' +
    '<button data-act="courseWeekNext" aria-label="' + esc(t('courses.nextWeek')) + '">' + ico('right', 20) + '</button></div>' +
    (week !== curWeek() ? '<button class="btn sm soft" data-act="courseWeekToday">' + t('courses.thisWeek') + '</button>' : '') +
    '</div>';

  if (!all.length) {
    html += emptyCard('book', t('courses.empty'), t('courses.emptySub'),
      '<div style="display:flex;gap:10px;justify-content:center">' +
      '<button class="btn primary" data-act="courseNew">' + ico('plus', 15) + t('courses.add') + '</button>' +
      '<button class="btn soft" data-act="goImport">' + ico('upload', 15) + t('courses.import') + '</button></div>');
    return html;
  }

  /* 课表 */
  html += '<div class="timetable">';
  html += '<div class="tt-head"><span></span>' + [1,2,3,4,5,6,7].map(d =>
    '<span class="' + (week === curWeek() && d === isoDay(new Date()) ? 'today' : '') + '">' + t('weekday.short.' + d) + '</span>').join('') + '</div>';
  html += '<div class="tt-grid">';
  const pc = S.state.settings.periods.length;
  for (let p = 1; p <= pc; p++) {
    const pt = periodTime(p);
    html += '<div class="tt-time" style="grid-column:1;grid-row:' + p + '"><b>' + p + '</b><span>' + pt.start + '</span></div>';
    for (let d = 1; d <= 7; d++) {
      html += '<div class="tt-cell" style="grid-column:' + (d + 1) + ';grid-row:' + p + '"></div>';
    }
  }
  list.forEach(c => {
    const span = Math.max(1, Number(c.endPeriod) - Number(c.startPeriod) + 1);
    const isToday = week === curWeek() && Number(c.day) === isoDay(new Date());
    html += '<button class="tt-course' + (isToday ? ' today' : '') + '" data-act="openCourse" data-id="' + c.id + '"' +
      ' style="grid-column:' + (Number(c.day) + 1) + ';grid-row:' + Number(c.startPeriod) + '/span ' + span + ';' +
      'background:' + hexA(c.color, 0.15) + ';background:color-mix(in srgb, ' + c.color + ' 14%, var(--card));border-left-color:' + c.color + '">' +
      '<b>' + esc(c.name) + '</b>' +
      (span >= 2 && courseLocation(c) ? '<span>' + esc(courseLocation(c)) + '</span>' : '') +
      '</button>';
  });
  html += '</div></div>';
  html += '<div class="hint" style="text-align:center">' + t('courses.swapHint') + '</div>';

  if (!list.length) {
    html += '<div class="card tight" style="margin-top:12px;text-align:center;color:var(--text3);font-size:13px">' + t('courses.noThisWeek') + '</div>';
  }

  /* 课程列表 */
  html += '<section class="section"><div class="sec-head"><h3>' + t('courses.manageList') + '</h3><span class="meta">' + t('courses.countN', { n: all.length }) + '</span></div>' +
    '<div class="card flush">' + all.slice().sort((a, b) => Number(a.day) - Number(b.day) || Number(a.startPeriod) - Number(b.startPeriod)).map(c =>
      '<div class="row" data-act="openCourse" data-id="' + c.id + '">' +
      '<div style="width:9px;height:9px;border-radius:3px;background:' + c.color + ';flex:none"></div>' +
      '<div class="row-main"><div class="row-title">' + esc(c.name) + '</div>' +
      '<div class="row-sub">' + weekdayName(Number(c.day)) + ' · ' + t('courses.periodNo', { n: c.startPeriod }) + (Number(c.endPeriod) > Number(c.startPeriod) ? '–' + c.endPeriod : '') + ' · ' + esc(courseLocation(c) || t('common.none')) + '</div></div>' +
      '<div class="row-end">' + (c.weekType !== 'all' ? '<span class="pill">' + (c.weekType === 'odd' ? t('f.weekOdd') : t('f.weekEven')) + '</span>' : '') + ico('right', 15) + '</div></div>').join('') + '</div></section>';
  return html;
}

function openCourseSheet(id) {
  const c = S.state.courses.find(x => x.id === id);
  if (!c) return;
  const status = courseStatus(c, todayStr());
  const body =
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:2px 0 4px">' +
      '<span class="pill" style="background:' + hexA(c.color, .14) + ';color:' + c.color + '">' + t('courses.weekType') + ' · ' + (c.weekType === 'odd' ? t('f.weekOdd') : c.weekType === 'even' ? t('f.weekEven') : t('f.weekAll')) + '</span>' +
      (status === 'ongoing' ? '<span class="pill success">' + t('home.ongoing') + '</span>' : '') +
    '</div>' +
    '<div class="detail-title">' + esc(c.name) + '</div>' +
    '<div style="font-size:13px;color:var(--text3);margin-bottom:10px">' + courseWeekText(c) + '</div>' +
    courseProgressBlockHtml(c) +
    '<div class="card pad">' +
      kv(t('courses.teacher'), c.teacher || t('common.none')) +
      kv(t('courses.location'), courseLocation(c) || t('common.none')) +
      kv(t('courses.time'), weekdayName(Number(c.day), true) + ' · ' + t('courses.periodNo', { n: c.startPeriod }) + (Number(c.endPeriod) > Number(c.startPeriod) ? '–' + Number(c.endPeriod) : '') + ' · ' + periodLabel(Number(c.startPeriod), Number(c.endPeriod))) +
      kv(t('courses.weeks'), courseWeekText(c)) +
      (c.note ? kv(t('courses.note'), c.note) : '') +
    '</div>' +
    '<button class="btn block danger" style="margin-top:14px" data-act="delCourse" data-id="' + c.id + '">' + ico('trash', 16) + t('common.delete') + '</button>';
  openSheet(t('courses.detail'), body,
    '<button class="btn" data-act="dupCourse" data-id="' + c.id + '">' + ico('copy', 16) + t('common.copy') + '</button>' +
    '<button class="btn primary" data-act="editCourse" data-id="' + c.id + '">' + ico('edit', 16) + t('common.edit') + '</button>');
}
function kv(k, v) { return '<div class="kv"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>'; }

function courseProgressBlockHtml(c) {
  const p = courseProgress(c);
  const family = courseFamily(c);
  if (!p.total) return '';
  const timeText = t('progress.teachingValue', { a: p.completedPeriods, b: p.totalPeriods });
  return '<div class="card pad course-progress-card" data-act="courseRecords" data-id="' + c.id + '" style="margin-bottom:12px;position:relative">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">' +
      '<div style="font-size:13px;font-weight:650">' + t('progress.title') + '</div>' +
      '<span class="meta" style="font-size:10.5px;color:var(--text3)">' + t('progress.weekValue', { a: p.week, b: p.weeks }) + '</span>' +
    '</div>' +
    '<div style="display:flex;align-items:center;gap:14px">' +
      ringHtml(p.pct, 68) +
      '<div style="flex:1;min-width:0;display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">' +
        '<div class="pstat"><b style="font-size:18px">' + p.completed + '</b><span>' + t('progress.attended') + '</span></div>' +
        '<div class="pstat"><b style="font-size:18px">' + p.remaining + '</b><span>' + t('progress.remaining') + '</span></div>' +
        '<div class="pstat"><b style="font-size:18px">' + p.total + '</b><span>' + t('progress.total') + '</span></div>' +
      '</div>' +
    '</div>' +
    '<div class="progress-mini" style="margin-top:12px"><i style="width:' + p.pct + '%"></i></div>' +
    '<div class="progress-link" style="padding-top:8px;margin-top:8px;border-top:0">' +
      '<span style="font-size:11.5px">' + t('progress.teaching') + ' · ' + esc(timeText) + '</span>' +
      '<b style="font-size:12px">' + t('progress.viewRecords') + ' →</b>' +
    '</div>' +
    (family.length > 1 ? '<div style="font-size:10.5px;color:var(--text3);margin-top:4px">' + esc(t('progress.familyHint', { n: family.length })) + '</div>' : '') +
    '</div>';
}
function openCourseRecords(courseId) {
  const c = S.state.courses.find(x => x.id === courseId);
  if (!c) return;
  S.ui.courseRecordsId = courseId;
  const sem = curSemester();
  const family = courseFamily(c);
  const all = [];
  family.forEach(x => courseOccurrencesFor(x, sem).forEach(o => all.push(o)));
  all.sort((a, b) => (a.date + pad2(a.startPeriod)).localeCompare(b.date + pad2(b.startPeriod)));
  const active = all.filter(o => !o.excluded);
  const p = computeProgress(family, sem);
  let body = '<div class="detail-title" style="font-size:23px">' + esc(c.name) + '</div>' +
    '<div style="font-size:12.5px;color:var(--text3);margin:4px 0 12px">' +
      t('progress.recordsSub', { n: all.length }) + '</div>' +
    '<div class="card pad" style="margin-bottom:12px;display:flex;align-items:center;gap:12px">' +
      ringHtml(p.pct, 56) +
      '<div style="flex:1;min-width:0;font-size:12px;color:var(--text3);line-height:1.7">' +
        '<div><b style="font-size:17px;color:var(--text);font-weight:700">' + p.completed + '</b> / ' + p.total + ' · ' + t('progress.attended') + '</div>' +
        '<div>' + t('progress.teaching') + ' · ' + esc(t('progress.teachingValue', { a: p.completedPeriods, b: p.totalPeriods })) + '</div>' +
      '</div></div>' +
    '<div class="card flush">';
  if (!all.length) {
    body += '<div class="card pad" style="text-align:center;color:var(--text3);font-size:13px">' + t('progress.recordsEmpty') + '</div>';
  } else {
    all.forEach(o => {
      const d = parseD(o.date);
      const st = occurrenceStatus(o);
      const tag = o.tag === 'cancel' ? t('progress.tagCancel') : o.tag === 'move' ? t('progress.tagMove') : o.tag === 'makeup' ? t('progress.tagMakeup') : '';
      const status = o.excluded ? t('progress.statusExcluded') : st === 'completed' ? t('progress.statusCompleted') : st === 'ongoing' ? t('progress.statusOngoing') : t('progress.statusFuture');
      const cls = st === 'completed' || st === 'ongoing' ? 'success' : o.excluded ? '' : 'accent';
      const time = periodTime(o.startPeriod).start + '–' + periodTime(o.endPeriod).end;
      const loc = [o.building, o.room].filter(Boolean).join(' ');
      const canAdjust = !o.excluded && o.source === 'regular';
      const rowStart = '<div class="record-row"' + (canAdjust ? ' data-act="adjustOccurrence" data-id="' + o.courseId + '" data-date="' + o.date + '" data-sp="' + o.startPeriod + '" data-ep="' + o.endPeriod + '"' : '') + '>' +
        '<div class="record-date"><b>' + d.getDate() + '</b><span>' + esc(fmtDate(d, { month: 'short' })) + '</span></div>' +
        '<div class="record-main"><div class="t">' + esc(weekdayName(isoDay(d), true)) + ' · ' + time + '</div>' +
        '<div class="s">' + esc(loc || t('common.none')) + (tag ? ' <span class="record-tag">' + esc(tag) + '</span>' : '') + '</div></div>';
      const right = o.adjustId ?
        '<button class="icon-btn sm" data-act="delAdjustment" data-id="' + o.adjustId + '" aria-label="' + esc(t('progress.deleteAdjust')) + '" style="width:30px;height:30px">' + ico('trash', 14) + '</button>' :
        '<span class="pill ' + cls + '">' + esc(status) + '</span>';
      body += rowStart + right + '</div>';
    });
  }
  body += '</div>' +
    '<div class="hint" style="margin-top:12px">' + t('progress.recordHint') + '</div>';
  openSheet(t('progress.recordsTitle'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.close') + '</button>' +
    '<button class="btn primary" data-act="courseAdjustNew" data-id="' + c.id + '">' + ico('plus', 14) + t('progress.makeupAction') + '</button>');
}
function openOccurrenceAdjust(courseId, date, sp, ep) {
  const c = S.state.courses.find(x => x.id === courseId);
  if (!c) return;
  const time = periodTime(sp).start + '–' + periodTime(ep).end;
  const body = '<div class="detail-title" style="font-size:20px">' + esc(c.name) + '</div>' +
    '<div style="font-size:13px;color:var(--text3);margin:4px 0 12px">' + esc(fmtDate(date, { month: 'long', day: 'numeric', weekday: 'long' })) + ' · ' + time + '</div>' +
    '<div class="notice gray" style="margin-bottom:12px">' + t('progress.adjustHint') + '</div>' +
    '<div class="card pad">' + kv(t('progress.original'), fmtDate(date, { month: 'short', day: 'numeric' }) + ' · ' + time + ' · ' + (courseLocation(c) || t('common.none'))) + '</div>';
  openSheet(t('progress.adjustTitle'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn danger" data-act="cancelOccurrence" data-id="' + courseId + '" data-date="' + date + '" data-sp="' + sp + '" data-ep="' + ep + '">' + t('progress.cancelAction') + '</button>' +
    '<button class="btn primary" data-act="moveOccurrenceForm" data-id="' + courseId + '" data-date="' + date + '" data-sp="' + sp + '" data-ep="' + ep + '">' + t('progress.moveAction') + '</button>');
}
function courseAdjustForm(courseId, type, fromDate, fromSp, fromEp) {
  const c = S.state.courses.find(x => x.id === courseId);
  if (!c) return;
  const sem = curSemester();
  const perOpts = S.state.settings.periods.map((p, i) => ({ v: i + 1, l: (i + 1) + ' · ' + p.start + '–' + p.end }));
  const sp = Number(fromSp) || Number(c.startPeriod) || 1;
  const ep = Number(fromEp) || Number(c.endPeriod) || sp;
  const isMove = type === 'move';
  const title = isMove ? t('progress.moveAction') : t('progress.makeupAction');
  const body =
    '<div class="detail-title" style="font-size:19px">' + esc(c.name) + '</div>' +
    (isMove ? '<div style="font-size:12.5px;color:var(--text3);margin:4px 0 12px">' + t('progress.original') + ' · ' + esc(fmtDate(fromDate || todayStr(), { month: 'long', day: 'numeric', weekday: 'long' })) + ' · ' + periodLabel(sp, ep) + '</div>' : '<div style="height:6px"></div>') +
    '<div class="notice gray" style="margin-bottom:12px">' + (isMove ? t('progress.moveHint') : t('progress.makeupHint')) + '</div>' +
    field(t('progress.newDate'), '<input id="f-adate" class="input" type="date" min="' + sem.startDate + '" max="' + ymd(addDays(parseD(sem.startDate), sem.weeks * 7 - 1)) + '" value="' + esc(isMove ? (fromDate || todayStr()) : todayStr()) + '">', true) +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('progress.newStart') + '</div>' + selectHtml('f-astart', perOpts, sp) + '</div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('progress.newEnd') + '</div>' + selectHtml('f-aend', perOpts, ep) + '</div>' +
    '</div>' +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.building') + '</div><input id="f-abuilding" class="input" maxlength="20" value="' + esc(c.building || '') + '"></div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.room') + '</div><input id="f-aroom" class="input" maxlength="20" value="' + esc(c.room || '') + '"></div>' +
    '</div>' +
    field(t('progress.note'), '<textarea id="f-anote" maxlength="80" placeholder="' + esc(t('progress.note')) + '"></textarea>');
  openSheet(title, body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveCourseAdjust" data-id="' + courseId + '" data-type="' + type + '" data-from="' + esc(fromDate || '') + '" data-fsp="' + sp + '">' + t('common.save') + '</button>');
}
function saveCourseAdjust(courseId, type, fromDate, fromSp) {
  const c = S.state.courses.find(x => x.id === courseId);
  if (!c) return;
  const date = inputRaw('f-adate');
  if (!date) { toast(t('progress.dateRequired')); return; }
  let sp = Number(inputVal('f-astart')) || 1, ep = Number(inputVal('f-aend')) || sp;
  if (ep < sp) { const tmp = sp; sp = ep; ep = tmp; }
  const adj = {
    id: uid(), courseId, type,
    fromDate: type === 'cancel' ? (fromDate || '') : (fromDate || ''),
    fromStartPeriod: Number(fromSp) || 0,
    toDate: type === 'cancel' ? '' : date,
    startPeriod: sp, endPeriod: ep,
    building: inputVal('f-abuilding'), room: inputVal('f-aroom'), note: inputVal('f-anote')
  };
  if (type === 'move' && !adj.fromDate) { toast(t('progress.dateRequired')); return; }
  S.state.adjustments = S.state.adjustments || [];
  S.state.adjustments.push(adj);
  const back = S.ui.courseRecordsId;
  closeSheet(); persist(); render();
  if (back && S.state.courses.some(x => x.id === back)) setTimeout(() => openCourseRecords(back), 30);
  toast(t('progress.adjustSaved'));
}
function cancelOccurrence(courseId, date, sp) {
  askConfirm(t('progress.cancelAction'), t('progress.cancelWarn'), t('progress.cancelAction'), () => {
    S.state.adjustments = S.state.adjustments || [];
    S.state.adjustments.push({ id: uid(), courseId, type: 'cancel', fromDate: date, fromStartPeriod: Number(sp) || 0, toDate: '', startPeriod: Number(sp) || 1, endPeriod: Number(sp) || 1, building: '', room: '', note: '' });
    const back = S.ui.courseRecordsId;
    closeSheet(true); persist(); render();
    if (back) setTimeout(() => openCourseRecords(back), 30);
    toast(t('progress.cancelDone'));
  }, true);
}
function deleteAdjustment(id) {
  const adj = (S.state.adjustments || []).find(a => a.id === id);
  if (!adj) return;
  askConfirm(t('progress.deleteAdjust'), t('progress.deleteAdjustWarn'), t('progress.deleteAdjust'), () => {
    S.state.adjustments = S.state.adjustments.filter(a => a.id !== id);
    const back = S.ui.courseRecordsId;
    closeSheet(true); persist(); render();
    if (back) setTimeout(() => openCourseRecords(back), 30);
    toast(t('progress.adjustDeleted'));
  }, true);
}

const C = { color: COURSE_COLORS[0], weekType: 'all' };
function courseForm(id) {
  const sem = curSemester();
  const editing = id ? S.state.courses.find(x => x.id === id) : null;
  const c = editing || {
    name: '', teacher: '', building: '', room: '', day: isoDay(new Date()),
    startPeriod: 1, endPeriod: 1, startWeek: 1, endWeek: Math.min(16, sem.weeks), weekType: 'all',
    color: COURSE_COLORS[(S.state.courses.length) % COURSE_COLORS.length], note: ''
  };
  C.color = c.color; C.weekType = c.weekType;
  const dayOpts = [1,2,3,4,5,6,7].map(d => ({ v: d, l: weekdayName(d, true) }));
  const perOpts = S.state.settings.periods.map((p, i) => ({ v: i + 1, l: (i + 1) + ' · ' + p.start + '–' + p.end }));
  const body =
    field(t('f.name'), '<input id="f-name" class="input" maxlength="40" placeholder="' + esc(t('f.namePh')) + '" value="' + esc(c.name) + '">', true) +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.teacher') + '</div><input id="f-teacher" class="input" maxlength="20" placeholder="' + esc(t('f.teacherPh')) + '" value="' + esc(c.teacher) + '"></div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.day') + '</div>' + selectHtml('f-day', dayOpts, c.day) + '</div>' +
    '</div>' +
    '<div class="grid2">' +
      '<div class="field"><div class="label">' + t('f.building') + '</div><input id="f-building" class="input" maxlength="20" placeholder="' + esc(t('f.building')) + '" value="' + esc(c.building) + '"></div>' +
      '<div class="field"><div class="label">' + t('f.room') + '</div><input id="f-room" class="input" maxlength="20" placeholder="' + esc(t('f.room')) + '" value="' + esc(c.room) + '"></div>' +
    '</div>' +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.startPeriod') + '</div>' + selectHtml('f-sp', perOpts, c.startPeriod) + '</div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.endPeriod') + '</div>' + selectHtml('f-ep', perOpts, c.endPeriod) + '</div>' +
    '</div>' +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.startWeek') + '</div><input id="f-sw" class="input" type="number" min="1" max="' + Math.max(sem.weeks, 30) + '" value="' + c.startWeek + '"></div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('f.endWeek') + '</div><input id="f-ew" class="input" type="number" min="1" max="' + Math.max(sem.weeks, 30) + '" value="' + c.endWeek + '"></div>' +
    '</div>' +
    field(t('f.weekType'), '<div class="seg" id="f-wt-seg">' +
      [['all', t('f.weekAll')],['odd', t('f.weekOdd')],['even', t('f.weekEven')]].map(o =>
        '<button type="button" class="' + (C.weekType === o[0] ? 'on' : '') + '" data-act="pickWeekType" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>') +
    field(t('courses.color'), '<div class="swatches" id="f-swatches">' + COURSE_COLORS.map(col =>
      '<button type="button" class="swatch ' + (C.color === col ? 'on' : '') + '" style="background:' + col + '" data-act="pickColor" data-v="' + col + '" aria-label="' + col + '">' + ico('check', 15) + '</button>').join('') + '</div>') +
    field(t('f.note'), '<textarea id="f-note" maxlength="120" placeholder="' + esc(t('f.notePh')) + '">' + esc(c.note) + '</textarea>');
  openSheet(editing ? t('courses.formEdit') : t('courses.formAdd'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveCourse" data-id="' + (id || '') + '">' + t('common.save') + '</button>');
}

function weekOverlap(a, b) {
  const from = Math.max(Number(a.startWeek), Number(b.startWeek));
  const to = Math.min(Number(a.endWeek), Number(b.endWeek));
  for (let w = from; w <= to; w++) if (isActiveWeek(a, w) && isActiveWeek(b, w)) return true;
  return false;
}
function findCourseConflict(c) {
  return S.state.courses.find(x => x.id !== c.id && x.semesterId === c.semesterId && Number(x.day) === Number(c.day) &&
    Number(x.startPeriod) <= Number(c.endPeriod) && Number(c.startPeriod) <= Number(x.endPeriod) && weekOverlap(x, c));
}
function commitCourse(c) {
  const idx = S.state.courses.findIndex(x => x.id === c.id);
  if (idx >= 0) S.state.courses[idx] = c; else S.state.courses.push(c);
  closeSheet();
  persist();
  render();
  toast(idx >= 0 ? t('courses.updated') : t('courses.added'));
}
function saveCourseForm(id) {
  const name = inputVal('f-name');
  if (!name) { toast(t('msg.nameRequired')); return; }
  let sp = Number(inputVal('f-sp')) || 1, ep = Number(inputVal('f-ep')) || sp;
  if (ep < sp) { const tmp = sp; sp = ep; ep = tmp; }
  let sw = Number(inputVal('f-sw')) || 1, ew = Number(inputVal('f-ew')) || sw;
  if (ew < sw) { const tmp = sw; sw = ew; ew = tmp; }
  sw = clamp(sw, 1, 30); ew = clamp(ew, sw, 30);
  const c = {
    id: id || uid(),
    semesterId: curSemester().id,
    name: name,
    teacher: inputVal('f-teacher'),
    building: inputVal('f-building'),
    room: inputVal('f-room'),
    day: Number(inputVal('f-day')),
    startPeriod: clamp(sp, 1, S.state.settings.periods.length),
    endPeriod: clamp(ep, 1, S.state.settings.periods.length),
    startWeek: sw, endWeek: ew,
    weekType: C.weekType,
    color: C.color,
    note: inputVal('f-note')
  };
  const conflict = findCourseConflict(c);
  if (conflict) {
    askConfirm(t('courses.conflictTitle'),
      conflict.name + ' · ' + weekdayName(Number(conflict.day)) + ' · ' + t('courses.periodNo', { n: conflict.startPeriod }) + '\n' + t('courses.conflict'),
      t('common.confirm'), () => commitCourse(c));
    return;
  }
  commitCourse(c);
}

/* ============================================================
   14. 学期管理
   ============================================================ */
function viewSemesters() {
  const sems = S.state.semesters;
  let html = backbar(t('semester.title')) +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('semester.title') + '</h1>' +
    '<div class="sub">' + t('semester.weekNow', { n: curWeek() }) + '</div></div>' +
    '<button class="icon-btn" data-act="semesterNew" aria-label="' + esc(t('semester.add')) + '">' + ico('plus', 18) + '</button></div>' +
    '<div class="card flush">' + sems.map(s => {
      const isCur = s.id === S.state.currentSemesterId;
      return '<div class="row" data-act="editSemester" data-id="' + s.id + '">' +
        '<div class="row-main"><div class="row-title">' + esc(semLabel(s)) + (isCur ? ' <span class="pill accent" style="margin-left:4px">' + t('semester.current') + '</span>' : '') + '</div>' +
        '<div class="row-sub">' + fmtDateLong(s.startDate) + ' · ' + (LANG === 'en-US' ? s.weeks + ' weeks' : s.weeks + ' 周') + '</div></div>' +
        '<div class="row-end">' + ico('right', 15) + '</div></div>';
    }).join('') + '</div>' +
    '<div class="hint">' + t('semester.deleteWarn') + '</div>';
  return html;
}
function semesterForm(id) {
  const s = id ? S.state.semesters.find(x => x.id === id) : null;
  const sem = s || { name: semesterName(), startDate: ymd(mondayOf(new Date())), weeks: 20 };
  const isCur = s && s.id === S.state.currentSemesterId;
  const body =
    field(t('semester.name'), '<input id="f-sname" class="input" maxlength="30" placeholder="' + esc(t('semester.namePh')) + '" value="' + esc(semLabel(sem)) + '">', true) +
    '<div class="grid2">' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('semester.start') + '</div><input id="f-sstart" class="input" type="date" value="' + sem.startDate + '"></div>' +
      '<div class="field" style="margin-top:0"><div class="label">' + t('semester.weeks') + '</div><input id="f-sweeks" class="input" type="number" min="1" max="30" value="' + sem.weeks + '"></div>' +
    '</div>' +
    (!isCur ? '<button class="btn block soft" data-act="setSemesterCurrent" data-id="' + (id || '') + '">' + ico('check', 16) + t('semester.setCurrent') + '</button>' : '') +
    (id ? '<button class="btn block danger" style="margin-top:10px" data-act="delSemester" data-id="' + id + '">' + ico('trash', 16) + t('common.delete') + '</button>' : '');
  openSheet(id ? t('semester.edit') : t('semester.formAdd'), body,
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveSemester" data-id="' + (id || '') + '">' + t('common.save') + '</button>');
}
function saveSemesterForm(id) {
  const name = inputVal('f-sname');
  if (!name) { toast(t('msg.nameRequired')); return; }
  let start = inputRaw('f-sstart');
  if (!start) { toast(t('msg.dateRequired')); return; }
  const weeks = clamp(Number(inputVal('f-sweeks')) || 20, 1, 30);
  if (id) {
    const s = S.state.semesters.find(x => x.id === id);
    if (s) { s.name = name; s.auto = false; s.startDate = start; s.weeks = weeks; }
  } else {
    const s = { id: uid(), name, auto: false, startDate: start, weeks };
    S.state.semesters.push(s);
    S.state.currentSemesterId = s.id;
  }
  S.ui.courseWeek = null;
  closeSheet(); persist(); render(); toast(t('common.saved'));
}
function setSemesterCurrent(id) {
  if (S.state.semesters.some(x => x.id === id)) {
    S.state.currentSemesterId = id;
    S.ui.courseWeek = null;
    persist(); render(); toast(t('common.saved'));
  }
}

/* ============================================================
   15. 课程时间设置
   ============================================================ */
function viewPeriods() {
  const periods = S.state.settings.periods;
  let html = backbar(t('periods.title')) +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('periods.title') + '</h1>' +
    '<div class="sub">' + t('periods.hint') + '</div></div></div>' +
    '<div class="card pad" style="margin-top:6px">' +
    '<div class="label">' + t('periods.count') + '</div>' +
    '<select id="p-count" data-act="periodCount">' + [4,5,6,7,8,9,10,11,12,13,14].map(n =>
      '<option value="' + n + '"' + (n === periods.length ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
    '</div>' +
    '<div class="card flush" style="margin-top:12px" id="p-list">' + Array.from({ length: 14 }, (_, i) => {
      const p = periods[i] || { start: '08:00', end: '08:45' };
      const hidden = i + 1 > periods.length;
      return '<div class="row" data-pi="' + (i + 1) + '" style="' + (hidden ? 'display:none' : '') + '">' +
        '<div style="width:42px;flex:none;font-size:13px;color:var(--text2);font-weight:600">' + t('periods.periodN', { n: i + 1 }) + '</div>' +
        '<input class="input" type="time" data-pstart="' + (i + 1) + '" value="' + p.start + '" style="padding:8px 10px;font-size:14px">' +
        '<span style="color:var(--text3)">–</span>' +
        '<input class="input" type="time" data-pend="' + (i + 1) + '" value="' + p.end + '" style="padding:8px 10px;font-size:14px">' +
        '</div>';
    }).join('') + '</div>' +
    '<div style="margin-top:16px"><button class="btn primary block" data-act="savePeriods">' + t('common.save') + '</button></div>';
  return html;
}
function savePeriods() {
  const count = Number(inputVal('p-count')) || 12;
  const list = [];
  for (let i = 1; i <= count; i++) {
    const start = document.querySelector('[data-pstart="' + i + '"]').value || '08:00';
    const end = document.querySelector('[data-pend="' + i + '"]').value || '08:45';
    if (timeToMin(end) <= timeToMin(start)) { toast(t('periods.invalid', { n: i })); return; }
    list.push({ no: i, start, end });
  }
  S.state.settings.periods = list;
  persist(); render(); toast(t('common.saved'));
}

/* ============================================================
   16. 分类管理
   ============================================================ */
function viewCategories() {
  const cats = S.state.categories;
  let html = backbar(t('categories.title')) +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('categories.title') + '</h1></div>' +
    '<button class="icon-btn" data-act="catNew" aria-label="' + esc(t('categories.add')) + '">' + ico('plus', 18) + '</button></div>' +
    '<div class="card flush">' + cats.map(c => {
      const n = S.state.todos.filter(x => x.categoryId === c.id && !x.done).length;
      return '<div class="row">' +
        '<div class="settings-icon g5">' + ico('layers', 16) + '</div>' +
        '<div class="row-main"><div class="row-title">' + esc(categoryName(c.id)) + '</div><div class="row-sub">' + t('todos.countLeft', { n: n }) + '</div></div>' +
        '<button class="icon-btn sm" data-act="editCat" data-id="' + c.id + '">' + ico('edit', 16) + '</button>' +
        '<button class="icon-btn sm" data-act="delCat" data-id="' + c.id + '">' + ico('trash', 16) + '</button></div>';
    }).join('') + '</div>' +
    '<div class="hint">' + t('categories.inUse') + '</div>';
  return html;
}
function categoryForm(id) {
  const c = id ? S.state.categories.find(x => x.id === id) : null;
  openSheet(c ? t('common.edit') : t('categories.add'),
    field(t('categories.name'), '<input id="f-cname" class="input" maxlength="16" placeholder="' + esc(t('categories.namePh')) + '" value="' + esc(c ? categoryName(c.id) : '') + '">', true),
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="saveCat" data-id="' + (id || '') + '">' + t('common.save') + '</button>');
}
