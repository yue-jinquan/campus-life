import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const courses = JSON.parse(readFileSync(join(root, 'data', 'courses.json'), 'utf8'));
const users = JSON.parse(readFileSync(join(root, 'data', 'user-data.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(join(root, 'public', 'manifest.json'), 'utf8'));

const required = ['semesterId','id','name','teacher','building','room','day','startPeriod','endPeriod','startWeek','endWeek','weekType','color','note'];
if (courses.courseCount !== 38 || courses.courses.length !== 38) throw new Error('course count is not 38');
if (new Set(courses.courses.map(c => c.name)).size !== 15) throw new Error('distinct course names is not 15');
for (const [i, c] of courses.courses.entries()) {
  for (const k of required) if (!(k in c)) throw new Error(`course ${i} missing ${k}`);
  if (![1,2,3,4,5,6,7].includes(Number(c.day))) throw new Error(`course ${i} invalid day`);
  if (!['all','odd','even'].includes(c.weekType)) throw new Error(`course ${i} invalid weekType`);
}
if (courses.periods.length !== 6) throw new Error('periods is not 6');
if (!existsSync(join(root, 'dist', 'sw.js'))) throw new Error('dist/sw.js missing; run npm run build');
if (!manifest.icons.every(i => existsSync(join(root, 'assets', i.src.replace('./',''))))) throw new Error('manifest icon missing');
console.log(`OK: ${courses.courseCount} course records, ${new Set(courses.courses.map(c=>c.name)).size} distinct course names, ${courses.periods.length} periods.`);
console.log(`User data: ${users.todos.length} todos, ${users.events.length} events, ${users.clubs.length} clubs, ${users.semesters.length} semester.`);

const sw = readFileSync(join(root, 'legacy', 'sw.js'), 'utf8');
const boot = readFileSync(join(root, 'src', '10_boot.js'), 'utf8');
if (sw.includes('./campus-life.html')) throw new Error('Service Worker references missing campus-life.html');
if (/doubao\.link|PWA_PUBLIC_URL/.test(boot)) throw new Error('Doubao public URL remains in application source');
for (const asset of ['index.html','manifest.json','sw.js','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png']) {
  if (!existsSync(join(root, 'dist', asset))) throw new Error('dist asset missing: ' + asset);
}
console.log('OK: independent-host checks passed (no Doubao URL, valid SW fallback, complete dist assets).');
