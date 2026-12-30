// Glasstify: Liquid Glass runtime for the Spotify Mac app. Loaded by Spicetify.
// Spotify's own nodes are only given classes and CSS variables, never moved or cloned.
(async function glasstify() {
  window.Glasstify?.destroy();

  const cleanups = [];
  let dead = false;
  const onCleanup = (fn) => cleanups.push(fn);
  const api = { destroy() { dead = true; for (const fn of cleanups.splice(0).reverse()) fn(); } };
  window.Glasstify = api;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  while (!(window.Spicetify?.Platform?.History && Spicetify.Player?.addEventListener && document.querySelector('.Root__top-container'))) {
    await sleep(100);
    if (dead) return;
  }

  // Always go through Spicetify.Player: Spicetify replaces that object while it starts up.
  const root = document.documentElement;
  const $ = (sel, from = document) => from.querySelector(sel);
  const el = (tag, props = {}, ...children) => {
    const { attrs, ...rest } = props;
    const node = Object.assign(document.createElement(tag), rest);
    for (const [k, v] of Object.entries(attrs ?? {})) node.setAttribute(k, v);
    node.append(...children);
    return node;
  };
  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    onCleanup(() => target.removeEventListener(type, fn, opts));
  };
  const setVar = (name, value) => (value == null ? root.style.removeProperty(name) : root.style.setProperty(name, value));

  // ---------------------------------------------------------------- settings

  const STORE = 'glasstify:settings';
  const settings = { light: false, clear: false, tint: true, artAccent: false };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(STORE)) ?? {}); } catch {}

  const applySettings = () => {
    root.classList.toggle('gl-light', settings.light);
    root.classList.toggle('gl-clear', settings.clear);
    root.classList.toggle('gl-tinted', settings.tint);
    root.classList.toggle('gl-art-accent', settings.artAccent);
  };
  root.classList.add('glasstify');
  applySettings();
  onCleanup(() => root.classList.remove('glasstify', 'gl-light', 'gl-clear', 'gl-tinted', 'gl-art-accent', 'gl-stage-open'));

  // ---------------------------------------------------------------- artwork colour

  const artUrl = (uri) => uri?.replace('spotify:image:', 'https://i.scdn.co/image/');

  const loadImage = async (src) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    await img.decode();
    return img;
  };

  const rgbToHsl = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    if (!d) return [0, 0, l];
    const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
  };

  // The cover's dominant hue: pixels vote into 24 hue bins, weighted by how colourful they are.
  const paletteCache = new Map();
  const palette = async (src) => {
    if (paletteCache.has(src)) return paletteCache.get(src);
    const canvas = el('canvas', { width: 32, height: 32 });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(await loadImage(src), 0, 0, 32, 32);
    const { data } = ctx.getImageData(0, 0, 32, 32);
    const bins = Array.from({ length: 24 }, () => ({ w: 0, h: 0, s: 0 }));
    let total = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      const w = s * (1 - Math.abs(2 * l - 1));
      const bin = bins[Math.min(23, Math.floor(h / 15))];
      bin.w += w; bin.h += h * w; bin.s += s * w; total += w;
    }
    const top = bins.reduce((a, b) => (b.w > a.w ? b : a));
    // A nearly grey cover gets a grey tint instead of an amplified accident.
    const colour = total / 1024 < 0.012 ? { h: 0, s: 0 } : { h: top.h / top.w, s: top.s / top.w };
    paletteCache.set(src, colour);
    if (paletteCache.size > 80) paletteCache.delete(paletteCache.keys().next().value);
    return colour;
  };

  // ---------------------------------------------------------------- glass lenses

  const SVG = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(SVG, 'svg');
  defs.id = 'gl-lenses';
  defs.setAttribute('aria-hidden', 'true');
  document.body.append(defs);
  onCleanup(() => defs.remove());

  // Displacement map of a rounded slab. Near the rim, pixels sample from further inside the shape,
  // as thick glass bends light. Red carries x, green y, 128 is "no shift". Blue stays 128 so the
  // neutral colour is grey, which Chromium's sRGB to P3 conversion leaves alone on Mac displays.
  const lensMap = (w, h, radius, bezel) => {
    const canvas = el('canvas', { width: w, height: h });
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(w, h);
    const px = image.data;
    const r = Math.min(radius, w / 2, h / 2);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const cx = x + 0.5 - w / 2, cy = y + 0.5 - h / 2;
        const qx = Math.abs(cx) - w / 2 + r, qy = Math.abs(cy) - h / 2 + r;
        let nx = 0, ny = 0, inset;
        if (qx > 0 && qy > 0) {
          const len = Math.hypot(qx, qy) || 1;
          inset = r - len; nx = qx / len; ny = qy / len;
        } else if (qx > qy) { inset = r - qx; nx = 1; } else { inset = r - qy; ny = 1; }
        const t = Math.min(1, Math.max(0, 1 - inset / bezel));
        const bend = 1 - Math.sqrt(1 - t * t);
        const i = (y * w + x) * 4;
        px[i] = 128 - Math.sign(cx) * nx * bend * 127;
        px[i + 1] = 128 - Math.sign(cy) * ny * bend * 127;
        px[i + 2] = 128;
        px[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL();
  };

  const LENSES = [
    { sel: '.main-nowPlayingBar-container', id: 'player', bezel: 22, shift: 46 },
    { sel: '.main-globalNav-historyButtons', id: 'history', bezel: 13, shift: 22 },
    { sel: '.main-globalNav-searchContainer > button', id: 'home', bezel: 13, shift: 22 },
    { sel: '.main-globalNav-searchInputWrapper', id: 'search', bezel: 13, shift: 22 },
    { sel: '.main-topBar-topbarContentRight', id: 'actions', bezel: 13, shift: 22 },
  ].map((spec) => ({ ...spec, node: null, size: '' }));

  const drawLens = async (lens) => {
    const { node, id, bezel, shift } = lens;
    const w = Math.round(node.offsetWidth), h = Math.round(node.offsetHeight);
    const size = `${w}x${h}`;
    if (!w || !h || size === lens.size) return;
    lens.size = size;
    const map = lensMap(w, h, parseFloat(getComputedStyle(node).borderTopLeftRadius) || h / 2, bezel);
    await loadImage(map); // decoded first, so the glass never flashes empty
    if (dead || lens.size !== size) return;
    const holder = document.createElementNS(SVG, 'g');
    // One filter id per size: Chromium does not repaint a backdrop when a filter changes in place.
    const filter = `gl-lens-${id}-${size}`;
    holder.innerHTML = `<filter id="${filter}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feImage href="${map}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${shift * 2}" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`;
    defs.append(holder);
    node.style.setProperty('--gl-lens', `url(#${filter})`);
    lens.holder?.remove();
    lens.holder = holder;
  };
  const lensSizes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const lens = LENSES.find((l) => l.node === target);
      if (!lens) continue;
      clearTimeout(lens.timer);
      lens.timer = setTimeout(() => !dead && drawLens(lens).catch(console.warn), lens.size ? 120 : 0);
    }
  });
  onCleanup(() => {
    lensSizes.disconnect();
    for (const l of LENSES) { clearTimeout(l.timer); l.node?.classList.remove('gl-glass'); l.node?.style.removeProperty('--gl-lens'); }
  });

  // ---------------------------------------------------------------- layout and page tint

  const PANES = [['--gl-side', '.Root__nav-bar'], ['--gl-right', '.Root__right-sidebar']].map(([name, sel]) => ({ name, sel, node: null }));
  const paneSizes = new ResizeObserver(() => {
    for (const p of PANES) setVar(p.name, `${p.node?.isConnected ? Math.round(p.node.offsetWidth) : 0}px`);
  });
  onCleanup(() => { paneSizes.disconnect(); for (const p of PANES) setVar(p.name); });

  let pageArt = null;
  const syncPageTint = async () => {
    const img = $('main [data-testid="entity-header"] .main-entityHeader-image img, main [data-testid="entity-header"] img.main-entityHeader-image');
    const src = img?.currentSrc || img?.src || '';
    if (src === pageArt) return;
    pageArt = src;
    root.classList.toggle('gl-has-page', !!src);
    if (!src) return;
    try {
      const { h, s } = await palette(src);
      if (dead || pageArt !== src) return;
      setVar('--gl-page-h', h.toFixed(1));
      setVar('--gl-page-s', `${Math.round(Math.min(s, 0.62) * 100)}%`);
    } catch { if (!dead && pageArt === src) root.classList.remove('gl-has-page'); }
  };
  onCleanup(() => { root.classList.remove('gl-has-page'); setVar('--gl-page-h'); setVar('--gl-page-s'); });

  const bind = () => {
    for (const p of PANES) {
      const node = $(p.sel);
      if (node === p.node) continue;
      if (p.node) paneSizes.unobserve(p.node);
      p.node = node;
      if (node) paneSizes.observe(node); else setVar(p.name, '0px');
    }
    for (const lens of LENSES) {
      const node = $(lens.sel);
      if (node === lens.node) { node?.classList.add('gl-glass'); continue; }
      if (lens.node) lensSizes.unobserve(lens.node);
      lens.node = node; lens.size = '';
      if (node) { node.classList.add('gl-glass'); lensSizes.observe(node); }
    }
    syncPageTint();
    // The track restored at launch arrives without a songchange event.
    if (Spicetify.Player.data?.item?.uri !== trackUri) syncTrack();
  };
  let bindTimer = 0;
  const queueBind = () => { bindTimer ||= setTimeout(() => { bindTimer = 0; if (!dead) bind(); }, 120); };
  const watcher = new MutationObserver(queueBind);
  watcher.observe($('.Root__top-container'), { childList: true, subtree: true });
  onCleanup(() => { watcher.disconnect(); clearTimeout(bindTimer); });

  // ---------------------------------------------------------------- the stage: full-window player with lyrics

  const icon = (d, size = 24) => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d); path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
  };
  const ICONS = {
    play: 'M7 4.6c0-1 1.1-1.6 2-1.1l11 6.9c.9.5.9 1.8 0 2.3L9 19.6c-.9.5-2-.1-2-1.1z',
    pause: 'M7 3.5h2.6c.6 0 1 .4 1 1v15c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1v-15c0-.6.4-1 1-1zm7.4 0H17c.6 0 1 .4 1 1v15c0 .6-.4 1-1 1h-2.6c-.6 0-1-.4-1-1v-15c0-.6.4-1 1-1z',
    next: 'M2 6.3c0-.8.9-1.3 1.6-.9l8 5.2V6.3c0-.8.9-1.3 1.6-.9l8.6 5.7c.6.4.6 1.3 0 1.7l-8.6 5.7c-.7.5-1.6 0-1.6-.8v-4.3l-8 5.1c-.7.5-1.6 0-1.6-.8z',
    prev: 'M22 6.3c0-.8-.9-1.3-1.6-.9l-8 5.2V6.3c0-.8-.9-1.3-1.6-.9l-8.6 5.7c-.6.4-.6 1.3 0 1.7l8.6 5.7c.7.5 1.6 0 1.6-.8v-4.3l8 5.1c.7.5 1.6 0 1.6-.8z',
    close: 'M4.3 8.3a1 1 0 0 1 1.4 0l6.3 6.3 6.3-6.3a1 1 0 1 1 1.4 1.4l-7 7a1 1 0 0 1-1.4 0l-7-7a1 1 0 0 1 0-1.4z',
  };
  const button = (label, glyph, onclick, size) => el('button', { type: 'button', className: 'gl-btn', onclick, attrs: { 'aria-label': label } }, icon(ICONS[glyph], size));

  const wash = el('div', { className: 'gl-wash' }, el('i'), el('i'), el('i'));
  const cover = el('img', { className: 'gl-cover', alt: '', draggable: false });
  const title = el('div', { className: 'gl-title' });
  const artist = el('div', { className: 'gl-artist' });
  const elapsed = el('span'), remaining = el('span');
  const seek = el('input', { type: 'range', min: 0, max: 1000, value: 0, className: 'gl-range', attrs: { 'aria-label': 'Seek' } });
  const playBtn = button('Play or pause', 'play', () => Spicetify.Player.togglePlay(), 40);
  const lyricsBox = el('div', { className: 'gl-lyrics' });
  const closeBtn = button('Close', 'close', () => toggleStage(false), 20);
  closeBtn.classList.add('gl-close');
  const stage = el('div', { id: 'gl-stage', inert: true, tabIndex: -1, attrs: { role: 'dialog', 'aria-label': 'Now playing' } },
    wash, closeBtn,
    el('div', { className: 'gl-now' },
      cover,
      el('div', { className: 'gl-meta' }, title, artist),
      el('div', { className: 'gl-seek' }, seek, el('div', { className: 'gl-times' }, elapsed, remaining)),
      el('div', { className: 'gl-transport' }, button('Previous', 'prev', () => Spicetify.Player.back(), 34), playBtn, button('Next', 'next', () => Spicetify.Player.next(), 34))),
    lyricsBox);
  document.body.append(stage);
  onCleanup(() => stage.remove());

  let open = false, seeking = false, lines = [], active = -1, lyricsFor = null, returnFocus = null;
  const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };

  const note = (text) => { lines = []; active = -1; lyricsBox.replaceChildren(el('p', { className: 'gl-note', textContent: text })); };

  const loadLyrics = async () => {
    const uri = Spicetify.Player.data?.item?.uri;
    if (!open || !uri || lyricsFor === uri) return;
    lyricsFor = uri;
    const [, type, id] = uri.split(':');
    if (type !== 'track') return note('No lyrics for this one.');
    note('');
    let lyrics;
    try {
      lyrics = (await Spicetify.CosmosAsync.get(`https://spclient.wg.spotify.com/color-lyrics/v2/track/${id}?format=json&vocalRemoval=false&market=from_token`))?.lyrics;
    } catch {
      if (dead || lyricsFor !== uri) return;
      lyricsFor = null; // so opening the stage again retries
      return note('No lyrics for this song.');
    }
    if (lyricsFor !== uri || dead) return;
    const synced = lyrics?.syncType && lyrics.syncType !== 'UNSYNCED';
    const parsed = (lyrics?.lines ?? []).map((l) => ({ at: +l.startTimeMs, text: l.words?.trim() || '♪' }));
    if (!parsed.length) return note('No lyrics for this song.');
    lines = parsed.map((line) => {
      const node = el(synced ? 'button' : 'p', { className: 'gl-line', textContent: line.text, dir: 'auto' });
      if (synced) { node.type = 'button'; node.onclick = () => Spicetify.Player.seek(line.at); }
      return { ...line, node };
    });
    active = -1;
    lyricsBox.classList.toggle('gl-synced', !!synced);
    lyricsBox.replaceChildren(...lines.map((l) => l.node), el('p', { className: 'gl-credit', textContent: lyrics.providerDisplayName ? `Lyrics by ${lyrics.providerDisplayName}` : '' }));
    lyricsBox.scrollTop = 0;
    if (!synced) lines = [];
    tick();
  };

  let userScrolled = 0;
  for (const type of ['wheel', 'touchmove']) lyricsBox.addEventListener(type, () => { userScrolled = Date.now(); }, { passive: true });

  const tick = () => {
    if (!open || document.hidden) return;
    const at = Spicetify.Player.getProgress() ?? 0, total = Spicetify.Player.getDuration() || 0;
    if (!seeking && total) {
      const value = Math.round((at / total) * 1000);
      if (+seek.value !== value) { seek.value = value; seek.style.setProperty('--gl-fill', `${value / 10}%`); }
      setText(elapsed, clock(at));
      setText(remaining, `-${clock(total - at)}`);
    }
    if (!lines.length) return;
    let now = lines.findLastIndex((l) => l.at <= at + 180);
    if (now === active) return;
    active = now;
    lines.forEach((l, i) => {
      l.node.classList.toggle('gl-on', i === now);
      l.node.style.setProperty('--gl-far', Math.min(5, Math.abs(i - Math.max(now, 0))));
    });
    if (Date.now() - userScrolled > 3000) {
      const node = lines[Math.max(now, 0)].node;
      lyricsBox.scrollTo({ top: node.offsetTop - lyricsBox.clientHeight * 0.34, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  };

  const syncPlaying = () => {
    const playing = Spicetify.Player.isPlaying();
    stage.classList.toggle('gl-playing', playing);
    playBtn.replaceChildren(icon(ICONS[playing ? 'pause' : 'play'], 40));
  };

  let trackArt = null, trackUri = null;
  const syncTrack = async () => {
    const item = Spicetify.Player.data?.item;
    trackUri = item?.uri;
    const meta = item?.metadata ?? {};
    setText(title, item?.name ?? meta.title ?? 'Nothing playing');
    setText(artist, item?.artists?.map((a) => a.name).join(', ') || meta.artist_name || '');
    loadLyrics();
    syncPlaying();
    const src = artUrl(meta.image_xlarge_url || meta.image_large_url || meta.image_url);
    if (src === trackArt) return;
    trackArt = src;
    root.classList.toggle('gl-has-track', !!src);
    if (!src) { cover.removeAttribute('src'); setVar('--gl-art'); return; }
    cover.src = src;
    setVar('--gl-art', `url("${CSS.escape(src).replace(/\\([:/.])/g, '$1')}")`);
    try {
      const { h, s } = await palette(src);
      if (dead || trackArt !== src) return;
      setVar('--gl-h', h.toFixed(1));
      setVar('--gl-s', `${Math.round(Math.min(s, 0.85) * 100)}%`);
    } catch {}
  };
  onCleanup(() => { root.classList.remove('gl-has-track'); for (const v of ['--gl-art', '--gl-h', '--gl-s']) setVar(v); });

  let ticker = 0;
  const toggleStage = (to = !open) => {
    if (to === open || (to && !Spicetify.Player.data?.item)) return;
    open = to;
    stage.inert = !to;
    $('#main').inert = to; // the covered app must not take focus or clicks
    root.classList.toggle('gl-stage-open', to);
    clearInterval(ticker);
    if (to) {
      returnFocus = document.activeElement;
      ticker = setInterval(tick, 150);
      active = -1;
      syncTrack(); tick();
      stage.focus({ preventScroll: true }); // not a button, so Space still plays and pauses
    } else returnFocus?.focus?.({ preventScroll: true });
  };
  api.toggleStage = toggleStage;
  onCleanup(() => { clearInterval(ticker); $('#main').inert = false; });

  seek.addEventListener('input', () => {
    seeking = true;
    seek.style.setProperty('--gl-fill', `${seek.value / 10}%`);
    setText(elapsed, clock((seek.value / 1000) * Spicetify.Player.getDuration()));
  });
  seek.addEventListener('change', () => { seeking = false; Spicetify.Player.seek(Math.round((seek.value / 1000) * Spicetify.Player.getDuration())); });

  // The cover in the player and the full screen button open the stage. Option-click keeps Spotify's own action.
  listen(document, 'click', (e) => {
    if (e.altKey || !e.target.closest) return;
    if (e.target.closest('[data-testid="cover-art-button"], [data-testid="fullscreen-mode-button"]')) {
      e.preventDefault(); e.stopPropagation();
      toggleStage(true);
    }
  }, true);
  listen(document, 'keydown', (e) => {
    if (open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); toggleStage(false); }
  }, true);

  for (const [type, fn] of [['songchange', syncTrack], ['onplaypause', syncPlaying]]) {
    Spicetify.Player.addEventListener(type, fn);
    onCleanup(() => Spicetify.Player.removeEventListener(type, fn));
  }
  bind();
  syncTrack();

  // ---------------------------------------------------------------- settings panel, opened from the profile menu

  const LABELS = { light: 'Light appearance', clear: 'Clearer glass', tint: 'Colour pages from artwork', artAccent: 'Accent from artwork' };
  const panel = el('div', { id: 'gl-settings', popover: 'auto', attrs: { role: 'dialog', 'aria-label': 'Glasstify settings' } },
    el('h2', { textContent: 'Glasstify' }),
    ...Object.entries(LABELS).map(([key, label]) => {
      const box = el('input', { type: 'checkbox', checked: settings[key] });
      box.setAttribute('role', 'switch');
      box.onchange = () => {
        settings[key] = box.checked;
        localStorage.setItem(STORE, JSON.stringify(settings));
        applySettings();
      };
      return el('label', {}, label, box);
    }));
  document.body.append(panel);
  onCleanup(() => panel.remove());
  api.openSettings = () => panel.showPopover();
  try {
    // Opened after the click ends, or that same click would dismiss the popover.
    const entry = new Spicetify.Menu.Item('Glasstify settings', false, () => setTimeout(api.openSettings, 50));
    entry.register();
    onCleanup(() => entry.deregister());
  } catch (e) { console.warn('[glasstify] profile menu entry unavailable', e); }
})();
