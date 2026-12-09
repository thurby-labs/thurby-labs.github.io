// Water Catch: the cat buddy's mini game for The Thurby 75.
// The cat holds a cup at the bottom of the screen. Slide a finger to move him. Catch water drops (+1)
// and water bottles (+3), dodge soda cans (-2). Ten water fills the cup for a +5 bonus. 45-second rounds.
// buddy.js loads this file the first time someone plays and calls window.T75WaterCatch.open({...}).
// Best score per person is kept on this phone (localStorage 't75-wc-best-<pid>'); opts.onScore(score) gets each finished round.
(() => {
'use strict';
if (window.T75WaterCatch) return;

const ROUND = 45, CUP_FULL = 10;
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const bestKey = pid => 't75-wc-best-' + (pid || 'me');
const rnd = (a, b) => a + Math.random() * (b - a);
const INK = '#14213D';

const CSS = `
#bdgame{position:fixed;inset:0;z-index:30;background:linear-gradient(#22396A,#14213D 55%,#0E1626);color:#fff;display:flex;flex-direction:column;align-items:center;font-family:Inter,system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none;overscroll-behavior:contain;-webkit-tap-highlight-color:transparent}
#bdgame .wc-top{width:100%;max-width:520px;display:flex;align-items:center;gap:12px;padding:max(10px,env(safe-area-inset-top)) 14px 6px}
#bdgame .wc-stat{font:800 22px/1 'Bricolage Grotesque',Inter,sans-serif;min-width:56px}
#bdgame .wc-stat small{display:block;font:700 10px/1.4 Inter,sans-serif;letter-spacing:.08em;color:#C9D1E2}
#bdgame .wc-cup{flex:1;display:flex;flex-direction:column;gap:4px}
#bdgame .wc-cup small{font:700 10px/1 Inter,sans-serif;letter-spacing:.08em;color:#C9D1E2}
#bdgame .wc-cup span{display:block;height:10px;border-radius:5px;background:#2B3754;overflow:hidden}
#bdgame .wc-cup i{display:block;height:100%;width:0;background:#4CB7FF;border-radius:5px;transition:width .15s}
#bdgame .wc-x{flex:none;width:44px;height:44px;border-radius:12px;border:none;background:#2B3754;color:#fff;font:800 20px/1 Inter,sans-serif;cursor:pointer}
#bdgame .wc-play{position:relative;flex:1;width:100%;max-width:520px;min-height:0}
#bdgame canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#bdgame .wc-card{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(14,22,38,.55)}
#bdgame .wc-card[hidden]{display:none}
#bdgame .wc-box{background:#fff;color:${INK};border-radius:22px;padding:22px 20px;max-width:320px;width:100%;text-align:center;display:flex;flex-direction:column;gap:12px;box-shadow:0 12px 40px rgba(0,0,0,.35)}
#bdgame h2{font:800 32px/1.05 'Bricolage Grotesque',Inter,sans-serif;margin:0}
#bdgame p{margin:0;font-size:15px;line-height:1.4;color:#4A5672}
#bdgame .wc-big{font:800 56px/1 'Bricolage Grotesque',Inter,sans-serif;color:${INK}}
#bdgame .wc-new{align-self:center;background:#FFB703;color:${INK};border-radius:999px;padding:4px 12px;font-weight:800;font-size:14px}
#bdgame .wc-legend{display:flex;justify-content:center;gap:14px}
#bdgame .wc-legend span{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:13px;font-weight:800}
#bdgame .wc-legend canvas{position:static;width:34px;height:34px}
#bdgame .wc-btn{min-height:50px;border:none;border-radius:14px;font:800 17px Inter,system-ui,sans-serif;background:#FFB703;color:${INK};cursor:pointer}
#bdgame .wc-btn.o{background:transparent;border:2px solid #E3E8F2}
`;

/* ---------- drawing ---------- */
function drawDrop(c, x, y, r) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(0, -r * 1.5); c.bezierCurveTo(r * .9, -r * .35, r, r * .25, r, r * .35);
  c.arc(0, r * .35, r, 0, Math.PI); c.bezierCurveTo(-r, r * .25, -r * .9, -r * .35, 0, -r * 1.5); c.closePath();
  c.fillStyle = '#4CB7FF'; c.fill(); c.lineWidth = Math.max(1.5, r * .14); c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.ellipse(-r * .38, r * .1, r * .18, r * .32, .3, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill();
  c.restore();
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawBottle(c, x, y, r, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0);
  const w = r * 1.1, h = r * 2.1, lw = Math.max(1.5, r * .12);
  rrect(c, -w / 2, -h / 2 + r * .45, w, h - r * .45, w * .3); c.fillStyle = '#BFE4FF'; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
  c.fillStyle = '#4CB7FF'; c.fillRect(-w / 2 + lw, -h / 2 + r * 1.1, w - lw * 2, h * .55);
  c.fillStyle = '#FFB703'; c.fillRect(-w / 2 + lw, -h * .05, w - lw * 2, h * .22);
  rrect(c, -w * .28, -h / 2, w * .56, r * .55, r * .12); c.fillStyle = INK; c.fill();
  c.restore();
}
function drawSoda(c, x, y, r, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0);
  const w = r * 1.35, h = r * 2, lw = Math.max(1.5, r * .12);
  rrect(c, -w / 2, -h / 2, w, h, r * .3); c.fillStyle = '#E5484D'; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
  c.fillStyle = '#C9D1E2'; c.fillRect(-w / 2 + lw, -h / 2 + lw, w - lw * 2, h * .14); c.fillRect(-w / 2 + lw, h / 2 - lw - h * .1, w - lw * 2, h * .1);
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, r * .16); c.lineCap = 'round';
  c.beginPath(); c.moveTo(-w * .22, h * .12); c.quadraticCurveTo(0, -h * .12, w * .22, h * .12); c.stroke();
  c.restore();
}

/* ---------- the game ---------- */
let root = null;
function open(opts) {
  if (root) return;
  opts = opts || {};
  if (!document.getElementById('bdgame-css')) { const s = document.createElement('style'); s.id = 'bdgame-css'; s.textContent = CSS; document.head.appendChild(s); }
  const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
  const prevFocus = document.activeElement;
  root = document.createElement('div'); root.id = 'bdgame'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Water Catch game');
  root.innerHTML = `<div class="wc-top">
    <div class="wc-stat"><small>SCORE</small><b class="wc-score">0</b></div>
    <div class="wc-stat"><small>TIME</small><b class="wc-time">${ROUND}</b></div>
    <div class="wc-cup"><small>CUP</small><span><i></i></span></div>
    <button class="wc-x" aria-label="Close the game">✕</button></div>
  <div class="wc-play"><canvas></canvas>
    <div class="wc-card wc-start"><div class="wc-box"><h2>Water Catch</h2>
      <p>Slide your finger to move${opts.name ? '' : ' the cat'}. Catch the water, dodge the soda. Fill the cup for a bonus!</p>
      <div class="wc-legend"><span><canvas data-k="drop"></canvas>+1</span><span><canvas data-k="bottle"></canvas>+3</span><span><canvas data-k="soda"></canvas>−2</span></div>
      <p class="wc-bestline"></p><button class="wc-btn wc-go">Play</button></div></div>
    <div class="wc-card wc-pause" hidden><div class="wc-box"><h2>Paused</h2><button class="wc-btn wc-resume">Keep going</button></div></div>
    <div class="wc-card wc-end" hidden><div class="wc-box"><h2>Time!</h2><div class="wc-big wc-final">0</div><span class="wc-new" hidden>New best!</span>
      <p class="wc-endbest"></p><button class="wc-btn wc-again">Play again</button><button class="wc-btn o wc-done">Done</button></div></div>
  </div>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  const cv = $('.wc-play > canvas'), cx = cv.getContext('2d'), play = $('.wc-play');
  const ui = { score: $('.wc-score'), time: $('.wc-time'), cup: $('.wc-cup i'), start: $('.wc-start'), pause: $('.wc-pause'), end: $('.wc-end') };
  const best = () => Number(ls.get(bestKey(opts.pid))) || 0;
  $('.wc-bestline').textContent = best() ? 'Your best: ' + best() : 'No score yet. Go for it!';
  root.querySelectorAll('.wc-legend canvas').forEach(lc => {
    const d = Math.min(3, window.devicePixelRatio || 1); lc.width = lc.height = 34 * d; const g = lc.getContext('2d'); g.scale(d, d);
    ({ drop: () => drawDrop(g, 17, 20, 9), bottle: () => drawBottle(g, 17, 17, 11, 0), soda: () => drawSoda(g, 17, 17, 11, 0) })[lc.dataset.k]();
  });

  const cat = new Image(); cat.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(opts.svg || '');

  let W = 0, H = 0, dpr = 1, catW = 80, catH = 90, catX = 0, targetX = 0, keyDir = 0;
  let items = [], floats = [], sparks = [], score = 0, t = 0, spawnIn = 0, cup = 0, shake = 0, countdown = 0;
  let state = 'start', raf = 0, last = 0;
  function size() {
    const r = play.getBoundingClientRect(); dpr = Math.min(3, window.devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    catW = Math.max(64, Math.min(96, W * .21)); catH = catW * 72 / 64;
    if (!catX) catX = targetX = W / 2; catX = Math.max(catW / 2, Math.min(W - catW / 2, catX));
    draw();
  }
  const catY = () => H - catH - 14;
  const cupBox = () => { const w = catW * .6, h = catW * .4; return { x: catX - w / 2, y: catY() + catH * .6, w, h }; }; // held at his chest, below his face

  function reset() { items = []; floats = []; sparks = []; score = 0; t = 0; spawnIn = .6; cup = 0; shake = 0; catX = targetX = W / 2; hud(); }
  function hud() { ui.score.textContent = score; ui.time.textContent = Math.max(0, Math.ceil(ROUND - t)); ui.cup.style.width = (cup / CUP_FULL * 100) + '%'; }
  function float(text, x, y, color) { const half = text.length * 6 + 8; floats.push({ text, x: Math.max(half, Math.min(W - half, x)), y, color, life: 1 }); } // stays on screen
  function burst(x, y, n, colors) { for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), v = rnd(80, 220); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 1, c: colors[i % colors.length] }); } }

  function spawn() {
    const p = Math.min(1, t / ROUND), r0 = Math.random(), sodaP = .17 + .15 * p;
    const type = r0 < sodaP ? 'soda' : r0 < sodaP + .08 ? 'bottle' : 'drop';
    const r = catW * (type === 'drop' ? .14 : type === 'bottle' ? .19 : .18);
    items.push({ type, r, x: rnd(r + 8, W - r - 8), y: -r * 2, vy: H * (.34 + .5 * p) * rnd(.85, 1.15), rot: rnd(-.4, .4), spin: rnd(-2, 2) });
    spawnIn = 1 / (1.15 + 1.7 * p) * rnd(.7, 1.3);
  }
  function step(dt) {
    if (keyDir) targetX += keyDir * W * 1.4 * dt;
    targetX = Math.max(catW / 2, Math.min(W - catW / 2, targetX));
    catX += (targetX - catX) * Math.min(1, dt * 16);
    shake = Math.max(0, shake - dt);
    if (state === 'count') { countdown -= dt; if (countdown <= 0) state = 'play'; return; }
    if (state !== 'play') return;
    t += dt; if (t >= ROUND) { t = ROUND; hud(); return finish(); }
    spawnIn -= dt; if (spawnIn <= 0) spawn();
    const cb = cupBox(), headY = catY() + catH * .12;
    items = items.filter(it => {
      const prev = it.y; it.y += it.vy * dt; it.rot += it.spin * dt;
      const bottom = it.y + it.r, pb = prev + it.r;
      if (it.type === 'soda') {
        if (pb < headY && bottom >= headY && Math.abs(it.x - catX) < catW * .45) {
          score = Math.max(0, score - 2); cup = Math.max(0, cup - 2); shake = .35;
          float('−2 Blech!', catX, headY - 10, '#FF8A8E'); burst(it.x, headY, 8, ['#E5484D', '#C9D1E2']); hud(); return false;
        }
      } else if (pb < cb.y + 4 && bottom >= cb.y + 4 && Math.abs(it.x - catX) < cb.w / 2 + it.r * .4) {
        const pts = it.type === 'bottle' ? 3 : 1; score += pts; cup += pts;
        float('+' + pts, it.x, cb.y - 8, '#8FD3FF');
        if (cup >= CUP_FULL) { cup = 0; score += 5; float('Cup full! +5', catX, cb.y - 40, '#FFB703'); burst(catX, cb.y, 22, ['#FFB703', '#4CB7FF', '#2FA84F', '#E5484D', '#fff']); }
        hud(); return false;
      }
      return it.y - it.r * 2 < H;
    });
    floats = floats.filter(f => (f.life -= dt * .9) > 0 && (f.y -= 50 * dt, true));
    sparks = sparks.filter(s => (s.life -= dt * 1.4) > 0 && (s.x += s.vx * dt, s.y += s.vy * dt, s.vy += 420 * dt, true));
    hud();
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    cx.fillStyle = '#2B3754'; rrect(cx, 10, H - 12, W - 20, 8, 4); cx.fill();
    for (const it of items) it.type === 'drop' ? drawDrop(cx, it.x, it.y, it.r) : it.type === 'bottle' ? drawBottle(cx, it.x, it.y, it.r, it.rot) : drawSoda(cx, it.x, it.y, it.r, it.rot);
    const jig = shake ? Math.sin(shake * 60) * 4 : 0, y = catY();
    if (cat.complete && cat.naturalWidth) cx.drawImage(cat, catX - catW / 2 + jig, y, catW, catH);
    const cb = cupBox(), x0 = cb.x + jig, inset = cb.w * .11;
    const cupPath = () => { cx.beginPath(); cx.moveTo(x0, cb.y); cx.lineTo(x0 + cb.w, cb.y); cx.lineTo(x0 + cb.w - inset, cb.y + cb.h); cx.lineTo(x0 + inset, cb.y + cb.h); cx.closePath(); };
    cupPath(); cx.fillStyle = 'rgba(255,255,255,.94)'; cx.fill();
    if (cup > 0) { cx.save(); cupPath(); cx.clip(); const lvl = cb.h * Math.min(1, cup / CUP_FULL); cx.fillStyle = '#4CB7FF'; cx.fillRect(x0, cb.y + cb.h - lvl, cb.w, lvl); cx.restore(); }
    cupPath(); cx.lineWidth = 2.2; cx.strokeStyle = INK; cx.stroke();
    cx.fillStyle = '#fff'; cx.lineWidth = 1.8;
    for (const px of [x0 + inset * .2, x0 + cb.w - inset * .2]) { cx.beginPath(); cx.ellipse(px, cb.y + cb.h * .45, catW * .07, catW * .06, 0, 0, Math.PI * 2); cx.fill(); cx.stroke(); }
    for (const s of sparks) { cx.globalAlpha = Math.max(0, s.life); cx.fillStyle = s.c; cx.fillRect(s.x - 3, s.y - 3, 6, 6); }
    cx.globalAlpha = 1; cx.textAlign = 'center';
    for (const f of floats) { cx.globalAlpha = Math.max(0, f.life); cx.font = "800 20px 'Bricolage Grotesque', Inter, sans-serif"; cx.lineWidth = 4; cx.strokeStyle = INK; cx.strokeText(f.text, f.x, f.y); cx.fillStyle = f.color; cx.fillText(f.text, f.x, f.y); }
    cx.globalAlpha = 1;
    if (state === 'count') {
      const n = Math.ceil(countdown - .6), txt = n >= 1 ? String(n) : 'Go!';
      cx.font = "800 72px 'Bricolage Grotesque', Inter, sans-serif"; cx.lineWidth = 8; cx.strokeStyle = INK; cx.strokeText(txt, W / 2, H * .42); cx.fillStyle = '#FFB703'; cx.fillText(txt, W / 2, H * .42);
    }
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    step(dt); draw();
    raf = requestAnimationFrame(frame);
  }
  function start() { ui.start.hidden = ui.end.hidden = true; reset(); state = 'count'; countdown = 2.6; }
  function finish() {
    state = 'end';
    const prev = best(), isBest = score > prev; if (isBest) ls.set(bestKey(opts.pid), String(score));
    root.querySelector('.wc-final').textContent = score;
    root.querySelector('.wc-new').hidden = !isBest || score === 0;
    root.querySelector('.wc-endbest').textContent = isBest && prev ? 'Old best: ' + prev : 'Your best: ' + Math.max(prev, score);
    ui.end.hidden = false; root.querySelector('.wc-again').focus();
    result = { finished: true, score, best: Math.max(prev, score), isBest: isBest && score > 0 };
    try { if (opts.onScore) opts.onScore(score); } catch (e) {}
  }
  let result = { finished: false };
  function pause() { if (state === 'play' || state === 'count') { state = 'paused'; ui.pause.hidden = false; } }
  function resume() { ui.pause.hidden = true; state = 'count'; countdown = 1.6; }
  function close() {
    cancelAnimationFrame(raf); removeEventListener('resize', size); document.removeEventListener('visibilitychange', onVis); removeEventListener('keydown', onKey); removeEventListener('keyup', onKeyUp);
    root.remove(); root = null; document.body.style.overflow = prevOverflow;
    if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
    try { if (opts.onClose) opts.onClose(result); } catch (e) {}
  }

  // controls: slide anywhere on the play area; arrow keys too
  const aim = e => { const r = cv.getBoundingClientRect(); targetX = e.clientX - r.left; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} aim(e); });
  cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch' || e.pointerType === 'mouse') aim(e); });
  const onKey = e => { if (e.key === 'ArrowLeft') keyDir = -1; else if (e.key === 'ArrowRight') keyDir = 1; else if (e.key === 'Escape') close(); };
  const onKeyUp = e => { if ((e.key === 'ArrowLeft' && keyDir < 0) || (e.key === 'ArrowRight' && keyDir > 0)) keyDir = 0; };
  const onVis = () => { if (document.hidden) pause(); };
  addEventListener('keydown', onKey); addEventListener('keyup', onKeyUp);
  document.addEventListener('visibilitychange', onVis);
  addEventListener('resize', size);
  $('.wc-x').addEventListener('click', close);
  $('.wc-go').addEventListener('click', start);
  $('.wc-again').addEventListener('click', start);
  $('.wc-done').addEventListener('click', close);
  $('.wc-resume').addEventListener('click', resume);

  size(); $('.wc-go').focus();
  cat.onload = draw;
  raf = requestAnimationFrame(t0 => { last = t0; frame(t0); });
}
window.T75WaterCatch = { open };
})();
