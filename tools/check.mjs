// End-to-end checks against a running Spotify with a track loaded: node tools/check.mjs
// Playback is muted while it runs; volume and pause state are put back afterwards.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const inPage = async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 6000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { const v = fn(); if (v) return v; } return null; };
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
  const results = [];
  const setLook = () => G.settings.set({ online: saved.online }); // the checks respect a switched-off online search
  const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail });
  const G = window.Glasstify, L = G.lyrics, P = Spicetify.Player, root = document.documentElement;
  const saved = G.settings.get(), volume = P.getVolume(), wasPlaying = P.isPlaying(), was = P.getProgress();

  // Parsers
  const ttml = L.parseTtml(`<tt xmlns="http://www.w3.org/ns/ttml" xmlns:x="http://lrc.red/lyric-ttml-internal" xmlns:ttm="http://www.w3.org/ns/ttml#metadata"><head><metadata><translations><translation><text for="L1">Hola</text></translation></translations></metadata></head><body>
    <p begin="0:01.000" end="0:02.500" x:key="L1" ttm:agent="v1"><span begin="0:01.000" end="0:01.200">hel</span><span begin="0:01.200" end="0:01.400">lo</span> <span begin="0:01.500" end="0:02.000">you</span><span ttm:role="x-bg"><span begin="0:02.000" end="0:02.500">ooh</span></span></p>
    <p begin="1:03.000" end="1:04.000" x:key="L2" ttm:agent="v2"><span begin="1:03.000" end="1:04.000">bye</span></p></body></tt>`);
  check('TTML words, syllables, backing, translation, second voice', ttml?.by === 'word' && ttml.lines[0].text === 'hello you' && ttml.lines[0].words.length === 3 && ttml.lines[0].words[1].joined && ttml.lines[0].backing[0].text === 'ooh' && ttml.lines[0].translation === 'Hola' && ttml.lines[1].side && ttml.lines[1].at === 63000);
  check('broken TTML is refused', L.parseTtml('<tt><p>') === null);
  check('LRC', L.parseLrc('[00:01.50]one\n[01:02.00] two').lines[1].at === 62000);
  const line = (text, at) => ({ at, end: at + 900, text, words: [], backing: [] });
  const texts = ['first words here', 'second line follows', 'third one is this', 'a fourth to sing', 'fifth and moving on', 'sixth closes it all'];
  const theirs = { by: 'line', lines: texts.map((t, i) => line(t, i * 4000 + 5000)) };
  check('another intro is shifted into place', L.matchRecording({ by: 'word', lines: texts.map((t, i) => line(t, i * 4000 + 3000)) }, theirs)?.lines[0].at === 5000);
  check('another song is refused', L.matchRecording({ by: 'word', lines: texts.map((_, i) => line(`nothing alike ${i}`, i * 4000)) }, theirs) === null);
  check('a version with an extra passage is refused', L.matchRecording({ by: 'word', lines: texts.map((t, i) => line(t, i * 4000 + (i > 3 ? 10000 : 5000))) }, theirs) === null);
  const est = L.estimateWords({ at: 1000, text: 'a longer word' }, 3000);
  check('estimated words stay inside the line', est.length === 3 && est[0].at === 1000 && est[2].end <= 3000);

  try {
    P.setVolume(0);
    setLook();
    G.openSettings('Appearance');
    const names = all('#gl-settings nav button').map((b) => b.textContent);
    check('settings pages', names.length === 7, names.join());
    let rows = 0;
    for (const b of all('#gl-settings nav button')) { b.click(); rows += all('.gl-pane .gl-row').length; }
    check('every option has a control', rows >= 45, rows);

    // Presets, sharing and bad input
    const press = (text) => all('#gl-settings button').find((b) => b.textContent.trim() === text)?.click();
    press('Presets'); press('Midnight');
    check('preset applies', root.classList.contains('gl-black') && root.classList.contains('gl-scene-silk'));
    $('.gl-pane textarea').value = JSON.stringify({ blur: 'url(x)', radius: 9999, font: 'constructor', accent: '__proto__', accentCustom: 'red;}', scene: 'liquid', mode: 'light' });
    press('Use pasted look');
    check('pasted values are vetted', root.classList.contains('gl-light') && root.classList.contains('gl-scene-liquid') && root.style.getPropertyValue('--gl-blur') === '9px' && root.style.getPropertyValue('--gl-radius') === '18px' && root.style.getPropertyValue('--gl-accent') === '#fa2d48');
    press('Reset everything');
    check('reset', G.settings.get().blur === 9 && !root.classList.contains('gl-light'));
    $('#gl-settings').hidePopover();

    G.settings.set({ online: false }); press('Midnight');
    check('a preset keeps online lyrics off', G.settings.get().online === false);
    // A lyrics service that hangs must not keep Spotify's own lyrics off the screen
    const current = P.data.item.uri, slowFetch = window.fetch;
    window.fetch = (url, ...rest) => (/binimum/.test(String(url)) ? new Promise((_, no) => setTimeout(() => no(new Error('slow')), 1500)) : slowFetch(url, ...rest));
    try {
      G.settings.set({ online: true });
      let early = null;
      const own = await L.spotifyLyrics(current.split(':')[2]).catch(() => null);
      const slow = L.findLyrics({ uri: `${current}:y`, name: 'Zzqx', artistName: 'Nobody', album: '', length: 1000 }, (l) => { early = l; });
      await wait(1300);
      check("Spotify's lyrics show while a service hangs", !own || early?.lines.length === own.lines.length);
      await slow;
    } finally { window.fetch = slowFetch; setLook(); }

    const asked = [], realFetch = window.fetch;
    window.fetch = async (url, ...rest) => {
      if (!/binimum|lrc\.red|unison|lrclib/.test(String(url))) return realFetch(url, ...rest);
      asked.push(new URL(url).hostname);
      G.settings.set({ online: false }); // switched off while the first request is on its way
      return Object.defineProperty(new Response('{"results":[]}'), 'url', { value: String(url) });
    };
    const lookup = () => L.findLyrics({ uri: 'check:1', name: 'x', artistName: 'y', album: '', length: 1000 });
    G.settings.set({ online: false });
    try { await lookup(); const off = asked.length; G.settings.set({ online: true }); await lookup(); G.settings.set({ online: true }); await lookup(); check('switching online lyrics off stops the search', off === 0 && asked.length === 2, asked); } finally { setLook(); window.fetch = realFetch; }
    setLook();

    // Each switch hides what it says, and nothing is hidden by default
    const use = (look) => { G.openSettings('Presets'); $('.gl-pane textarea').value = JSON.stringify(look); press('Use pasted look'); };
    const hides = {
      modes: '.player-controls__left > :first-child', devices: '.main-nowPlayingBar-extraControls > span[role=presentation]', volume: '.main-nowPlayingBar-right .volume-bar',
      pip: '[data-testid=pip-toggle-button]', expand: '[data-testid=fullscreen-mode-button]', shortcuts: '.view-homeShortcutsGrid-shortcuts',
      news: '.main-actionButtons > button:first-of-type', friends: '.main-actionButtons > button:last-of-type',
      librarySubtitles: '.Root__nav-bar [data-encore-id=listRowSubtitle]', libraryChips: '.Root__nav-bar [data-encore-id=chip]', chips: 'main [role=checkbox]',
    };
    const wrong = [], absent = [];
    for (const [key, selector] of Object.entries(hides)) {
      use({});
      const node = $(selector);
      if (!node?.checkVisibility()) { absent.push(key); continue; }
      use({ [key]: false });
      if (node.checkVisibility()) wrong.push(key);
    }
    use({});
    check('switches hide their targets', !wrong.length, { wrong, notOnScreen: absent });
    $('#gl-settings').hidePopover();

    // Player and lyrics
    P.seek(66000); P.play();
    $('[data-testid=cover-art-button]').click();
    check('cover opens the player', root.classList.contains('gl-stage-open') && $('#main').inert && document.activeElement.id === 'gl-stage');
    await until(() => $('.gl-credit') && $('.gl-on .gl-word'), 9000);
    check('lyrics', all('.gl-line').length > 5, $('.gl-credit')?.textContent);
    const sung = () => all('.gl-word').filter((n) => +n.style.getPropertyValue('--p') > 0).map((n) => n.textContent + n.style.getPropertyValue('--p')).join();
    const before = sung(); await wait(700);
    check('words move with the music', sung() !== before && P.isPlaying());
    const target = all('.gl-line:not(.gl-rest)')[4]; target.click();
    check('clicking a line seeks to it', await until(() => target.classList.contains('gl-on'), 2500));
    const scenes = {};
    for (const s of ['aurora', 'silk', 'liquid', 'bokeh']) {
      G.openSettings('Full window');
      const box = all('.gl-pane select')[0]; box.value = s; box.dispatchEvent(new Event('change'));
      await wait(260);
      await new Promise(requestAnimationFrame);
      scenes[s] = !$('#gl-stage').classList.contains('gl-no-scene');
    }
    check('all backgrounds compile', Object.values(scenes).every(Boolean), scenes);
    $('#gl-settings').hidePopover();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    check('Escape closes it', !root.classList.contains('gl-stage-open') && !$('#main').inert);
    check('one copy of everything', ['#gl-stage', '#gl-lenses', '#gl-settings'].every((s) => all(s).length === 1));
  } catch (e) {
    check('ran to the end', false, e.stack);
  } finally {
    P.seek(was);
    if (!wasPlaying) { P.pause(); await until(() => !P.isPlaying(), 3000); }
    P.setVolume(volume);
    G.settings.set(saved);
  }
  return JSON.stringify(results);
};

const { stdout, stderr } = spawnSync(process.execPath, [fileURLToPath(new URL('./cdp.mjs', import.meta.url)), 'eval', `(${inPage})()`], { encoding: 'utf8', env: { CDP_TIMEOUT: '40000', ...process.env } });
let results;
try { results = JSON.parse(stdout); } catch { console.error(stdout, stderr); process.exit(1); }
for (const { name, ok, detail } of results) console.log(ok ? 'ok  ' : 'FAIL', name, detail === undefined ? '' : `(${typeof detail === 'string' ? detail : JSON.stringify(detail)})`);
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
