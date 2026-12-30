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

  // Every option is declared once here. The settings window, saving, presets and sharing all read this list.
  const FONTS = {
    system: ['System', '-apple-system, BlinkMacSystemFont, sans-serif'],
    rounded: ['Rounded', 'ui-rounded, "SF Pro Rounded", -apple-system, sans-serif'],
    serif: ['Serif', 'ui-serif, "New York", Georgia, serif'],
    avenir: ['Avenir', '"Avenir Next", -apple-system, sans-serif'],
    futura: ['Futura', 'Futura, "Avenir Next", sans-serif'],
    mono: ['Mono', 'ui-monospace, "SF Mono", Menlo, monospace'],
    spotify: ['Spotify', 'SpotifyMixUI, "Spotify Mix", -apple-system, sans-serif'],
  };
  const fontNames = Object.fromEntries(Object.entries(FONTS).map(([k, [name]]) => [k, name]));
  const ACCENTS = { red: '#fa2d48', pink: '#ff4fa3', orange: '#ff8a1f', yellow: '#ffcf26', green: '#30d158', teal: '#2cc6c0', blue: '#2f8bff', purple: '#a45cff', white: '#f5f5f7' };
  const choice = (key, label, initial, options, note) => ({ type: 'choice', key, label, initial, options, note });
  const toggle = (key, label, initial, note) => ({ type: 'toggle', key, label, initial, note });
  const range = (key, label, initial, min, max, step, unit, note) => ({ type: 'range', key, label, initial, min, max, step, unit, note });
  const PAGES = {
    Appearance: [
      choice('mode', 'Mode', 'dark', { dark: 'Dark', light: 'Light', auto: 'Match Mac' }),
      { type: 'accent', key: 'accent', label: 'Accent', initial: 'red' },
      choice('font', 'Font', 'system', fontNames),
      toggle('black', 'True black', false, 'In the dark appearance'),
      range('pageTint', 'Page colour from artwork', 100, 0, 100, 5, '%'),
      range('glow', 'Glow of what is playing', 100, 0, 100, 5, '%'),
    ],
    Glass: [
      range('blur', 'Frost', 9, 0, 30, 1, 'px'),
      range('bend', 'Refraction', 100, 0, 200, 10, '%'),
      range('density', 'Density', 50, 0, 95, 5, '%'),
      range('panelBlur', 'Side panel frost', 36, 0, 60, 2, 'px'),
      range('radius', 'Panel corners', 18, 0, 30, 1, 'px'),
    ],
    Player: [
      choice('playerWidth', 'Width', 'regular', { compact: 'Compact', regular: 'Regular', full: 'Full' }),
      choice('playerShape', 'Shape', 'pill', { pill: 'Pill', soft: 'Soft', square: 'Square' }),
      choice('playerCover', 'Cover', 'rounded', { rounded: 'Rounded', circle: 'Circle', spin: 'Spinning' }),
      toggle('modes', 'Shuffle and repeat', true),
      toggle('devices', 'Devices', true),
      toggle('volume', 'Volume', true),
      toggle('pip', 'Mini player button', true),
      toggle('expand', 'Full window button', true),
    ],
    'Full window': [
      choice('scene', 'Background', 'aurora', { aurora: 'Aurora', silk: 'Silk', liquid: 'Liquid', bokeh: 'Bokeh', drift: 'Artwork', still: 'Still', black: 'Black' }),
      range('speed', 'Movement', 100, 0, 300, 10, '%'),
      range('dim', 'Dim background', 25, 0, 80, 5, '%'),
      choice('coverStyle', 'Cover', 'art', { art: 'Artwork', vinyl: 'Vinyl', cd: 'CD' }),
      range('coverSize', 'Cover size', 100, 60, 125, 5, '%'),
      choice('layout', 'Layout', 'right', { right: 'Lyrics right', left: 'Lyrics left', cover: 'Cover only', lyrics: 'Lyrics only' }),
    ],
    Lyrics: [
      toggle('online', 'Word by word', true, 'Looks songs up on BiniLyrics, Unison and LRCLIB by title and artist'),
      toggle('estimate', 'Estimate missing word timing', true, 'When a song only has line timing'),
      choice('wordStyle', 'Highlight', 'wipe', { wipe: 'Wipe', glow: 'Glow', lift: 'Lift', word: 'Whole word', line: 'Whole line' }),
      { type: 'offset', key: 'offset', label: 'Timing of this song' },
      toggle('translate', 'Translation', true, 'When the song has one'),
      toggle('romanise', 'Romanised lines', true, 'When the song has them'),
      toggle('backing', 'Backing vocals', true),
      toggle('dots', 'Dots in instrumental breaks', true),
      choice('lyricFont', 'Font', 'system', fontNames),
      range('lyricSize', 'Size', 100, 60, 160, 5, '%'),
      range('lyricSpace', 'Line spacing', 100, 40, 220, 10, '%'),
      choice('align', 'Alignment', 'start', { start: 'Side', center: 'Centre' }),
      range('lineBlur', 'Blur other lines', 100, 0, 200, 10, '%'),
      range('lineFade', 'Other lines’ brightness', 34, 10, 80, 2, '%'),
    ],
    Declutter: [
      toggle('chips', 'Filter chips on Home', true),
      toggle('shortcuts', 'Shortcuts on Home', true),
      toggle('news', 'What’s New button', true),
      toggle('friends', 'Listening activity button', true),
      toggle('librarySubtitles', 'Second line in the library', true),
      toggle('libraryChips', 'Filter chips in the library', true),
    ],
  };
  const SPEC = new Map(Object.values(PAGES).flat().filter((o) => o.type !== 'offset').map((o) => [o.key, o]));
  SPEC.set('accentCustom', { type: 'colour', key: 'accentCustom', initial: '#ff6a5e' });

  // Anything stored or pasted passes through here, so a bad value can never reach the page.
  const clean = (raw) => {
    const out = {};
    for (const [key, o] of SPEC) {
      const v = raw?.[key];
      const good = o.type === 'toggle' ? typeof v === 'boolean'
        : o.type === 'range' ? Number.isFinite(v) && v >= o.min && v <= o.max
        : o.type === 'choice' ? typeof v === 'string' && Object.hasOwn(o.options, v)
        : o.type === 'accent' ? typeof v === 'string' && (v === 'art' || v === 'custom' || Object.hasOwn(ACCENTS, v))
        : /^#[0-9a-f]{6}$/i.test(v);
      out[key] = good ? v : o.initial;
    }
    return out;
  };
  const PRESETS = {
    Music: {},
    'Clear water': { blur: 2, bend: 160, density: 15, panelBlur: 14, scene: 'liquid', accent: 'blue', radius: 24 },
    Midnight: { black: true, accent: 'white', glow: 40, pageTint: 40, scene: 'silk', dim: 45, wordStyle: 'glow' },
    'Record shop': { font: 'serif', lyricFont: 'serif', accent: 'orange', coverStyle: 'vinyl', playerCover: 'spin', scene: 'bokeh', wordStyle: 'word' },
    Bubblegum: { mode: 'light', accent: 'pink', font: 'rounded', lyricFont: 'rounded', radius: 28, wordStyle: 'lift', scene: 'aurora' },
    Karaoke: { layout: 'lyrics', align: 'center', lyricSize: 130, lineBlur: 40, scene: 'aurora', dim: 40 },
  };

  const readStore = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const STORE = 'glasstify:settings', OFFSETS = 'glasstify:offsets';
  const stored = readStore(STORE) ?? {};
  // Names from the first version
  if (stored.light === true) stored.mode ??= 'light';
  if (stored.clear === true) { stored.blur ??= 2; stored.density ??= 25; }
  if (stored.tint === false) { stored.pageTint ??= 0; stored.glow ??= 0; }
  if (stored.artAccent === true) stored.accent ??= 'art';
  const settings = clean(stored);
  const saveSettings = () => localStorage.setItem(STORE, JSON.stringify(Object.fromEntries([...SPEC].filter(([k, o]) => settings[k] !== o.initial).map(([k]) => [k, settings[k]]))));
  const onSettings = new Set();

  const systemLight = matchMedia('(prefers-color-scheme: light)');
  const styleClasses = new Set();
  const applySettings = () => {
    for (const c of styleClasses) root.classList.remove(c);
    styleClasses.clear();
    const flag = (name, on) => { if (on) { root.classList.add(name); styleClasses.add(name); } };
    const light = settings.mode === 'light' || (settings.mode === 'auto' && systemLight.matches);
    flag('gl-light', light);
    flag('gl-black', settings.black && !light);
    flag('gl-tinted', settings.pageTint > 0 || settings.glow > 0);
    flag('gl-art-accent', settings.accent === 'art');
    for (const [key, o] of SPEC) {
      if (o.type === 'choice') flag(`gl-${key}-${settings[key]}`, true);
      if (o.type === 'toggle') flag(`gl-no-${key}`, !settings[key]);
    }
    const accent = settings.accent === 'custom' ? settings.accentCustom : ACCENTS[settings.accent];
    setVar('--gl-accent', accent);
    const [cr, cg, cb] = accent ? [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16)) : [0, 0, 0];
    setVar('--gl-on-accent', cr * 0.299 + cg * 0.587 + cb * 0.114 > 175 ? '#1d1d1f' : '#fff');
    setVar('--gl-font', FONTS[settings.font][1]);
    setVar('--gl-lyric-font', FONTS[settings.lyricFont][1]);
    const vars = {
      blur: `${settings.blur}px`, density: `${settings.density}%`, 'panel-blur': `${settings.panelBlur}px`, radius: `${settings.radius}px`,
      'page-tint': settings.pageTint / 100, glow: settings.glow / 100, shade: settings.dim / 100, 'cover-size': settings.coverSize / 100,
      'lyric-size': settings.lyricSize / 100, 'lyric-space': settings.lyricSpace / 100, 'line-blur': settings.lineBlur / 100, 'line-fade': settings.lineFade / 100,
      spin: settings.speed ? `${2400 / settings.speed}s` : '0s', drift: settings.speed ? 100 / settings.speed : 0,
    };
    for (const [k, v] of Object.entries(vars)) setVar(`--gl-${k}`, String(v));
    styleVars = ['--gl-accent', '--gl-on-accent', '--gl-font', '--gl-lyric-font', ...Object.keys(vars).map((k) => `--gl-${k}`)];
    for (const fn of onSettings) fn();
  };
  let styleVars = [];
  root.classList.add('glasstify');
  applySettings();
  listen(systemLight, 'change', applySettings);
  onCleanup(() => {
    root.classList.remove('glasstify', 'gl-stage-open', ...styleClasses);
    for (const v of styleVars) setVar(v);
  });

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

  const hslToRgb = (h, s, l) => [0, 8, 4].map((n) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  });

  // The cover's dominant hue: pixels vote into 24 hue bins, weighted by how colourful they are.
  const paletteCache = new Map();
  const palette = async (src) => {
    if (paletteCache.has(src)) return paletteCache.get(src);
    const canvas = el('canvas', { width: 32, height: 32 });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(await loadImage(src), 0, 0, 32, 32);
    const { data } = ctx.getImageData(0, 0, 32, 32);
    const bins = Array.from({ length: 24 }, () => ({ w: 0, h: 0, s: 0, l: 0 }));
    let total = 0, light = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      const w = s * (1 - Math.abs(2 * l - 1));
      const bin = bins[Math.min(23, Math.floor(h / 15))];
      bin.w += w; bin.h += h * w; bin.s += s * w; bin.l += l * w; total += w; light += l;
    }
    const top = bins.reduce((a, b) => (b.w > a.w ? b : a));
    // A nearly grey cover gets a grey tint instead of an amplified accident.
    const colour = total / 1024 < 0.012 ? { h: 0, s: 0 } : { h: top.h / top.w, s: top.s / top.w };
    // Four colours for the moving backgrounds: the strongest hues, or shades of the one there is.
    const mean = light / 1024;
    const strong = bins.filter((b) => colour.s && b.w > total * 0.05).sort((a, b) => b.w - a.w).slice(0, 4).map((b) => [b.h / b.w, b.s / b.w, b.l / b.w]);
    if (!strong.length) strong.push([0, 0, Math.min(0.6, Math.max(0.25, mean))]);
    for (let i = 0; strong.length < 4; i++) { const [ch, cs, cl] = strong[i % strong.length]; strong.push([ch + 14 * (i + 1), cs, cl * (i % 2 ? 1.25 : 0.55)]); }
    colour.scene = strong.map(([ch, cs, cl]) => hslToRgb(ch, Math.min(1, cs * 1.1), Math.min(0.62, Math.max(0.16, cl))));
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
    const size = `${w}x${h}x${settings.bend}`;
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
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${(shift * 2 * settings.bend) / 100}" xChannelSelector="R" yChannelSelector="G"/>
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
  let lensRadius = `${settings.bend} ${settings.playerShape}`;
  onSettings.add(() => {
    const next = `${settings.bend} ${settings.playerShape}`;
    if (next === lensRadius) return;
    lensRadius = next;
    for (const lens of LENSES) {
      if (!lens.node) continue;
      clearTimeout(lens.timer);
      lens.timer = setTimeout(() => { if (dead) return; lens.size = ''; drawLens(lens).catch(console.warn); }, 80);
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

  // ---------------------------------------------------------------- moving backgrounds

  // Small WebGL scenes in the cover's colours, drawn at low resolution and 30 frames a second:
  // they are soft anyway, and this keeps the GPU idle for the glass.
  const SCENES = {
    aurora: `float a=fbm(vec2(p.x*1.2+t*.10,p.y*.6-t*.05)),b=fbm(vec2(p.x*.8-t*.07,p.y*1.4+a*1.6));
      vec3 c=mix(c0*.55,c1,smoothstep(.25,.75,a+p.y*.25));c=mix(c,c2,smoothstep(.35,.8,b)*.8);c+=c3*pow(max(0.,1.-abs(p.y*1.3+a*1.6-.9)),3.)*.5;`,
    silk: `vec2 q=p*1.1;for(float i=1.;i<5.;i++){q.x+=.55/i*sin(i*1.7*q.y+t*.35+i);q.y+=.5/i*cos(i*1.5*q.x+t*.28);}
      float f=.5+.5*sin(q.x*1.6+q.y*1.6);vec3 c=mix(c0*.5,c1,f);c=mix(c,c2,.5+.5*sin(q.y*2.+1.));c+=c3*pow(f,8.)*.35;`,
    liquid: `float f=0.;vec3 c=c0*.35;vec3 cs[4];cs[0]=c0;cs[1]=c1;cs[2]=c2;cs[3]=c3;float w=.35;
      for(int i=0;i<7;i++){float k=float(i);vec2 o=vec2(sin(t*.23+k*2.1)*1.1,cos(t*.19+k*1.7)*.75);float d=.16/(dot(p-o,p-o)+.05);c+=cs[i-(i/4)*4]*d;w+=d;f+=d;}
      c=c/w;c*=.6+.55*smoothstep(1.1,1.9,f);`,
    bokeh: `vec3 c=mix(c0*.35,c1*.45,p.y*.5+.5);vec3 cs[4];cs[0]=c1;cs[1]=c2;cs[2]=c3;cs[3]=c0;
      for(int i=0;i<16;i++){float k=float(i);vec2 o=vec2(fract(h(vec2(k,1.))+t*.006*(1.+h(vec2(k,2.))))*4.4-2.2,h(vec2(k,3.))*2.4-1.2+.12*sin(t*.3+k));
      float r=.10+.24*h(vec2(k,4.));c+=cs[i-(i/4)*4]*smoothstep(r,r*.72,length(p-o))*(.16+.1*sin(t*.5+k*2.));}`,
  };
  const sceneCanvas = el('canvas', { className: 'gl-scene' });
  const scene = (() => {
    const gl = sceneCanvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const shader = (type, source) => {
      const it = gl.createShader(type);
      gl.shaderSource(it, source); gl.compileShader(it);
      if (!gl.getShaderParameter(it, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(it));
      return it;
    };
    const programs = {};
    const program = (name) => programs[name] ??= (() => {
      const it = gl.createProgram();
      gl.attachShader(it, shader(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
      gl.attachShader(it, shader(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 r;uniform float t;uniform vec3 c0,c1,c2,c3;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}
        void main(){vec2 p=(gl_FragCoord.xy*2.-r)/r.y;${SCENES[name]}
        c+=(h(gl_FragCoord.xy+fract(t))-.5)/96.;gl_FragColor=vec4(c,1.);}`));
      gl.linkProgram(it);
      if (!gl.getProgramParameter(it, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(it));
      return { it, at: Object.fromEntries(['r', 't', 'c0', 'c1', 'c2', 'c3'].map((u) => [u, gl.getUniformLocation(it, u)])) };
    })();
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const grey = [[0.2, 0.2, 0.22], [0.35, 0.35, 0.38], [0.26, 0.26, 0.3], [0.45, 0.45, 0.48]];
    let colours = grey.map((c) => [...c]), target = grey, time = 40, last = 0;
    onCleanup(() => gl.getExtension('WEBGL_lose_context')?.loseContext());
    return {
      colours(next) { target = next ?? grey; },
      // Returns whether the colours are still on their way to a new cover's.
      draw(now, moving) {
        const step = Math.min(0.1, (now - last) / 1000); last = now;
        if (moving) time += (step * settings.speed) / 100;
        let far = 0;
        colours = colours.map((c, i) => c.map((v, j) => { const d = target[i][j] - v; far = Math.max(far, Math.abs(d)); return v + d * Math.min(1, step * 2.2); }));
        const w = Math.min(560, Math.round(innerWidth / 2.5)), h = Math.max(1, Math.round((w * innerHeight) / innerWidth));
        if (sceneCanvas.width !== w || sceneCanvas.height !== h) { sceneCanvas.width = w; sceneCanvas.height = h; }
        const { it, at } = program(settings.scene);
        gl.viewport(0, 0, w, h);
        gl.useProgram(it);
        gl.uniform2f(at.r, w, h); gl.uniform1f(at.t, time);
        colours.forEach((c, i) => gl.uniform3fv(at[`c${i}`], c));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return far > 0.004;
      },
    };
  })();

  // ---------------------------------------------------------------- lyrics

  // Everything becomes the same shape: lines of { at, end, words: [{ at, end, text }], side, backing, translation, roman }.
  const seconds = (t) => (t ? t.replace(/s$/, '').split(':').reduce((sum, part) => sum * 60 + Number(part), 0) * 1000 : NaN);
  const plain = (t) => (t ?? '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');

  const parseTtml = (xml) => {
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) return null;
    const attr = (node, name) => [...node.attributes].find((a) => a.localName === name)?.value;
    const byLine = (tag) => {
      const map = new Map();
      for (const text of doc.getElementsByTagName(tag)[0]?.getElementsByTagName('text') ?? []) map.set(text.getAttribute('for'), text.textContent.trim());
      return map;
    };
    const translations = byLine('translation'), romans = byLine('transliteration');
    // Spans are syllables; a word goes on until there is white space between them.
    const readWords = (node) => {
      const words = [];
      let joined = false;
      for (const child of node.childNodes) {
        if (child.nodeType === 3) { if (/\s/.test(child.data)) joined = false; continue; }
        if (child.nodeType !== 1 || child.localName !== 'span' || attr(child, 'role')) continue;
        const at = seconds(child.getAttribute('begin')), end = seconds(child.getAttribute('end')), text = child.textContent;
        if (!Number.isFinite(at) || !text) continue;
        words.push({ at, end: Number.isFinite(end) ? end : at + 200, text: text.trim(), joined: joined && !/^\s/.test(text) });
        joined = !/\s$/.test(text);
      }
      return words;
    };
    let first;
    const lines = [...doc.getElementsByTagName('p')].map((p) => {
      const words = readWords(p);
      const agent = attr(p, 'agent');
      first ??= agent;
      const roles = (role) => [...p.children].find((c) => attr(c, 'role') === role);
      const bg = roles('x-bg'), key = attr(p, 'key');
      const at = seconds(p.getAttribute('begin'));
      return {
        at, end: seconds(p.getAttribute('end')), words,
        text: words.length ? words.map((w, i) => (i && !w.joined ? ' ' : '') + w.text).join('') : p.textContent.trim(),
        side: !!agent && agent !== first && agent !== 'v1000',
        backing: bg ? readWords(bg) : [],
        translation: roles('x-translation')?.textContent.trim() || translations.get(key),
        roman: roles('x-roman')?.textContent.trim() || romans.get(key),
      };
    }).filter((l) => Number.isFinite(l.at) && l.text);
    const by = lines.some((l) => l.words.length) ? 'word' : 'line';
    return lines.length ? { by, lines } : null;
  };

  const parseLrc = (lrc) => {
    const lines = [];
    for (const row of lrc.split('\n')) {
      const m = row.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
      if (m) lines.push({ at: (Number(m[1]) * 60 + Number(m[2])) * 1000, end: NaN, words: [], text: m[3].trim() });
    }
    return lines.length ? { by: 'line', lines } : null;
  };

  const LYRIC_HOSTS = new Set(['lyrics-api.binimum.org', 'lrc.red', 'unison.boidu.dev', 'lrclib.net']);
  const fetchLyrics = async (url, as = 'json') => {
    const vet = (address) => {
      const { protocol, hostname } = new URL(address);
      if (protocol !== 'https:' || !LYRIC_HOSTS.has(hostname)) throw new Error(`unexpected lyrics host ${hostname}`);
      return hostname;
    };
    vet(url);
    const res = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(7000) });
    const hostname = vet(res.url); // BiniLyrics redirects to lrc.red
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`${hostname} answered ${res.status}`);
    return res[as]();
  };

  // Is this the same recording? Its words must be Spotify's, and a steady shift means another intro.
  const matchRecording = (found, spotify) => {
    if (!spotify?.lines.length) return found;
    const theirs = plain(found.lines.map((l) => l.text + l.backing?.map((w) => w.text).join('')).join(''));
    const said = spotify.lines.map((l) => plain(l.text)).filter((t) => t.length > 5);
    if (said.length > 5 && said.filter((t) => theirs.includes(t)).length < said.length * 0.4) return null;
    if (spotify.by !== 'line') return found;
    const shifts = [];
    for (const l of found.lines) {
      const key = plain(l.text).slice(0, 14);
      const near = key.length > 5 && spotify.lines.filter((o) => plain(o.text).startsWith(key)).sort((a, b) => Math.abs(a.at - l.at) - Math.abs(b.at - l.at))[0];
      if (near) shifts.push(near.at - l.at);
    }
    shifts.sort((a, b) => a - b);
    const mid = shifts[shifts.length >> 1] ?? 0;
    if (shifts.length < 4) return found;
    if (shifts[Math.floor(shifts.length * 0.8)] - shifts[Math.floor(shifts.length * 0.2)] > 1500) return null;
    if (Math.abs(mid) < 700) return found; // people time lines a little differently
    const move = (w) => ({ ...w, at: w.at + mid, end: w.end + mid });
    return { ...found, lines: found.lines.map((l) => ({ ...move(l), words: l.words.map(move), backing: (l.backing ?? []).map(move) })) };
  };

  const SOURCES = {
    async bini({ name, artistName, album, length }) {
      const query = new URLSearchParams({ track: name, artist: artistName, duration: String(Math.round(length / 1000)) });
      const found = (await fetchLyrics(`https://lyrics-api.binimum.org/?${query}`))?.results ?? [];
      const best = found.filter((r) => r.timing_type === 'word' && Math.abs(r.duration * 1000 - length) < 3500)
        .map((r) => ({ r, score: Math.abs(r.duration * 1000 - length) + (plain(r.track_name) === plain(name) ? 0 : 1500) + (plain(r.album_name) === plain(album) ? 0 : 400) }))
        .sort((a, b) => a.score - b.score)[0]?.r;
      const xml = best && settings.online && await fetchLyrics(best.lyricsUrl, 'text');
      return xml && { ...parseTtml(xml), credit: 'BiniLyrics' };
    },
    async unison({ name, artistName, length }) {
      const query = new URLSearchParams({ song: name, artist: artistName, duration: String(Math.round(length / 1000)) });
      const data = (await fetchLyrics(`https://unison.boidu.dev/lyrics?${query}`))?.data;
      return data?.format === 'ttml' ? { ...parseTtml(data.lyrics), credit: 'Unison' } : null;
    },
    async lrclib({ name, artistName, length }) {
      const query = new URLSearchParams({ track_name: name, artist_name: artistName, duration: String(Math.round(length / 1000)) });
      const data = await fetchLyrics(`https://lrclib.net/api/get?${query}`);
      if (data?.syncedLyrics) return { ...parseLrc(data.syncedLyrics), credit: 'LRCLIB' };
      return data?.plainLyrics ? { by: 'none', lines: data.plainLyrics.split('\n').filter((t) => t.trim()).map((text) => ({ at: 0, end: 0, words: [], text: text.trim() })), credit: 'LRCLIB' } : null;
    },
  };

  const spotifyLyrics = async (id) => {
    const lyrics = (await Spicetify.CosmosAsync.get(`https://spclient.wg.spotify.com/color-lyrics/v2/track/${id}?format=json&vocalRemoval=false&market=from_token`))?.lyrics;
    if (!lyrics?.lines?.length) return null;
    const lines = lyrics.lines.map((l) => ({ at: +l.startTimeMs, end: NaN, words: [], text: l.words?.trim() ?? '' }));
    return { by: lyrics.syncType === 'UNSYNCED' ? 'none' : 'line', lines, credit: lyrics.providerDisplayName };
  };

  // Shares a line's time out over its words by their length. Used only when nobody timed the words.
  const estimateWords = (line, next) => {
    const parts = line.text.split(/\s+/).filter(Boolean);
    const weight = (w) => [...w].length + 1.5;
    const total = parts.reduce((sum, w) => sum + weight(w), 0);
    const span = Math.min((next ?? line.at + 6000) - line.at - 80, total * 95);
    let at = line.at;
    return parts.map((text) => { const end = at + (span * weight(text)) / total; const word = { at, end, text }; at = end; return word; });
  };

  const finishLines = (found) => {
    if (found.by === 'none') return found.lines;
    const lines = found.lines.filter((l) => l.text && l.text !== '♪').sort((a, b) => a.at - b.at);
    return lines.map((line, i) => {
      const next = lines[i + 1]?.at;
      const words = line.words.length ? line.words : settings.estimate && !/^\s*$/.test(line.text) ? estimateWords(line, next) : [];
      const last = Math.max(words.at(-1)?.end ?? 0, line.backing?.at(-1)?.end ?? 0);
      const end = Number.isFinite(line.end) ? Math.max(line.end, last) : last || (next ?? line.at + 5000);
      return { backing: [], ...line, words, end };
    });
  };

  const lyricsCache = new Map();
  const findLyrics = async (track, meanwhile) => {
    const { online } = settings, key = `${track.uri} ${online}`;
    if (lyricsCache.has(key)) return lyricsCache.get(key);
    let failed = false;
    // Checked before every request, so switching it off also stops a search that is under way.
    const allowed = () => wanted && settings.online && !dead;
    const attempt = async (fn) => { try { return await fn(); } catch (e) { failed = true; console.warn('[glasstify] lyrics', e); return null; } };
    const id = track.uri.startsWith('spotify:track:') ? track.uri.split(':')[2] : null;
    const wanted = settings.online && track.name && track.artistName;
    const own = id ? attempt(() => spotifyLyrics(id)) : null;
    // When the others are slow, Spotify's lyrics show until something better arrives.
    let searching = true;
    if (wanted) setTimeout(async () => { const early = await own; if (early && searching) meanwhile?.(early); }, 900);
    const [spotify, bini] = await Promise.all([own, wanted ? attempt(() => SOURCES.bini(track)) : null]);
    const timed = (found) => (found?.lines?.length && found.by === 'word' ? matchRecording(found, spotify) : null);
    let best = timed(bini);
    if (!best && allowed()) best = timed(await attempt(() => SOURCES.unison(track)));
    if (!best) best = spotify;
    if (allowed() && (!best || best.by === 'none')) {
      let lrc = await attempt(() => SOURCES.lrclib(track));
      lrc = lrc?.lines?.length ? matchRecording(lrc, spotify) : null;
      if (lrc && (!best || lrc.by === 'line')) best = lrc;
    }
    searching = false;
    // A miss caused by a failed request is not remembered, so opening the player again retries it.
    // Nor is a search that was cut short by switching online lyrics off.
    if (best?.by === 'word' || (!failed && settings.online === online)) {
      lyricsCache.set(key, best);
      if (lyricsCache.size > 40) lyricsCache.delete(lyricsCache.keys().next().value);
    }
    return best ?? null;
  };

  api.lyrics = { parseTtml, parseLrc, matchRecording, estimateWords, findLyrics, spotifyLyrics, sources: SOURCES }; // for tools/check.mjs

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
    tune: 'M4 6h8.2a3 3 0 0 1 5.6 0H20a1 1 0 1 1 0 2h-2.2a3 3 0 0 1-5.6 0H4a1 1 0 0 1 0-2zm0 10h2.2a3 3 0 0 1 5.6 0H20a1 1 0 1 1 0 2h-8.2a3 3 0 0 1-5.6 0H4a1 1 0 1 1 0-2z',
  };
  const button = (label, glyph, onclick, size) => el('button', { type: 'button', className: 'gl-btn', onclick, attrs: { 'aria-label': label } }, icon(ICONS[glyph], size));

  const wash = el('div', { className: 'gl-wash' }, el('i'), el('i'), el('i'));
  const cover = el('img', { className: 'gl-cover', alt: '', draggable: false });
  const sleeve = el('div', { className: 'gl-sleeve' }, el('div', { className: 'gl-disc' }), cover);
  const title = el('div', { className: 'gl-title' });
  const artist = el('div', { className: 'gl-artist' });
  const elapsed = el('span'), remaining = el('span');
  const seek = el('input', { type: 'range', min: 0, max: 1000, value: 0, className: 'gl-range', attrs: { 'aria-label': 'Seek' } });
  const playBtn = button('Play or pause', 'play', () => Spicetify.Player.togglePlay(), 40);
  const lyricsBox = el('div', { className: 'gl-lyrics' });
  const closeBtn = button('Close', 'close', () => toggleStage(false), 20);
  closeBtn.classList.add('gl-corner', 'gl-close');
  const tuneBtn = button('Customise', 'tune', () => api.openSettings(settings.layout === 'cover' ? 'Full window' : 'Lyrics'), 20);
  tuneBtn.classList.add('gl-corner', 'gl-tune');
  const stage = el('div', { id: 'gl-stage', inert: true, tabIndex: -1, attrs: { role: 'dialog', 'aria-label': 'Now playing' } },
    wash, sceneCanvas, el('div', { className: 'gl-dim' }), tuneBtn, closeBtn,
    el('div', { className: 'gl-now' },
      sleeve,
      el('div', { className: 'gl-meta' }, title, artist),
      el('div', { className: 'gl-seek' }, seek, el('div', { className: 'gl-times' }, elapsed, remaining)),
      el('div', { className: 'gl-transport' }, button('Previous', 'prev', () => Spicetify.Player.back(), 34), playBtn, button('Next', 'next', () => Spicetify.Player.next(), 34))),
    lyricsBox);
  document.body.append(stage);
  onCleanup(() => stage.remove());

  let open = false, seeking = false, shown = null, lines = [], lead = -2, lyricsFor = null, returnFocus = null, userScrolled = 0;
  const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const trackOffsets = readStore(OFFSETS) ?? {};
  const currentUri = () => Spicetify.Player.data?.item?.uri;
  const offset = {
    get: () => (Number.isFinite(trackOffsets[currentUri()]) ? trackOffsets[currentUri()] : 0),
    set(ms) {
      const uri = currentUri();
      if (!uri) return;
      delete trackOffsets[uri];
      if (ms) trackOffsets[uri] = ms;
      for (const old of Object.keys(trackOffsets).slice(0, -500)) delete trackOffsets[old];
      localStorage.setItem(OFFSETS, JSON.stringify(trackOffsets));
    },
  };

  const note = (text) => { shown = null; lines = []; lead = -2; lyricsBox.replaceChildren(el('p', { className: 'gl-note', textContent: text })); };

  const wordNodes = (words, className) => {
    const box = el('span', { className });
    let whole = null; // keeps the syllables of a word on one row, except in scripts written without spaces
    const unspaced = words.some((w) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u.test(w.text));
    const live = words.map((w, i) => {
      const node = el('span', { className: 'gl-word', textContent: w.text });
      if (i && !w.joined) box.append(' ');
      if (!whole || !w.joined || unspaced) { whole = el('span', { className: 'gl-whole' }); box.append(whole); }
      whole.append(node);
      return { at: w.at, end: Math.max(w.end, w.at + 60), node, p: -1 };
    });
    return { box, live };
  };

  const drawLyrics = (found) => {
    shown = found;
    if (!found) return note('No lyrics for this song.');
    const synced = found.by !== 'none';
    const finished = finishLines(found);
    if (!finished.length) return note('No lyrics for this song.');
    const withBreaks = [];
    let sung = 0;
    for (const line of finished) {
      if (synced && settings.dots && line.at - sung > 6000) {
        const from = sung + 500, third = (line.at - 400 - from) / 3;
        withBreaks.push({ at: from, end: line.at - 300, text: '', rest: true, backing: [], words: [0, 1, 2].map((i) => ({ at: from + i * third, end: from + (i + 1) * third, text: '●', joined: true })) });
      }
      withBreaks.push(line);
      sung = Math.max(sung, line.end);
    }
    lines = withBreaks.map((line) => {
      const node = el(synced ? 'button' : 'p', { className: 'gl-line', dir: 'auto' });
      const live = [];
      if (line.words.length) {
        const main = wordNodes(line.words, 'gl-words');
        node.append(main.box); live.push(...main.live);
      } else node.append(el('span', { className: 'gl-words', textContent: line.text }));
      if (line.backing?.length) {
        const extra = wordNodes(line.backing, 'gl-backing');
        node.append(extra.box); live.push(...extra.live);
      }
      if (line.roman && plain(line.roman) !== plain(line.text)) node.append(el('span', { className: 'gl-roman', textContent: line.roman }));
      if (line.translation && plain(line.translation) !== plain(line.text)) node.append(el('span', { className: 'gl-translation', textContent: line.translation }));
      node.classList.toggle('gl-side', !!line.side);
      node.classList.toggle('gl-rest', !!line.rest);
      if (line.rest) node.setAttribute('aria-label', 'Instrumental');
      if (synced) { node.type = 'button'; node.onclick = () => { userScrolled = 0; Spicetify.Player.seek(Math.max(0, line.at - offset.get())); }; }
      return { at: line.at, end: line.end, rest: line.rest, node, live, on: false };
    });
    lead = -2;
    lyricsBox.classList.toggle('gl-synced', synced);
    const timing = found.by === 'word' ? 'timed by word' : synced ? 'timed by line' : 'not timed';
    lyricsBox.replaceChildren(...lines.map((l) => l.node), el('p', { className: 'gl-credit', textContent: [found.credit && `Lyrics from ${found.credit}`, timing].filter(Boolean).join(', ') }));
    lyricsBox.scrollTop = 0;
    if (!synced) lines = [];
    wake();
  };

  const loadLyrics = async () => {
    const item = Spicetify.Player.data?.item;
    if (!open || !item?.uri || settings.layout === 'cover') return;
    const want = `${item.uri} ${settings.online}`;
    if (lyricsFor === want) return;
    lyricsFor = want;
    if (!/^spotify:(track|local):/.test(item.uri)) return note('No lyrics for this one.');
    note('');
    const found = await findLyrics({
      uri: item.uri, name: item.name ?? item.metadata?.title, artistName: item.artists?.[0]?.name ?? item.metadata?.artist_name,
      album: item.album?.name ?? item.metadata?.album_title, length: item.duration?.milliseconds || Spicetify.Player.getDuration() || 0,
    }, (early) => { if (!dead && lyricsFor === want) drawLyrics(early); });
    if (dead || lyricsFor !== want) return;
    if (!lyricsCache.has(want)) lyricsFor = null; // a request failed: opening the stage again retries
    drawLyrics(found);
  };

  for (const type of ['wheel', 'touchmove']) lyricsBox.addEventListener(type, () => { userScrolled = Date.now(); }, { passive: true });

  const syncClock = () => {
    const at = Spicetify.Player.getProgress() ?? 0, total = Spicetify.Player.getDuration() || 0;
    if (seeking || !total) return;
    const value = Math.round((at / total) * 1000);
    if (+seek.value !== value) seek.value = value;
    seek.style.setProperty('--gl-fill', `${value / 10}%`);
    setText(elapsed, clock(at));
    setText(remaining, `-${clock(total - at)}`);
  };

  const syncLyrics = () => {
    if (!lines.length) return;
    const at = (Spicetify.Player.getProgress() ?? 0) + offset.get();
    const now = lines.findLastIndex((l) => l.at <= at);
    lines.forEach((l, i) => {
      // Two voices can overlap, so a line stays lit until it has been sung. The latest one leads.
      const on = i === now ? !l.rest || at < l.end : i < now && at < l.end;
      if (on !== l.on) { l.on = on; l.node.classList.toggle('gl-on', on); }
      if (!on && !l.dirty) return;
      l.dirty = on;
      for (const w of l.live) {
        const p = on ? Math.min(1, Math.max(0, (at - w.at) / (w.end - w.at))) : 0;
        if (p === w.p) continue;
        w.p = p;
        w.node.style.setProperty('--p', p.toFixed(3));
        w.node.classList.toggle('gl-sung', p > 0);
        w.node.classList.toggle('gl-now-word', p > 0 && p < 1);
      }
    });
    if (now === lead) return;
    lead = now;
    const from = Math.max(now, 0);
    lines.forEach((l, i) => l.node.style.setProperty('--gl-far', Math.min(5, Math.abs(i - from))));
    if (Date.now() - userScrolled > 3000) {
      const { node } = lines[from];
      lyricsBox.scrollTo({ top: node.offsetTop - lyricsBox.clientHeight * 0.34, behavior: calm.matches ? 'auto' : 'smooth' });
    }
  };

  // One loop for everything that moves. It runs at frame rate while music plays and rests otherwise.
  let frame = 0, restTimer = 0, lastScene = 0, lastClock = 0, sceneBroken = !scene;
  const loop = (now) => {
    frame = 0;
    if (!open || dead || document.hidden) return;
    const playing = Spicetify.Player.isPlaying();
    syncLyrics();
    if (now - lastClock > 200) { lastClock = now; syncClock(); }
    let settling = false;
    if (!sceneBroken && SCENES[settings.scene] && now - lastScene > 32) {
      lastScene = now;
      try { settling = scene.draw(now, playing && !calm.matches); } catch (e) {
        console.warn('[glasstify] background unavailable', e);
        sceneBroken = true;
        stage.classList.add('gl-no-scene');
      }
    }
    if (playing || settling) frame = requestAnimationFrame(loop);
    else restTimer = setTimeout(wake, 250); // still notices seeking while paused
  };
  const wake = () => { clearTimeout(restTimer); if (open && !frame && !dead) frame = requestAnimationFrame(loop); };
  if (sceneBroken) stage.classList.add('gl-no-scene');
  listen(document, 'visibilitychange', wake);
  listen(window, 'resize', () => { lead = -2; wake(); }); // lines moved: scroll to the current one again
  onCleanup(() => { cancelAnimationFrame(frame); clearTimeout(restTimer); });

  const syncPlaying = () => {
    const playing = Spicetify.Player.isPlaying();
    root.classList.toggle('gl-playing', playing);
    playBtn.replaceChildren(icon(ICONS[playing ? 'pause' : 'play'], 40));
    wake();
  };
  onCleanup(() => root.classList.remove('gl-playing'));

  let trackArt = null, trackUri = null;
  const syncTrack = async () => {
    const item = Spicetify.Player.data?.item;
    trackUri = item?.uri;
    const meta = item?.metadata ?? {};
    setText(title, item?.name ?? meta.title ?? 'Nothing playing');
    setText(artist, item?.artists?.map((a) => a.name).join(', ') || meta.artist_name || '');
    loadLyrics();
    syncPlaying();
    api.refreshSettings?.();
    const src = artUrl(meta.image_xlarge_url || meta.image_large_url || meta.image_url);
    if (src === trackArt) return;
    trackArt = src;
    root.classList.toggle('gl-has-track', !!src);
    if (!src) { cover.removeAttribute('src'); setVar('--gl-art'); scene?.colours(null); return; }
    cover.src = src;
    setVar('--gl-art', `url("${CSS.escape(src).replace(/\\([:/.])/g, '$1')}")`);
    try {
      const { h, s, scene: colours } = await palette(src);
      if (dead || trackArt !== src) return;
      setVar('--gl-h', h.toFixed(1));
      setVar('--gl-s', `${Math.round(Math.min(s, 0.85) * 100)}%`);
      scene?.colours(colours);
      wake();
    } catch {}
  };
  onCleanup(() => { root.classList.remove('gl-has-track'); for (const v of ['--gl-art', '--gl-h', '--gl-s']) setVar(v); });

  const toggleStage = (to = !open) => {
    if (to === open || (to && !Spicetify.Player.data?.item)) return;
    open = to;
    stage.inert = !to;
    $('#main').inert = to; // the covered app must not take focus or clicks
    root.classList.toggle('gl-stage-open', to);
    if (to) {
      returnFocus = document.activeElement;
      lead = -2; userScrolled = 0;
      syncTrack(); syncClock(); wake();
      stage.focus({ preventScroll: true }); // not a button, so Space still plays and pauses
    } else returnFocus?.focus?.({ preventScroll: true });
  };
  api.toggleStage = toggleStage;
  onCleanup(() => { $('#main').inert = false; });

  let drawnWith = '';
  onSettings.add(() => {
    const now = [settings.estimate, settings.online, settings.layout, settings.dots].join();
    if (now !== drawnWith) {
      drawnWith = now;
      if (shown && lyricsFor?.endsWith(String(settings.online))) drawLyrics(shown);
      loadLyrics();
    }
    lead = -2;
    wake();
  });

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
    if (open && e.key === 'Escape' && !panel.matches(':popover-open')) { e.preventDefault(); e.stopPropagation(); toggleStage(false); }
  }, true);

  // ---------------------------------------------------------------- settings window, opened from the profile menu and the stage

  const refreshers = [];
  const change = (key, value) => { settings[key] = value; saveSettings(); applySettings(); refresh(); };
  const refresh = () => { for (const fn of refreshers) fn(); };
  api.refreshSettings = refresh;

  const controls = {
    toggle(o) {
      const box = el('input', { type: 'checkbox', className: 'gl-switch', onchange: () => change(o.key, box.checked), attrs: { role: 'switch' } });
      refreshers.push(() => { box.checked = settings[o.key]; });
      return box;
    },
    choice(o) {
      const box = el('select', { onchange: () => change(o.key, box.value) }, ...Object.entries(o.options).map(([value, name]) => el('option', { value, textContent: name })));
      refreshers.push(() => { box.value = settings[o.key]; });
      return box;
    },
    slider({ min, max, step, unit, get, set }) {
      const box = el('input', { type: 'range', min, max, step, className: 'gl-slider', oninput: () => { set(+box.value); refresh(); } });
      const out = el('output');
      refreshers.push(() => {
        const v = get();
        if (+box.value !== v) box.value = v;
        box.style.setProperty('--gl-fill', `${((v - min) / (max - min)) * 100}%`);
        out.textContent = `${v}${unit}`;
      });
      return el('span', { className: 'gl-slide' }, box, out);
    },
    range(o) { return controls.slider({ ...o, get: () => settings[o.key], set: (v) => change(o.key, v) }); },
    offset() { return controls.slider({ min: -3000, max: 3000, step: 50, unit: ' ms', get: offset.get, set: (v) => { offset.set(v); lead = -2; wake(); } }); },
    accent(o) {
      const pick = (value, name, background) => {
        const dot = el('button', { type: 'button', className: 'gl-dot', title: name, onclick: () => change(o.key, value), attrs: { 'aria-label': name } });
        dot.style.background = background;
        refreshers.push(() => dot.setAttribute('aria-pressed', String(settings[o.key] === value)));
        return dot;
      };
      const custom = el('input', { type: 'color', className: 'gl-dot', title: 'Custom', oninput: () => { settings.accent = 'custom'; change('accentCustom', custom.value); }, attrs: { 'aria-label': 'Custom colour' } });
      refreshers.push(() => { custom.value = settings.accentCustom; custom.setAttribute('aria-pressed', String(settings.accent === 'custom')); });
      return el('span', { className: 'gl-dots' },
        ...Object.entries(ACCENTS).map(([k, colour]) => pick(k, k[0].toUpperCase() + k.slice(1), colour)),
        pick('art', 'From artwork', 'conic-gradient(#fa2d48, #ffcf26, #30d158, #2f8bff, #a45cff, #fa2d48)'), custom);
    },
  };
  const row = (o) => el(o.type === 'accent' ? 'div' : 'label', { className: 'gl-row' }, el('span', { className: 'gl-label' }, o.label, ...(o.note ? [el('small', { textContent: o.note })] : [])), controls[o.type](o));

  // A look never changes whether songs are looked up online: that is a privacy choice.
  const adopt = (raw, online = settings.online) => { Object.assign(settings, clean(raw), { online }); saveSettings(); applySettings(); refresh(); };
  api.settings = { get: () => ({ ...settings }), set: (all) => adopt(all, all.online !== false) };
  const status = el('p', { className: 'gl-status', attrs: { role: 'status' } });
  const code = el('textarea', { rows: 3, spellcheck: false, placeholder: 'Paste a look here', attrs: { 'aria-label': 'A look to paste' } });
  const looksPage = () => [
    el('div', { className: 'gl-presets' }, ...Object.entries(PRESETS).map(([name, look]) => {
      const [a, b] = [ACCENTS[look.accent] ?? ACCENTS.red, look.mode === 'light' ? '#ffffff' : look.black ? '#000000' : '#2c2c2e'];
      const card = el('button', { type: 'button', onclick: () => { adopt(look); setText(status, `${name} is on.`); } }, el('i'), name);
      card.firstChild.style.background = `linear-gradient(135deg, ${b} 45%, ${a})`;
      return card;
    })),
    code,
    el('div', { className: 'gl-actions' },
      el('button', { type: 'button', textContent: 'Copy my look', onclick: async () => {
        const mine = JSON.stringify(Object.fromEntries([...SPEC].filter(([k, o]) => k !== 'online' && settings[k] !== o.initial).map(([k]) => [k, settings[k]])));
        code.value = mine;
        try { await (Spicetify.Platform.ClipboardAPI?.copy(mine) ?? navigator.clipboard.writeText(mine)); setText(status, 'Copied. Send it to someone or keep it.'); } catch { code.select(); setText(status, 'Press ⌘C to copy it.'); }
      } }),
      el('button', { type: 'button', textContent: 'Use pasted look', onclick: () => {
        try {
          const raw = JSON.parse(code.value);
          if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not a look');
          adopt(raw); setText(status, 'Your pasted look is on.');
        } catch { setText(status, 'That is not a Glasstify look.'); }
      } }),
      el('button', { type: 'button', textContent: 'Reset everything', onclick: () => { adopt({}); setText(status, 'Back to the defaults.'); } })),
    status,
  ];

  const tabs = el('nav', { attrs: { 'aria-label': 'Settings pages' } }), body = el('div', { className: 'gl-pane' });
  const pages = new Map([['Presets', looksPage()], ...Object.entries(PAGES).map(([name, options]) => [name, options.map(row)])]);
  let page = 'Presets';
  const showPage = (name) => {
    page = pages.has(name) ? name : page;
    for (const tab of tabs.children) tab.setAttribute('aria-current', String(tab.textContent === page));
    body.replaceChildren(el('h2', { textContent: page }), ...pages.get(page));
    body.scrollTop = 0;
  };
  tabs.append(...[...pages.keys()].map((name) => el('button', { type: 'button', textContent: name, onclick: () => showPage(name) })));
  const panel = el('div', { id: 'gl-settings', popover: 'auto', attrs: { role: 'dialog', 'aria-label': 'Glasstify settings' } }, tabs, body);
  document.body.append(panel);
  onCleanup(() => panel.remove());
  api.openSettings = (name) => { showPage(name); refresh(); if (!panel.matches(':popover-open')) panel.showPopover(); };
  try {
    // Opened after the click ends, or that same click would dismiss the popover.
    const entry = new Spicetify.Menu.Item('Glasstify settings', false, () => setTimeout(api.openSettings, 50));
    entry.register();
    onCleanup(() => entry.deregister());
  } catch (e) { console.warn('[glasstify] profile menu entry unavailable', e); }

  for (const [type, fn] of [['songchange', syncTrack], ['onplaypause', syncPlaying]]) {
    Spicetify.Player.addEventListener(type, fn);
    onCleanup(() => Spicetify.Player.removeEventListener(type, fn));
  }
  bind();
  syncTrack();
})();
