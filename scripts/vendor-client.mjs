// Скачивает CDN-зависимости клиентского портала в client/vendor,
// чтобы портал открывался на телефоне в локальной сети без интернета.
// Запуск: node scripts/vendor-client.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = join(process.cwd(), 'client', 'vendor');
mkdirSync(outDir, { recursive: true });
const files = [
  ['https://unpkg.com/react@18/umd/react.production.min.js', 'react.production.min.js'],
  ['https://unpkg.com/react-dom@18/umd/react-dom.production.min.js', 'react-dom.production.min.js'],
  ['https://unpkg.com/@babel/standalone/babel.min.js', 'babel.min.js'],
  ['https://cdn.tailwindcss.com', 'tailwind.js'],
  ['https://unpkg.com/lucide@0.468.0/dist/umd/lucide.js', 'lucide.js']
];
for (const [url, name] of files) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(join(outDir, name), buf);
  console.log(`${name}: ${(buf.length / 1024).toFixed(0)} КБ`);
}
console.log('Готово: client/vendor');
