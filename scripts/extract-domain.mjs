// Извлекает доменное ядро (константы, сид, финансовую модель, reducer)
// из admin/index.html (или index.html) в shared/domain.js, чтобы сервер
// и фронтенд использовали одну и ту же бизнес-логику.
//
// Запуск: node scripts/extract-domain.mjs [source] [out]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const src = resolve(process.argv[2] || 'admin/index.html');
const out = resolve(process.argv[3] || 'shared/domain.js');
const text = readFileSync(src, 'utf8');

const START = "    const TOKENS_KEY = 'fitstudio_admin_tokens';";
const END = '    // ===== UI: БАЗОВЫЕ КОМПОНЕНТЫ =====';

const start = text.indexOf(START);
const end = text.indexOf(END);
if (start < 0 || end < 0 || end <= start) {
  throw new Error('Не найдены маркеры доменного ядра в ' + src);
}

let core = text.slice(start, end);
// Убираем отступ в 4 пробела, который есть внутри <script id="app-source">.
core = core.split('\n').map(line => line.startsWith('    ') ? line.slice(4) : line).join('\n');

// Собираем имена всех верхнеуровневых объявлений для экспорта.
const names = [];
const re = /^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm;
let m;
while ((m = re.exec(core))) names.push(m[1]);
const exported = Array.from(new Set(names)).filter(n => n !== 'module' && n !== 'exports');

const header = `// AUTO-GENERATED: node scripts/extract-domain.mjs
// Доменное ядро FitStudio, общее для браузера и сервера.
// Не редактируйте вручную: правки вносятся в admin/index.html, затем скрипт перезапускается.
// В браузере файл не используется (у admin/index.html своя встроенная копия).
`;

const footer = `
// Экспорт для Node.js (на сервере).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ${exported.join(', ')} };
}
`;

writeFileSync(out, header + '\n' + core + footer);
console.log(`OK: ${out} (${core.split('\n').length} строк, ${exported.length} экспортов)`);
