/* ============================================================
   28. 导入课程
   ============================================================ */
function viewImport() {
  const rows = S.ui.importRows;
  const hasRows = !!(rows && rows.length);
  let html = backbar(t('import.title'), '/courses') +
    '<div class="top" style="padding-top:4px"><div><h1 class="h2">' + t('import.title') + '</h1>' +
    '<div class="sub">' + (hasRows ? t('import.checkHint') : t('import.source')) + '</div></div></div>' +
    (hasRows ? '' : '<div class="list" style="margin-top:8px">' +
      '<div class="row" data-act="courseNew"><div class="settings-icon g5">' + ico('edit', 17) + '</div>' +
        '<div class="row-main"><div class="row-title">' + t('import.manual') + '</div><div class="row-sub">' + t('import.manualDesc') + '</div></div>' +
        '<div class="row-end">' + ico('right', 14) + '</div></div>' +
      '<div class="row" data-act="pickImportFile"><div class="settings-icon g3">' + ico('upload', 17) + '</div>' +
        '<div class="row-main"><div class="row-title">' + t('import.file') + '</div><div class="row-sub">' + t('import.fileHint') + '</div></div>' +
        '<div class="row-end">' + ico('right', 14) + '</div></div>' +
      '<div class="row" data-act="pickImportImage"><div class="settings-icon g4">' + ico('image', 17) + '</div>' +
        '<div class="row-main"><div class="row-title">' + t('import.image') + '</div><div class="row-sub">' + t('import.imageHint') + '</div></div>' +
        '<div class="row-end">' + ico('right', 14) + '</div></div>' +
      '<div class="row" data-act="pasteImport"><div class="settings-icon g2">' + ico('copy', 17) + '</div>' +
        '<div class="row-main"><div class="row-title">' + t('import.paste') + '</div><div class="row-sub">' + t('import.pasteDesc') + '</div></div>' +
        '<div class="row-end">' + ico('right', 14) + '</div></div>' +
      '<div class="row" data-act="copySemester"><div class="settings-icon g6">' + ico('copy', 17) + '</div>' +
        '<div class="row-main"><div class="row-title">' + t('import.copyTitle') + '</div><div class="row-sub">' + t('import.copyDesc') + '</div></div>' +
        '<div class="row-end">' + ico('right', 14) + '</div></div>' +
    '</div>' +
    '<input type="file" id="import-file" accept=".xlsx,.csv,text/csv" style="display:none">' +
    '<input type="file" id="import-image" accept="image/*" style="display:none">') +
    (hasRows ? '' : '<div class="card pad" style="margin-top:16px">' +
      '<div style="font-size:13.5px;font-weight:600;margin-bottom:6px">' + t('import.template') + '</div>' +
      '<div style="font-size:12.5px;color:var(--text3);line-height:1.7">' + t('import.hint') + '</div>' +
      '<button class="btn soft sm" style="margin-top:10px" data-act="downloadTemplate">' + ico('download', 15) + t('import.template') + '</button>' +
    '</div>') +
    (S.ui.ocrLoading ? '<div class="card pad" style="margin-top:16px;text-align:center"><div id="ocr-status" style="font-size:13px;color:var(--text2)">' + esc(S.ui.ocrStatus || t('import.ocrLoading')) + '</div>' +
      '<div class="progress" style="margin-top:10px"><i id="ocr-bar" style="width:' + Math.max(0, S.ui.ocrProgress || 0) + '%"></i></div>' +
      '<div class="hint" style="margin-top:8px">' + t('import.modelHint') + '</div></div>' : '') +
    (S.ui.ocrText ? '<div class="card pad" style="margin-top:16px"><div class="label">' + t('import.rawText') + '</div>' +
      '<textarea id="ocr-text" style="min-height:120px;font-size:13px">' + esc(S.ui.ocrText) + '</textarea>' +
      '<div class="hint">' + t('import.rawHint') + '</div>' +
      '<button class="btn soft sm" style="margin-top:10px" data-act="ocrParse">' + ico('sparkles', 15) + t('import.parseRows') + '</button></div>' : '');
  if (hasRows) {
    html += importPreviewHtml(rows);
    html += '<button class="btn soft block" style="margin-top:12px" data-act="importReset">' + t('import.again') + '</button>';
  } else if (S.ui.importLoaded) {
    html += '<div class="card pad" style="margin-top:16px;text-align:center;color:var(--text3);font-size:13px">' + t('import.noRows') + '</div>' +
      '<button class="btn soft block" style="margin-top:12px" data-act="importReset">' + t('import.again') + '</button>';
  }
  return html;
}
function importPreviewHtml(rows) {
  const included = rows.filter(r => r.include).length;
  return '<section class="section"><div class="sec-head"><h3>' + t('import.preview') + '</h3>' +
    '<button class="link" data-act="importToggleAll">' + (included === rows.length ? t('import.includeAll') + ' ✓' : t('import.includeAll')) + '</button></div>' +
    '<div class="notice gray" style="margin-bottom:10px">' + t('import.previewHint') + '</div>' +
    rows.map((r, i) => importRowCard(r, i)).join('') +
    '<button class="btn primary block" style="margin-top:16px" data-act="importConfirm">' + t('import.confirm', { n: included }) + '</button></section>';
}
function importRowCard(r, i) {
  const dayOpts = [1,2,3,4,5,6,7].map(d => ({ v: d, l: weekdayName(d) }));
  return '<div class="preview-card">' +
    '<div class="preview-top">' +
      '<button class="ck ' + (r.include ? 'on' : '') + '" data-act="importToggle" data-idx="' + i + '">' + ico('check', 13) + '</button>' +
      '<input class="mini-input" style="font-weight:600" data-idx="' + i + '" data-field="name" value="' + esc(r.name) + '" placeholder="' + esc(t('f.name')) + '">' +
      '<button class="icon-btn sm" data-act="importRemove" data-idx="' + i + '">' + ico('x', 14) + '</button>' +
    '</div>' +
    '<div class="pair" style="margin-bottom:7px">' +
      '<div><span class="mini-label">' + t('f.day') + '</span><select class="mini-input" data-idx="' + i + '" data-field="day">' +
        dayOpts.map(o => '<option value="' + o.v + '"' + (String(o.v) === String(r.day) ? ' selected' : '') + '>' + o.l + '</option>').join('') + '</select></div>' +
      '<div><span class="mini-label">' + t('f.weekType') + '</span><select class="mini-input" data-idx="' + i + '" data-field="weekType">' +
        [['all', t('f.weekAll')],['odd', t('f.weekOdd')],['even', t('f.weekEven')]].map(o => '<option value="' + o[0] + '"' + (r.weekType === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>' +
    '</div>' +
    '<div class="pair" style="margin-bottom:7px">' +
      '<div><span class="mini-label">' + t('f.startPeriod') + '</span><input class="mini-input" type="number" min="1" max="14" data-idx="' + i + '" data-field="startPeriod" value="' + r.startPeriod + '"></div>' +
      '<div><span class="mini-label">' + t('f.endPeriod') + '</span><input class="mini-input" type="number" min="1" max="14" data-idx="' + i + '" data-field="endPeriod" value="' + r.endPeriod + '"></div>' +
    '</div>' +
    '<div class="pair" style="margin-bottom:7px">' +
      '<div><span class="mini-label">' + t('f.startWeek') + '</span><input class="mini-input" type="number" min="1" max="30" data-idx="' + i + '" data-field="startWeek" value="' + r.startWeek + '"></div>' +
      '<div><span class="mini-label">' + t('f.endWeek') + '</span><input class="mini-input" type="number" min="1" max="30" data-idx="' + i + '" data-field="endWeek" value="' + r.endWeek + '"></div>' +
    '</div>' +
    '<div class="pair" style="margin-bottom:7px">' +
      '<div><span class="mini-label">' + t('f.teacher') + '</span><input class="mini-input" data-idx="' + i + '" data-field="teacher" value="' + esc(r.teacher || '') + '"></div>' +
      '<div><span class="mini-label">' + t('f.room') + '</span><input class="mini-input" data-idx="' + i + '" data-field="room" value="' + esc(r.room || '') + '"></div>' +
    '</div>' +
    '<div class="pair">' +
      '<div><span class="mini-label">' + t('f.building') + '</span><input class="mini-input" data-idx="' + i + '" data-field="building" value="' + esc(r.building || '') + '"></div>' +
      '<div><span class="mini-label">' + t('courses.color') + '</span><select class="mini-input" data-idx="' + i + '" data-field="color">' +
        COURSE_COLORS.map((col, ci) => '<option value="' + col + '"' + (col === r.color ? ' selected' : '') + '>' + t('colorName.' + (ci + 1)) + '</option>').join('') + '</select></div>' +
    '</div>' +
  '</div>';
}

/* ---------- 文件解析：CSV / XLSX ---------- */
function parseCSV(text) {
  text = String(text).replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else {
      if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (c === '\r') {}
      else cur += c;
    }
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.map(r => r.map(x => String(x).trim()));
}
/* ---------- 粘贴文本导入 ---------- */
function splitPastedText(text) {
  const src = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const firstLine = (src.split('\n').find(l => l.trim()) || '');
  const count = ch => (firstLine.split(ch).length - 1);
  let delim = '\t';
  if (count('\t') > 0) delim = '\t';
  else if (count(',') > 0) delim = ',';
  else if (count('，') > 0) delim = '，';
  else {
    return src.split('\n').filter(l => l.trim()).map(l => l.trim().split(/\s{2,}|\s+/).map(x => x.trim()));
  }
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else {
      if (c === '"') q = true;
      else if (c === delim) { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.map(r => r.map(x => String(x).trim()));
}
function openPasteImport() {
  openSheet(t('import.pasteTitle'),
    '<div style="font-size:13px;color:var(--text2);line-height:1.75;margin:2px 0 12px">' + t('import.pasteIntro') + '</div>' +
    '<textarea id="paste-box" style="min-height:180px;font-size:13px;line-height:1.6" placeholder="' + esc(t('import.pastePlaceholder')) + '"></textarea>' +
    '<div class="hint">' + t('import.pasteHelp') + '</div>',
    '<button class="btn" data-act="closeSheet">' + t('common.cancel') + '</button>' +
    '<button class="btn primary" data-act="pasteParse">' + t('import.pasteParse') + '</button>'
  );
}
function parsePasteInput() {
  const el = document.getElementById('paste-box');
  const text = el ? el.value : '';
  if (!String(text).trim()) { toast(t('import.pasteEmpty')); return; }
  let courses = [];
  GRID_PERIOD_TIMES = null;
  try {
    courses = looksLikeGridTimetable(text) ? parseGridTimetable(text) : rowsToCourses(splitPastedText(text));
  }
  catch (e) { console.error(e); }
  if (!courses.length) { toast(t('import.pasteFail')); return; }
  S.ui.importRows = courses;
  S.ui.importPeriods = GRID_PERIOD_TIMES ? GRID_PERIOD_TIMES.slice() : null;
  S.ui.importLoaded = true;
  S.ui.importMode = 'paste';
  if (S.ui.ocrText) S.ui.ocrText = null;
  closeSheet(true);
  render();
}

/* ---------- 网格课表（教务系统 / 课表 App 复制的「节次 × 星期」） ---------- */
const CN_PERIOD_IDX = { '一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11,'十二':12 };
function looksLikeGridTimetable(text) {
  return /第\s*[一二三四五六七八九十]{1,2}\s*大节/.test(text) || (/节次/.test(text) && /星期/.test(text));
}
function collectWeekSpecs(part, out) {
  const re = /(\d{1,2})\s*[-~—–至]\s*(\d{1,2})\s*周\s*(?:[（(]\s*(单|双)\s*[)）])?|(\d{1,2})\s*周\s*(?:[（(]\s*(单|双)\s*[)）])?/g;
  let m;
  while ((m = re.exec(part))) {
    if (m[1] && m[2]) out.push({ start: Number(m[1]), end: Number(m[2]), type: m[3] === '单' ? 'odd' : (m[3] === '双' ? 'even' : 'all') });
    else if (m[4]) out.push({ start: Number(m[4]), end: Number(m[4]), type: m[5] === '单' ? 'odd' : (m[5] === '双' ? 'even' : 'all') });
  }
}
function splitCourseChunks(body) {
  const marks = [];
  const re = /\[[0-9]{1,4}\]/g;
  let m;
  while ((m = re.exec(body))) {
    let s = m.index;
    while (s > 0 && !/\s/.test(body[s - 1])) s--;
    if (!marks.length || s > marks[marks.length - 1]) marks.push(s);
  }
  if (!marks.length) return [];
  return marks.map((s, i) => body.slice(s, i + 1 < marks.length ? marks[i + 1] : body.length).trim());
}
function parseCourseChunk(chunk) {
  const head = chunk.match(/^(\S+?)\[([0-9]{1,4})\]/);
  if (!head) return [];
  const name = head[1].trim();
  const tokens = chunk.slice(head[0].length).trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  let schedIdx = -1;
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (/班/.test(tk) && !/[,，]/.test(tk)) break;
    if (/(\d{1,2}\s*[-~—–至]?\s*\d{0,2}\s*周)|(第\s*\d+\s*[-~—–]\s*\d+\s*节)|(^\d{1,2}:\d{2})/.test(tk)) { schedIdx = i; break; }
  }
  if (schedIdx < 0) return [];
  const headTokens = tokens.slice(0, schedIdx);
  const teacher = headTokens.length ? headTokens[headTokens.length - 1] : '';
  const extra = headTokens.length > 1 ? headTokens.slice(0, -1).join(' ') : '';
  const parts = tokens[schedIdx].split(/[,，]/).map(s => s.trim()).filter(Boolean);
  let periods = null, room = '', timeText = '';
  const weeks = [];
  parts.forEach(p => {
    if (/周/.test(p)) collectWeekSpecs(p, weeks);
    else if (/第\s*\d+\s*[-~—–]\s*\d+\s*节/.test(p)) {
      const mm = p.match(/第\s*(\d+)\s*[-~—–]\s*(\d+)\s*节/);
      if (mm) periods = [Number(mm[1]), Number(mm[2])];
    } else if (/^\d{1,2}:\d{2}/.test(p)) timeText = p;
    else room = p;
  });
  const specs = weeks.length ? weeks : [{ start: 1, end: Math.min(30, curSemester().weeks || 20), type: 'all' }];
  return specs.map(w => ({
    include: true,
    name,
    day: 0,
    startPeriod: periods ? periods[0] : 0,
    endPeriod: periods ? periods[1] : 0,
    startWeek: clamp(w.start, 1, 30),
    endWeek: clamp(Math.max(w.start, w.end), 1, 30),
    weekType: w.type,
    teacher,
    building: '',
    room,
    note: extra,
    color: ''
  }));
}
function parseCellCourses(body) {
  const out = [];
  splitCourseChunks(body).forEach(chunk => { parseCourseChunk(chunk).forEach(c => out.push(c)); });
  return out;
}
/* 网格课表里每一行 = 一个节次；解析出的行时间用于校准节次设置 */
let GRID_PERIOD_TIMES = null;
function parseGridTimetable(text) {
  const lines = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const usePipe = lines.some(l => l.indexOf('|') >= 0);
  const out = [];
  const rowTimes = {};
  let rows = 0;
  lines.forEach(line => {
    const raw = line.trim();
    if (!raw) return;
    const cells = (usePipe && raw.indexOf('|') >= 0 ? raw.split('|') : raw.split('\t')).map(x => x.trim());
    if (cells.length < 3) return;
    const m = cells[0].match(/第\s*([一二三四五六七八九十]{1,2})\s*大节/);
    if (!m) return;
    const idx = CN_PERIOD_IDX[m[1]] || 0;
    if (!idx) return;
    rows = Math.max(rows, idx);
    const tm = cells[0].match(/(\d{1,2}:\d{2})\s*[~\-–—至]\s*(\d{1,2}:\d{2})/);
    if (tm && timeToMin(tm[2]) > timeToMin(tm[1])) rowTimes[idx] = { start: tm[1], end: tm[2] };
    for (let c = 1; c < cells.length && c <= 7; c++) {
      const body = cells[c];
      if (!body) continue;
      parseCellCourses(body).forEach(course => {
        course.day = c;
        course.startPeriod = idx;
        course.endPeriod = idx;
        out.push(course);
      });
    }
  });
  GRID_PERIOD_TIMES = null;
  if (rows > 0) {
    const list = [];
    for (let i = 1; i <= rows; i++) { if (!rowTimes[i]) { list.length = 0; break; } list.push(rowTimes[i]); }
    if (list.length) GRID_PERIOD_TIMES = list;
  }
  const seen = {};
  return out.filter(c => {
    const key = [c.name, c.day, c.startPeriod, c.endPeriod, c.startWeek, c.endWeek, c.weekType, c.room].join('|');
    if (seen[key]) return false;
    seen[key] = 1;
    return true;
  }).map((c, i) => { c.color = COURSE_COLORS[i % COURSE_COLORS.length]; return c; });
}

async function inflateRawBytes(bytes) {
  if (!('DecompressionStream' in window)) throw new Error(isEN() ? 'This browser cannot unzip XLSX; please save as CSV.' : '当前浏览器不支持解压 XLSX，请另存为 CSV 后导入');
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}
async function unzip(file) {
  const buf = await file.arrayBuffer();
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Invalid ZIP');
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const entries = {};
  const td = new TextDecoder('utf-8');
  for (let n = 0; n < count; n++) {
    if (off + 46 > u8.length || dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const csize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const cmtLen = dv.getUint16(off + 32, true);
    const localOff = dv.getUint32(off + 42, true);
    const name = td.decode(u8.subarray(off + 46, off + 46 + nameLen));
    entries[name] = { method, csize, localOff };
    off += 46 + nameLen + extraLen + cmtLen;
  }
  async function read(name) {
    const e = entries[name];
    if (!e) return null;
    if (dv.getUint32(e.localOff, true) !== 0x04034b50) return null;
    const nameLen = dv.getUint16(e.localOff + 26, true);
    const extraLen = dv.getUint16(e.localOff + 28, true);
    const start = e.localOff + 30 + nameLen + extraLen;
    const comp = u8.subarray(start, start + e.csize);
    if (e.method === 0) return new Uint8Array(comp);
    if (e.method === 8) return await inflateRawBytes(comp);
    return null;
  }
  return { entries, read };
}
function colIndexFromRef(ref) {
  const letters = (ref.match(/[A-Z]+/) || ['A'])[0];
  let n = 0;
  for (let i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
  return n - 1;
}
function parseSharedStrings(xml) {
  if (!xml) return [];
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  return Array.from(doc.querySelectorAll('si')).map(si => Array.from(si.querySelectorAll('t')).map(t => t.textContent).join(''));
}
function parseSheetXml(xml, shared) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const rows = [];
  Array.from(doc.querySelectorAll('row')).forEach(rowEl => {
    const r = Number(rowEl.getAttribute('r')) - 1;
    const cells = [];
    Array.from(rowEl.querySelectorAll('c')).forEach(c => {
      const ci = colIndexFromRef(c.getAttribute('r') || 'A1');
      const type = c.getAttribute('t');
      let v = '';
      if (type === 'inlineStr') {
        v = Array.from(c.querySelectorAll('t')).map(t => t.textContent).join('');
      } else {
        const vEl = c.querySelector('v');
        v = vEl ? vEl.textContent : '';
        if (type === 's') v = shared[Number(v)] || '';
      }
      cells[ci] = v;
    });
    rows[r] = cells;
  });
  let max = 0;
  rows.forEach(r => { if (r) max = Math.max(max, r.length); });
  return rows.filter(Boolean).map(r => Array.from({ length: max }, (_, i) => (r[i] == null ? '' : String(r[i]).trim())));
}
async function readXlsx(file) {
  const zip = await unzip(file);
  const names = Object.keys(zip.entries);
  const sharedName = names.find(n => n === 'xl/sharedStrings.xml');
  let sheetName = names.filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => Number(a.match(/\d+/)) - Number(b.match(/\d+/)))[0];
  if (!sheetName) sheetName = names.find(n => /^xl\/worksheets\/.*\.xml$/.test(n));
  if (!sheetName) throw new Error('No worksheet');
  const shared = sharedName ? parseSharedStrings(new TextDecoder('utf-8').decode(await zip.read(sharedName))) : [];
  const sheetXml = new TextDecoder('utf-8').decode(await zip.read(sheetName));
  return parseSheetXml(sheetXml, shared);
}

/* ---------- 行 → 课程 ---------- */
const HEADER_ALIASES = {
  name: ['课程名称','课程名','课程','class','class name','name','subject'],
  day: ['星期','周几','day','weekday'],
  startPeriod: ['开始节次','开始节','起始节次','start period','start'],
  endPeriod: ['结束节次','结束节','结束节次','end period','end'],
  startWeek: ['开始周','起始周','start week'],
  endWeek: ['结束周','end week'],
  weekType: ['单双周','周类型','单双','week type','pattern'],
  teacher: ['任课教师','教师','老师','teacher'],
  building: ['教学楼','楼','building'],
  room: ['教室','room','classroom'],
  note: ['备注','note','notes']
};
function normHeader(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ''); }
function mapHeaders(row) {
  const map = {};
  row.forEach((cell, i) => {
    const h = normHeader(cell);
    for (const key in HEADER_ALIASES) {
      if (map[key] != null) continue;
      if (HEADER_ALIASES[key].some(a => normHeader(a) === h)) map[key] = i;
    }
  });
  return map;
}
function parseDayValue(v) {
  const s = String(v).trim();
  const cn = { '一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'日':7,'天':7 };
  const m = s.match(/[一二三四五六日天]/);
  if (m) return cn[m[0]];
  const n = Number(s.replace(/[^0-9]/g, ''));
  if (n >= 1 && n <= 7) return n;
  const en = s.toLowerCase();
  const enMap = { monday:'1', tuesday:'2', wednesday:'3', thursday:'4', friday:'5', saturday:'6', sunday:'7', mon:'1', tue:'2', wed:'3', thu:'4', fri:'5', sat:'6', sun:'7' };
  for (const k in enMap) if (en.indexOf(k) === 0) return Number(enMap[k]);
  return 0;
}
function numFrom(v, fallback) { const n = Number(String(v).replace(/[^0-9]/g, '')); return n || fallback; }
function parsePeriods(v, fallback) {
  const s = String(v);
  const m = s.match(/(\d{1,2})\s*[-~—–至]\s*(\d{1,2})/);
  if (m) return [Number(m[1]), Number(m[2])];
  const single = s.match(/(\d{1,2})/);
  const n = single ? Number(single[1]) : fallback;
  return [n, n];
}
function parseWeekRange(v, fallback) {
  const s = String(v);
  const m = s.match(/(\d{1,2})\s*[-~—–至]\s*(\d{1,2})/);
  if (m) return [Number(m[1]), Number(m[2])];
  const single = s.match(/(\d{1,2})/);
  const n = single ? Number(single[1]) : fallback;
  return [n, n];
}
function parseWeekType(v) {
  const s = String(v);
  if (/单|odd/i.test(s) && !/双|even/i.test(s)) return 'odd';
  if (/双|even/i.test(s)) return 'even';
  return 'all';
}
function rowsToCourses(rows) {
  if (!rows.length) return [];
  const headerIdx = rows.findIndex(r => mapHeaders(r).name != null);
  const map = headerIdx >= 0 ? mapHeaders(rows[headerIdx]) : null;
  const dataRows = headerIdx >= 0 ? rows.slice(headerIdx + 1) : rows;
  const semWeeks = Math.min(30, curSemester().weeks || 20);
  const out = [];
  dataRows.forEach((r, i) => {
    if (!r || !r.join('').trim()) return;
    const get = (key, fallbackIdx) => {
      if (map && map[key] != null) return r[map[key]];
      return fallbackIdx != null ? r[fallbackIdx] : '';
    };
    const name = String(map ? get('name', 0) : (r[0] || '')).trim();
    if (!name) return;
    const day = parseDayValue(get('day', 1));
    if (!day) return;
    const [sp, ep] = parsePeriods(get('startPeriod', 2), 1);
    const ep2 = Number(String(get('endPeriod', 3) || '').replace(/[^0-9]/g, '')) || ep;
    const [sw, ew] = parseWeekRange(get('startWeek', 4), 1);
    const [sw2, ew2] = [sw, Number(String(get('endWeek', 5) || '').replace(/[^0-9]/g, '')) || ew];
    out.push({
      include: true,
      name,
      day,
      startPeriod: clamp(sp, 1, 14),
      endPeriod: clamp(Math.max(sp, ep2), 1, 14),
      startWeek: clamp(sw, 1, 30),
      endWeek: clamp(Math.max(sw2, ew2), 1, 30),
      weekType: parseWeekType(get('weekType', 6)),
      teacher: String(get('teacher', 7) || ''),
      building: String(get('building', 8) || ''),
      room: String(get('room', 9) || ''),
      note: String(get('note', '') || ''),
      color: COURSE_COLORS[out.length % COURSE_COLORS.length]
    });
  });
  return out;
}
async function handleImportFile(file) {
  if (!file) return;
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error(t('import.fileTooBig'));
    let rows;
    if (/\.xlsx$/i.test(file.name)) rows = await readXlsx(file);
    else if (/\.csv$/i.test(file.name) || file.type.indexOf('csv') >= 0) rows = parseCSV(await file.text());
    else throw new Error(t('import.format'));
    const courses = rowsToCourses(rows);
    S.ui.importRows = courses;
    S.ui.importPeriods = null;
    S.ui.importLoaded = true;
    S.ui.importMode = 'file';
    if (S.ui.ocrText) S.ui.ocrText = null;
    render();
    if (!courses.length) toast(t('import.noRows'));
  } catch (e) {
    console.error(e);
    toast(t('import.fail', { msg: e.message }));
  }
}

/* ---------- 图片 OCR ---------- */
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = res;
    s.onerror = () => rej(new Error('无法加载识别引擎，请检查网络'));
    document.head.appendChild(s);
  });
}
function ocrDay(line) {
  const m = line.match(/(?:周|星期)\s*([一二三四五六日天])/);
  if (m) return parseDayValue(m[0]);
  const en = line.match(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)/i);
  if (en) return parseDayValue(en[0]);
  return 0;
}
function ocrJoinCJK(s) {
  for (let i = 0; i < 3; i++) s = s.replace(/([\u4e00-\u9fa5])\s+([\u4e00-\u9fa5])/g, '$1$2');
  return s;
}
function ocrToRows(text) {
  const out = [];
  String(text).split(/\r?\n/).forEach(rawLine => {
    let line = String(rawLine).replace(/\s+/g, ' ').trim();
    const day = ocrDay(line);
    if (!day) return;
    line = line.replace(/(?:周|星期)\s*[一二三四五六日天]/g, ' ').replace(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)/ig, ' ');
    line = ocrJoinCJK(line).replace(/\s+/g, ' ').trim();
    if (!line) return;
    const pm = line.match(/(?:第)?\s*(\d{1,2})\s*[-~—–至]\s*(\d{1,2})\s*节?/);
    const pm2 = line.match(/第\s*(\d{1,2})\s*节/);
    let sp = pm ? Number(pm[1]) : pm2 ? Number(pm[2 - 1]) : 1;
    let ep = pm ? Number(pm[2]) : pm2 ? Number(pm2[1]) : sp;
    if (ep < sp) { const tmp = sp; sp = ep; ep = tmp; }
    const wm = line.match(/(\d{1,2})\s*[-~—–]\s*(\d{1,2})\s*周/);
    let sw = wm ? Number(wm[1]) : 1;
    let ew = wm ? Number(wm[2]) : Math.min(curSemester().weeks || 16, 16);
    if (ew < sw) { const tmp = sw; sw = ew; ew = tmp; }
    const weekType = /单/.test(line) ? 'odd' : /双/.test(line) ? 'even' : 'all';
    let clean = line
      .replace(/(?:周|星期)\s*[一二三四五六日天]/g, ' ')
      .replace(/(?:第)?\s*\d{1,2}\s*[-~—–至]\s*\d{1,2}\s*节?/g, ' ')
      .replace(/第\s*\d{1,2}\s*节/g, ' ')
      .replace(/\d{1,2}\s*[-~—–]\s*\d{1,2}\s*周/g, ' ')
      .replace(/[（(]?\s*(单|双)周\s*[）)]?/g, ' ')
      .replace(/\s+/g, ' ').trim();
    const parts = clean.split(/[|｜，,;；:：]/).map(s => s.trim()).filter(Boolean);
    const loc = clean.match(/([A-Za-z]\d{1,4}\s*[-]?\s*\d{0,4}|\d{2,4}\s*[-]?\s*\d{0,4}|教[一二三四五六]?\s*\d{2,3})/);
    const teaching = clean.match(/([\u4e00-\u9fa5]{2,6}(楼|馆|室|厅|中心))/);
    let building = '', room = '';
    if (teaching) building = teaching[1].replace(/^(周|星期)/, '');
    if (loc) room = loc[1].replace(/\s/g, '');
    let rest = clean;
    if (building) rest = rest.split(building).join(' ');
    if (room) rest = rest.split(room).join(' ');
    rest = rest.replace(/\s+/g, ' ').trim();
    const tokens = rest.split(' ').filter(Boolean);
    let name = (tokens[0] || parts[0] || '').replace(/^[\d.\-]+/, '').slice(0, 24);
    let teacher = tokens.slice(1).join(' ').replace(/[|｜，,;；:：]/g, '').trim().slice(0, 20);
    if (!name) return;
    out.push({
      include: true, name, day,
      startPeriod: clamp(sp, 1, 14), endPeriod: clamp(ep, 1, 14),
      startWeek: clamp(sw, 1, 30), endWeek: clamp(ew, 1, 30),
      weekType, teacher, building, room, note: '',
      color: COURSE_COLORS[out.length % COURSE_COLORS.length]
    });
  });
  return out;
}
async function handleImportImage(file) {
  if (!file) return;
  S.ui.ocrLoading = true;
  S.ui.ocrProgress = 0;
  S.ui.ocrStatus = t('import.ocrLoading');
  S.ui.ocrText = null;
  S.ui.importRows = null;
  render();
  try {
    await loadScript('https://fastly.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
    if (!window.Tesseract) throw new Error('Tesseract unavailable');
    const worker = await Tesseract.createWorker('chi_sim', 1, {
      logger: m => {
        if (m && m.progress != null) {
          S.ui.ocrProgress = Math.round(m.progress * 100);
          const bar = document.getElementById('ocr-bar'), st = document.getElementById('ocr-status');
          if (bar) bar.style.width = S.ui.ocrProgress + '%';
          if (st) st.textContent = (m.status ? m.status + ' · ' : '') + S.ui.ocrProgress + '%';
        }
      }
    });
    const res = await worker.recognize(file);
    await worker.terminate();
    const text = (res && res.data && res.data.text) || '';
    S.ui.ocrText = text;
    S.ui.importRows = ocrToRows(text);
    S.ui.importPeriods = null;
    S.ui.importLoaded = true;
    S.ui.importMode = 'ocr';
    S.ui.ocrLoading = false;
    render();
    if (!S.ui.importRows.length) toast(t('import.noRows'));
  } catch (e) {
    console.error(e);
    S.ui.ocrLoading = false;
    S.ui.ocrStatus = null;
    render();
    toast(t('import.ocrFail', { msg: e.message }));
  }
}
function importConfirm() {
  const rows = (S.ui.importRows || []).filter(r => r.include);
  if (!rows.length) { toast(t('import.needRows')); return; }
  if (Array.isArray(S.ui.importPeriods) && S.ui.importPeriods.length) {
    S.state.settings.periods = S.ui.importPeriods.map((p, i) => ({ no: i + 1, start: p.start, end: p.end }));
  }
  const sem = curSemester();
  let skipped = 0;
  const valid = [];
  rows.forEach(r => {
    if (!r.name || !String(r.name).trim()) return;
    let sp = clamp(Number(r.startPeriod) || 1, 1, S.state.settings.periods.length);
    let ep = clamp(Number(r.endPeriod) || sp, 1, S.state.settings.periods.length);
    if (ep < sp) ep = sp;
    let sw = clamp(Number(r.startWeek) || 1, 1, 30);
    let ew = clamp(Number(r.endWeek) || sw, 1, 30);
    if (ew < sw) ew = sw;
    const c = {
      id: uid(), semesterId: sem.id, name: String(r.name).trim(),
      teacher: r.teacher || '', building: r.building || '', room: r.room || '',
      day: Number(r.day) || 1, startPeriod: sp, endPeriod: ep, startWeek: sw, endWeek: ew,
      weekType: r.weekType || 'all', color: r.color || COURSE_COLORS[0], note: r.note || ''
    };
    if (findCourseConflict(c) || valid.some(v => v.day === c.day && v.startPeriod <= c.endPeriod && c.startPeriod <= v.endPeriod && weekOverlap(v, c))) skipped++;
    else valid.push(c);
  });
  if (!valid.length) { toast(skipped ? t('import.allConflict', { n: skipped }) : t('import.needRows')); return; }
  S.state.courses.push(...valid);
  S.ui.importRows = null;
  S.ui.importPeriods = null;
  S.ui.importLoaded = false;
  S.ui.ocrText = null;
  persist();
  go('/courses');
  toast(t('import.success', { n: valid.length }) + (skipped ? ' · ' + t('import.conflictSkip', { n: skipped }) : ''));
}
function openCopySemesterSheet() {
  const others = S.state.semesters.filter(s => s.id !== S.state.currentSemesterId);
  const body = others.length ? others.map(s => {
    const n = S.state.courses.filter(c => c.semesterId === s.id).length;
    return '<div class="row" data-act="copySemesterDo" data-id="' + s.id + '" style="border-bottom:1px solid var(--border)">' +
      '<div class="row-main"><div class="row-title">' + esc(semLabel(s)) + '</div><div class="row-sub">' + t('courses.countN', { n: n }) + '</div></div>' +
      '<div class="row-end"><span class="pill accent">' + t('import.copyBtn') + '</span></div></div>';
  }).join('') : '<div class="empty" style="padding:22px 0">' + t('import.copyEmpty') + '</div>';
  openSheet(t('import.copyTitle'), body);
}
function copySemester(id) {
  const sem = S.state.semesters.find(s => s.id === id);
  if (!sem) return;
  const list = S.state.courses.filter(c => c.semesterId === id);
  let skipped = 0, added = 0;
  list.forEach(c => {
    const nc = Object.assign({}, c, { id: uid(), semesterId: curSemester().id });
    if (findCourseConflict(nc)) { skipped++; return; }
    S.state.courses.push(nc); added++;
  });
  closeSheet(); persist(); go('/courses');
  toast(t('import.copied', { n: added }) + (skipped ? ' · ' + t('import.conflictSkip', { n: skipped }) : ''));
}
