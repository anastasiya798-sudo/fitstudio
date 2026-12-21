// Утилита для тестов в headless Chrome через DevTools Protocol.
// Использование: node scripts/cdp-eval.mjs <url> <js-expression> [out-file]
// Пример: node scripts/cdp-eval.mjs "file:///F:/opencode/studio/index.html" "JSON.stringify(window.FitStudio.createSeed())" seed.json
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = process.argv[2];
let expression = process.argv[3] || '1+1';
if (expression.startsWith('@')) expression = readFileSync(expression.slice(1), 'utf8');
const outFile = process.argv[4] || '';
const port = Number(process.env.CDP_PORT || 9333);

if (!url) {
  console.error('usage: node scripts/cdp-eval.mjs <url> <expression> [out-file]');
  process.exit(2);
}

const profile = mkdtempSync(join(tmpdir(), 'fitstudio-cdp-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--no-proxy-server', '--proxy-bypass-list=*', '--window-size=1680,900',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, timeout = 20000, step = 200) {
  const start = Date.now();
  let lastErr;
  while (Date.now() - start < timeout) {
    try { const v = await fn(); if (v) return v; } catch (e) { lastErr = e; }
    await sleep(step);
  }
  throw new Error('waitFor timeout' + (lastErr ? ': ' + lastErr.message : ''));
}

function openSocket(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.onopen = () => resolve(ws);
    ws.onerror = e => reject(new Error('ws error'));
  });
}

let id = 0;
function rpc(ws, method, params = {}) {
  const msgId = ++id;
  return new Promise((resolve, reject) => {
    const onMessage = ev => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.id !== msgId) return;
      ws.removeEventListener('message', onMessage);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    };
    ws.addEventListener('message', onMessage);
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
}

try {
  const target = await waitFor(async () => {
    const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    if (!res.ok) return null;
    return res.json();
  });
  const ws = await openSocket(target.webSocketDebuggerUrl);
  await rpc(ws, 'Runtime.enable');
  await rpc(ws, 'Page.enable');
  await rpc(ws, 'Page.navigate', { url });
  // Ждём загрузку приложения и готовность CDN-зависимостей.
  await waitFor(async () => {
    const r = await rpc(ws, 'Runtime.evaluate', { expression: 'location.href + "|" + document.readyState', returnByValue: true });
    const v = String(r.result?.value || '');
    return v.includes(url) && v.endsWith('complete');
  });
  const result = await waitFor(async () => {
    const r = await rpc(ws, 'Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description || ''));
    return { value: r.result?.value };
  });
  const value = result.value;
  if (outFile) writeFileSync(outFile, typeof value === 'string' ? value : JSON.stringify(value, null, 2));
  else console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
  ws.close();
} finally {
  chrome.kill();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
