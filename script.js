'use strict';
/* ===== CONFIG: set to a file you own, e.g. 'assets/music.mp3'. Leave '' for no music. ===== */
const MUSIC_SRC = '';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 120) : ms));
const R = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const stagger = (n, gap, fn) => { for (let i = 0; i < n; i++) setTimeout(fn, i * gap); };

/* ===== Particle system: confetti, hearts, stars, sparkles, balloons ===== */
const FX = (() => {
  const layer = $('#fx'), MAX = reduce ? 30 : 140;
  const COLORS = ['#E8C879', '#F5C5D7', '#D9C5F2', '#FFFFFF', '#B98AE0'];
  const GLYPH = { heart: '❤', star: '★', sparkle: '✦' };
  const T = (x, y, extra = '') => `translate(${x}px,${y}px) ${extra}`;
  let live = 0;

  function spawn(kind, o = {}) {
    if (live >= MAX || document.hidden) return;
    const W = innerWidth, H = innerHeight, el = document.createElement('span');
    el.className = 'p ' + kind;
    let kf, dur;
    if (GLYPH[kind]) { el.textContent = GLYPH[kind]; el.style.fontSize = R(14, kind === 'sparkle' ? 26 : 30) + 'px'; }

    if (kind === 'confetti') {                       // cannon burst, then gravity
      const x = o.x, y = o.y, a = R(-3, -0.14), s = R(160, 420) * (W < 600 ? .65 : 1);
      const tx = x + Math.cos(a) * s, ty = y + Math.sin(a) * s;
      el.style.cssText = `background:${pick(COLORS)};width:${R(6, 10)}px;height:${R(10, 16)}px`;
      kf = [{ transform: T(x, y, 'rotate(0)'), easing: 'cubic-bezier(.1,.8,.3,1)' },
            { transform: T(tx, ty, `rotate(${R(200, 500)}deg)`), offset: .3, easing: 'ease-in' },
            { transform: T(tx + R(-90, 90), H + 30, `rotate(${R(600, 1000)}deg)`) }];
      dur = R(2400, 3800);
    } else if (o.pop && GLYPH[kind]) {               // radial magic burst
      const x = o.x ?? W / 2, y = o.y ?? H / 2, a = R(0, 6.283), d = R(90, Math.min(W, 380));
      const tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d;
      kf = [{ transform: T(x, y, 'scale(.2)'), opacity: 1, easing: 'ease-out' },
            { transform: T(tx, ty, `scale(1.1) rotate(${R(-90, 90)}deg)`), opacity: 1, offset: .55 },
            { transform: T(tx, ty - 70, 'scale(.6)'), opacity: 0 }];
      dur = R(1300, 2300);
    } else if (kind === 'sparkle') {                 // twinkle in place
      const x = o.x ?? R(10, W - 30), y = o.y ?? R(10, H - 30);
      kf = [{ transform: T(x, y, 'scale(0)'), opacity: 0 },
            { transform: T(x, y, 'scale(1) rotate(90deg)'), opacity: 1, offset: .5 },
            { transform: T(x, y, 'scale(0) rotate(180deg)'), opacity: 0 }];
      dur = R(1100, 2000);
    } else {                                         // float upwards (heart / star / balloon)
      const x = o.x ?? R(0, W - 44), op = kind === 'balloon' ? .95 : .85;
      if (kind === 'balloon') el.style.background = pick(['#F5C5D7', '#D9C5F2', '#E8C879', '#e87fa6']);
      kf = [{ transform: T(x, H + 70), opacity: 0 },
            { transform: T(x + R(-50, 50), H * .7, `rotate(${R(-15, 15)}deg)`), opacity: op, offset: .12 },
            { transform: T(x + R(-70, 70), H * .25, `rotate(${R(-20, 20)}deg)`), opacity: op, offset: .7 },
            { transform: T(x + R(-40, 40), -110), opacity: 0 }];
      dur = kind === 'balloon' ? R(10000, 14000) : R(6000, 10000);
    }
    layer.appendChild(el); live++;
    el.animate(kf, { duration: dur, easing: 'linear', fill: 'forwards' }).onfinish = () => { el.remove(); live--; };
  }

  const q = reduce ? .25 : 1;
  const celebrate = () => {                           // big confetti + hearts, stars, sparkles, balloons
    const W = innerWidth, H = innerHeight, n = Math.max(4, Math.round(24 * q));
    [[.1, .95], [.9, .95], [.5, .65]].forEach(([fx, fy]) => stagger(n, 20, () => spawn('confetti', { x: W * fx, y: H * fy })));
    stagger(Math.round(8 * q) || 2, 220, () => spawn('heart'));
    stagger(Math.round(6 * q) || 2, 260, () => spawn('star'));
    stagger(Math.round(10 * q) || 2, 160, () => spawn('sparkle'));
    stagger(reduce ? 1 : 3, 700, () => spawn('balloon'));
  };
  const magic = () => stagger(Math.round(34 * q) || 6, 35, () => spawn(pick(['sparkle', 'star', 'heart', 'star']), { pop: true }));
  const ambient = () => {
    if (reduce) return;
    setInterval(() => spawn(pick(['heart', 'star', 'sparkle'])), 1400);
  };
  return { celebrate, magic, ambient };
})();

/* ===== Music (never autoplays; starts only after all candles are out) ===== */
const music = (() => {
  const btn = $('#mute');
  let audio = null, wanted = false, muted = false;
  const sync = () => {
    btn.textContent = muted ? '🔇' : '🔊';
    btn.setAttribute('aria-pressed', String(muted));
    btn.setAttribute('aria-label', muted ? 'Unmute music' : 'Mute music');
  };
  const play = () => { if (audio && !muted) audio.play().catch(() => {}); };  // blocked? retry on next gesture
  btn.addEventListener('click', () => { muted = !muted; muted ? audio?.pause() : play(); sync(); });
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { if (wanted && audio?.paused) play(); }, { passive: true }));
  return {
    start() {
      if (!MUSIC_SRC || wanted) return;
      wanted = true;
      audio = new Audio(MUSIC_SRC); audio.loop = true; audio.volume = .55;
      audio.addEventListener('error', () => { btn.hidden = true; wanted = false; audio = null; });
      btn.hidden = false; sync(); play();
    }
  };
})();

/* ===== Scenes ===== */
const scenes = { cake: $('#sceneCake'), gift: $('#sceneGift'), card: $('#sceneCard') };
function show(name) {
  for (const [k, s] of Object.entries(scenes)) { s.classList.toggle('on', k === name); s.inert = k !== name; }
  const f = $('[data-focus]', scenes[name]);
  if (f) setTimeout(() => f.focus({ preventScroll: true }), 600);
}

/* ===== Scene 1: candles ===== */
(function cakeScene() {
  const candles = $$('.candle'), cake = $('#cake'), blow = $('#blow'), status = $('#status'), stage = $('.stage');
  let lit = candles.length, blowing = false, finished = false;

  function extinguish(c) {
    if (c.classList.contains('out')) return;
    c.classList.add('out'); c.setAttribute('aria-disabled', 'true');
    c.setAttribute('aria-label', `Candle ${candles.indexOf(c) + 1} is out`);
    for (let i = 0; i < 2; i++) {
      const s = document.createElement('i'); s.className = 'smoke'; s.style.animationDelay = i * .25 + 's';
      s.addEventListener('animationend', () => s.remove()); c.appendChild(s);
    }
    stage.style.setProperty('--lit', --lit / candles.length);
    if (lit === 0) finish();
  }
  async function finish() {
    if (finished) return; finished = true;             // transition happens exactly once
    music.start();
    blow.disabled = true;
    status.textContent = 'All candles are out. Make your wish!';
    await wait(900); FX.magic();
    await wait(1700); show('gift');
  }
  candles.forEach(c => c.addEventListener('click', () => { if (!blowing) extinguish(c); }));
  blow.addEventListener('click', async () => {
    if (blowing || finished) return; blowing = true; blow.disabled = true;
    for (const c of candles) { extinguish(c); await wait(260); }
  });
})();

/* ===== Scene 2: gift ===== */
(function giftScene() {
  const btn = $('#openGift'), box = $('#giftBox');
  let opened = false;
  btn.addEventListener('click', async () => {
    if (opened) return; opened = true; btn.disabled = true;
    box.classList.add('loose');                          // ribbon comes loose, bow flies off
    await wait(800); box.classList.add('open');         // lid swings open in 3D
    await wait(550); FX.celebrate(); FX.magic();
    await wait(1900); show('card');
  });
})();

/* ===== Scene 3: card ===== */
(function cardScene() {
  const title = $('#cardTitle'), text = title.textContent.trim();
  const graphemes = s => window.Intl && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(x => x.segment) : [...s];
  let i = 0; title.textContent = ''; title.setAttribute('aria-label', text);
  text.split(' ').forEach((word, k, all) => {            // heading letters animate in one by one
    const wd = document.createElement('span'); wd.className = 'wd'; wd.setAttribute('aria-hidden', 'true');
    for (const g of graphemes(word)) { const c = document.createElement('span'); c.className = 'ch'; c.style.setProperty('--i', i++); c.textContent = g; wd.appendChild(c); }
    title.append(wd); if (k < all.length - 1) title.append(' ');
  });
  let n = 0;                                             // note words fade in gradually
  $$('.note p').forEach(p => {
    const words = p.textContent.trim().split(/\s+/); p.textContent = '';
    words.forEach((w, k) => { const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', n++); s.textContent = w; p.append(s); if (k < words.length - 1) p.append(' '); });
  });
  const img = $('#photo'), frame = $('.frame'), missing = () => frame.classList.add('missing');
  img.addEventListener('error', missing); if (img.complete && !img.naturalWidth) missing();

  const again = $('#again'); let busy = false;
  again.addEventListener('click', async () => {
    if (busy) return; busy = true; again.setAttribute('aria-disabled', 'true');
    FX.celebrate();                                      // effects only: card and music are untouched
    await wait(3500); busy = false; again.removeAttribute('aria-disabled');
  });
})();

show('cake');
FX.ambient();
