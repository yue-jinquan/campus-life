import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const src = join(root, 'src');
const dist = join(root, 'dist');

// 权威源码按构建顺序拆分；最后一段包含 </script></body></html>。
const parts = [
  '01_head.html', '02_i18n.js', '03_state.js', '04_shell.js', '05_home.js',
  '06_courses.js', '07_schedule_todos.js', '08_me.js', '09_import.js',
  '09a_food_db.js', '09b_food.js', '10_boot.js'
];

const html = parts.map(name => readFileSync(join(src, name), 'utf8')).join('');
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'index.html'), html, 'utf8');

copyFileSync(join(root, 'public', 'manifest.json'), join(dist, 'manifest.json'));
copyFileSync(join(root, 'legacy', 'sw.js'), join(dist, 'sw.js'));
for (const icon of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) {
  const from = join(root, 'assets', icon);
  if (!existsSync(from)) throw new Error('Missing asset: ' + from);
  copyFileSync(from, join(dist, icon));
}
console.log(`Built ${join(dist, 'index.html')} (${Buffer.byteLength(html)} bytes)`);
console.log('Copied manifest.json, sw.js and 4 icon assets');
