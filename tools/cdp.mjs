// Drive a running Spotify over DevTools (start it with --remote-debugging-port=9229).
//   node tools/cdp.mjs eval '<js>' | evalfile <file> | shot <out.png> | click <x> <y> | rclick <x> <y> | hover <x> <y> | key <Key> | size <w> <h>
import { readFileSync, writeFileSync } from 'node:fs';

const [cmd, ...args] = process.argv.slice(2);
const port = process.env.CDP_PORT ?? 9229;
const deadline = Date.now() + Number(process.env.CDP_WAIT ?? 6000);

let page;
while (!page) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    page = list.find((p) => p.type === 'page' && p.url.includes('xpui'));
  } catch {}
  if (page) break;
  if (Date.now() > deadline) { console.error(`no Spotify page on port ${port}`); process.exit(1); }
  await new Promise((r) => setTimeout(r, 250));
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
let seq = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  pending.get(m.id)?.(m);
  pending.delete(m.id);
};
const send = (method, params = {}) => new Promise((ok) => {
  pending.set(++seq, ok);
  ws.send(JSON.stringify({ id: seq, method, params }));
});
setTimeout(() => { console.error('timed out'); process.exit(1); }, Number(process.env.CDP_TIMEOUT ?? 10_000)).unref();

const evaluate = async (expression) => {
  const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (!result) { console.error('the page went away'); process.exitCode = 1; return; }
  if (result.exceptionDetails) {
    console.error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    process.exitCode = 1;
  } else {
    const v = result.result.value;
    console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 1));
  }
};
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x: +x, y: +y, ...extra });

if (cmd === 'eval') await evaluate(args[0]);
else if (cmd === 'evalfile') await evaluate(readFileSync(args[0], 'utf8'));
else if (cmd === 'shot') {
  const { result } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(args[0], Buffer.from(result.data, 'base64'));
} else if (cmd === 'hover') await mouse('mouseMoved', ...args);
else if (cmd === 'click') {
  await mouse('mouseMoved', ...args);
  await mouse('mousePressed', ...args, { button: 'left', clickCount: 1 });
  await mouse('mouseReleased', ...args, { button: 'left', clickCount: 1 });
} else if (cmd === 'rclick') {
  await mouse('mousePressed', ...args, { button: 'right', clickCount: 1 });
  await mouse('mouseReleased', ...args, { button: 'right', clickCount: 1 });
} else if (cmd === 'key') {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: args[0], code: args[0] });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: args[0], code: args[0] });
} else if (cmd === 'size') {
  const { result } = await send('Browser.getWindowForTarget');
  const r = await send('Browser.setWindowBounds', { windowId: result.windowId, bounds: { width: +args[0], height: +args[1] } });
  if (r.error) { console.error(r.error.message); process.exitCode = 1; }
} else { console.error('unknown command'); process.exitCode = 1; }
ws.close();
