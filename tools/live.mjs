// Push theme/ into a running Spotify without restarting it: node tools/live.mjs
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const read = (f) => readFileSync(new URL(`../theme/${f}`, import.meta.url), 'utf8');
const js = `(() => {
  document.querySelector('link[href$="user.css"]')?.remove();
  let s = document.getElementById('gl-dev') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'gl-dev' }));
  s.textContent = ${JSON.stringify(read('user.css'))};
  ${read('theme.js')}
  return 'ok';
})()`;
const { status } = spawnSync(process.execPath, [fileURLToPath(new URL('./cdp.mjs', import.meta.url)), 'eval', js], { stdio: 'inherit' });
process.exitCode = status ?? 1;
