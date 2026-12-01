// Takes the entry's screenshots: opens each ?shot= scene of the game (served by serve.ts) in
// headless Chrome at 1280x800 over the DevTools protocol, waits for window.__shotReady and saves a
// JPEG under screenshots/, lowering the quality until it is under 256 KiB.
//   node serve.ts --port 8093 &   then   node tools/capture.mjs [chromePath]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const chrome = process.argv[2] ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const base = process.env.SHOT_BASE ?? 'http://localhost:8093/';
const shots = [
  ['1-camp-night.jpg', '?shot=cover&seed=7'],
  ['2-gather-day.jpg', '?shot=day&seed=7'],
  ['3-craft-dusk.jpg', '?shot=craft&seed=7'],
  ['4-wraith-siege.jpg', '?shot=siege&seed=7'],
];
const port = 9333;
const profile = mkdtempSync(join(tmpdir(), 'emberwake-shots-'));
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1280,800', '--force-device-scale-factor=1', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function devtools() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // not up yet
    }
    await sleep(200);
  }
  throw new Error('Chrome did not open its DevTools port');
}

const ws = new WebSocket(await devtools());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
const send = (method, params = {}) => new Promise((resolve) => {
  id += 1;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
mkdirSync('screenshots', { recursive: true });
for (const [name, query] of shots) {
  await send('Page.navigate', { url: base + query });
  for (let i = 0; i < 100; i += 1) {
    await sleep(100);
    const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
    if (r.result?.result?.value === true) break;
  }
  await sleep(300);
  let quality = 90;
  let bytes;
  for (;;) {
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality });
    bytes = Buffer.from(shot.result.data, 'base64');
    if (bytes.length <= 255 * 1024 || quality <= 40) break;
    quality -= 5;
  }
  writeFileSync(join('screenshots', name), bytes);
  console.log(`${name}: ${bytes.length} bytes at quality ${quality}`);
}
ws.close();
proc.kill();
