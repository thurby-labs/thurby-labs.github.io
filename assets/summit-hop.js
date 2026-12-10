/* Summit Hop — a tiny climbing mini game for the Thurby Labs home page. */
(() => {
  'use strict';

  const GREEN = '#52F400', WHITE = '#F2F7F2', BG = '#0A0A0A';
  const FONT = '"Press Start 2P", ui-monospace, monospace';
  const W = 360;                 // world width (height follows the screen's shape)
  const PW = 22, PH = 26;        // player size
  const GRAVITY = 1500, JUMP = -720, SUPER = -1150, RUN = 290;
  const BEST_KEY = 'summitHopBest';

  const overlay = document.getElementById('sh-overlay');
  const canvas = document.getElementById('sh-canvas');
  const playBtn = document.getElementById('sh-play');
  const closeBtn = document.getElementById('sh-close');
  if (!overlay || !canvas || !playBtn) return;
  const ctx = canvas.getContext('2d');
  const isTouch = matchMedia('(pointer: coarse)').matches;

  let H = 540, scale = 1;
  let state = 'title';           // title | play | over
  let raf = 0, last = 0, overAt = 0, deathMsg = '';
  let p, ledges, topY, camY, camStart, fogY, score, best = loadBest(), newBest = false;
  let puffs = [], flakes = [];
  const keys = { left: false, right: false };
  const pointers = new Map();

  function loadBest() { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch (e) { return 0; } }
  function saveBest() { try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* private mode */ } }
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- setup ---------- */
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    scale = canvas.width / W;
    H = canvas.height / scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function reset() {
    p = { x: W / 2 - PW / 2, y: -PH, vx: 0, vy: 0, face: 1, squash: 0 };
    ledges = [{ x: W / 2 - 60, y: 0, w: 120, h: 12, type: 'rock', vx: 0, broken: false, spring: false, start: true }];
    topY = 0;
    camStart = camY = -H * 0.82;
    fogY = camY + H + 160;
    score = 0; newBest = false; puffs = [];
    fillLedges();
    if (!flakes.length) for (let i = 0; i < 38; i++) flakes.push({ x: rand(0, W), y: rand(0, 1000), s: rand(0.5, 1.6), d: rand(8, 22) });
  }

  function difficulty(y) { return Math.min(1, (-y / 10) / 1500); }  // 0 at base, 1 at 1500m

  function fillLedges() {
    while (topY > camY - 80) {
      const d = difficulty(topY);
      const y = topY - (50 + d * 70 + rand(0, 30));     // gap never exceeds a normal jump
      const w = Math.round(70 - d * 24);
      const hM = -y / 10;
      const prev = ledges[ledges.length - 1];
      let type = 'rock';
      const r = Math.random();
      if (hM > 40 && r < 0.12 + d * 0.22) type = 'move';
      else if (hM > 90 && r < 0.26 + d * 0.22 && prev.type !== 'crumble') type = 'crumble';
      ledges.push({
        x: rand(0, W - w), y, w, h: 10, type, broken: false, fall: 0,
        vx: type === 'move' ? (Math.random() < 0.5 ? -1 : 1) * (45 + d * 75) : 0,
        spring: type !== 'crumble' && hM > 25 && Math.random() < 0.07,
      });
      topY = y;
    }
  }

  /* ---------- game flow ---------- */
  function start() {
    if (state === 'play') return;
    if (state === 'over' && performance.now() - overAt < 650) return;  // avoid accidental instant retry
    reset();
    p.vy = JUMP;
    state = 'play';
  }

  function die(msg) {
    state = 'over'; deathMsg = msg; overAt = performance.now();
    if (score > best) { best = score; newBest = true; saveBest(); }
  }

  function update(dt) {
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) || touchDir();
    p.vx += (dir * RUN - p.vx) * Math.min(1, dt * 12);
    if (dir) p.face = dir;
    p.x += p.vx * dt;
    if (p.x < -PW) p.x = W; else if (p.x > W) p.x = -PW;   // wrap around the screen edges

    const prevBottom = p.y + PH;
    p.vy += GRAVITY * dt;
    p.y += p.vy * dt;
    const bottom = p.y + PH;
    if (p.vy > 0) {
      for (const l of ledges) {
        if (l.broken || prevBottom > l.y || bottom < l.y) continue;
        if (p.x + PW - 4 < l.x || p.x + 4 > l.x + l.w) continue;
        p.y = l.y - PH;
        const onFlask = l.spring && Math.abs(p.x + PW / 2 - (l.x + l.w / 2)) < 16;
        p.vy = onFlask ? SUPER : JUMP;
        p.squash = 1;
        puff(p.x + PW / 2, l.y, onFlask ? GREEN : WHITE, onFlask ? 14 : 5);
        if (l.type === 'crumble') { l.broken = true; puff(l.x + l.w / 2, l.y + 4, '#777', 8); }
        break;
      }
    }
    p.squash = Math.max(0, p.squash - dt * 5);

    for (const l of ledges) {
      if (l.vx) {
        l.x += l.vx * dt;
        if (l.x < 0) { l.x = 0; l.vx *= -1; } else if (l.x + l.w > W) { l.x = W - l.w; l.vx *= -1; }
      }
      if (l.broken) { l.fall += dt; l.y += 260 * dt; }
    }

    // camera only moves up
    const target = p.y - H * 0.4;
    if (target < camY) {
      const dy = camY - target;
      camY = target;
      for (const f of flakes) f.y += dy * 0.35;
    }
    ledges = ledges.filter(l => l.y < camY + H + 80 && !(l.broken && l.fall > 1.2));
    fillLedges();

    score = Math.max(score, Math.floor(-(p.y + PH) / 10));

    // the lab fog keeps rising and never sits far below the screen
    fogY -= (22 + Math.min(85, score * 0.06)) * dt;
    fogY = Math.min(fogY, camY + H + 50);

    for (const q of puffs) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 400 * dt; q.t -= dt; }
    puffs = puffs.filter(q => q.t > 0);

    if (p.y + PH * 0.55 > fogY) die('FOGGED IN!');
    else if (p.y > camY + H + 20) die('YOU FELL!');
  }

  function puff(x, y, color, n) {
    for (let i = 0; i < n; i++) puffs.push({ x, y, vx: rand(-90, 90), vy: rand(-160, -40), t: rand(0.25, 0.5), c: color });
  }

  /* ---------- drawing ---------- */
  function text(s, x, y, size, color, align = 'center') {
    ctx.font = `${size}px ${FONT}`;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  function drawBackground(t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    // snow drifting past as you climb
    ctx.fillStyle = 'rgba(242,247,242,0.35)';
    for (const f of flakes) {
      f.y += f.d * 0.016; f.x += Math.sin((t / 1000) + f.d) * 0.15;
      if (f.y > H) { f.y -= H + 10; f.x = rand(0, W); }
      ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s > 1.1 ? 2 : 1, f.s > 1.1 ? 2 : 1);
    }
    // distant ranges that sink away as you climb
    const climbed = camStart - camY;
    drawRange(H * 0.62 + climbed * 0.12, '#151515', '#2b2b2b', [0, 70, 140, 210, 290, 360], [60, 110, 75, 120, 70, 95]);
    drawRange(H * 0.75 + climbed * 0.25, '#1b1b1b', '#3a3a3a', [-20, 60, 150, 240, 330, 400], [80, 130, 100, 150, 95, 120]);
    // altitude markers every 100m
    const firstM = Math.ceil((-(camY + H)) / 1000) * 100;
    for (let m = Math.max(100, firstM); m * 10 < -camY + 50; m += 100) {
      const sy = -m * 10 - camY;
      ctx.fillStyle = 'rgba(82,244,0,0.28)';
      for (let x = 0; x < W; x += 12) ctx.fillRect(x, Math.round(sy), 6, 1);
      text(m + 'M', W - 6, sy - 8, 7, 'rgba(82,244,0,0.55)', 'right');
    }
  }

  function drawRange(baseY, fill, cap, xs, hs) {
    if (baseY - 160 > H) return;
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(-40, H + 10); ctx.lineTo(-40, baseY);
    for (let i = 0; i < xs.length; i++) {
      const mid = i < xs.length - 1 ? (xs[i] + xs[i + 1]) / 2 : xs[i] + 40;
      ctx.lineTo(xs[i], baseY - hs[i]); ctx.lineTo(mid, baseY - hs[i] * 0.35);
    }
    ctx.lineTo(W + 40, baseY); ctx.lineTo(W + 40, H + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = cap;
    for (let i = 0; i < xs.length; i++) {
      const px = xs[i], py = baseY - hs[i];
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 14, py + 18); ctx.lineTo(px + 4, py + 14);
      ctx.lineTo(px - 4, py + 20); ctx.lineTo(px - 14, py + 18); ctx.closePath(); ctx.fill();
    }
  }

  function drawLedges() {
    for (const l of ledges) {
      const x = Math.round(l.x), y = Math.round(l.y - camY);
      if (y < -20 || y > H + 20) continue;
      ctx.globalAlpha = l.broken ? Math.max(0, 1 - l.fall / 1.2) : 1;
      if (l.type === 'rock') {
        ctx.fillStyle = WHITE; ctx.fillRect(x, y, l.w, l.h);
        ctx.fillStyle = '#9aa39a'; ctx.fillRect(x + 2, y + l.h - 3, l.w - 4, 3);
        ctx.fillStyle = GREEN; ctx.fillRect(x, y, l.w, 2);
      } else if (l.type === 'move') {
        ctx.fillStyle = GREEN; ctx.fillRect(x, y, l.w, l.h);
        ctx.fillStyle = BG;
        for (let i = 4; i < l.w - 4; i += 10) ctx.fillRect(x + i, y + 3, 4, 4);
      } else {
        ctx.fillStyle = '#6d6d6d'; ctx.fillRect(x, y, l.w, l.h);
        ctx.fillStyle = BG;
        ctx.fillRect(x + Math.round(l.w * 0.3), y, 2, l.h - 3);
        ctx.fillRect(x + Math.round(l.w * 0.65), y + 3, 2, l.h - 3);
      }
      if (l.spring) drawFlask(x + l.w / 2 - 5, y - 12);
      ctx.globalAlpha = 1;
    }
  }

  function drawFlask(x, y) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = WHITE; ctx.fillRect(x + 3, y, 4, 4);
    ctx.fillStyle = GREEN; ctx.fillRect(x + 1, y + 4, 8, 3); ctx.fillRect(x, y + 7, 10, 5);
    ctx.fillStyle = BG; ctx.fillRect(x + 3, y + 8, 2, 2);
  }

  // 11x13 pixel climber: G=jacket/beanie, W=white, S=face, K=eyes, D=boots
  const SPRITE = [
    '.....W.....',
    '....GGG....',
    '...GGGGG...',
    '...SSSSS...',
    '...SKSKS...',
    '...SSSSS...',
    '..WGGGGGG..',
    '..WGGGGGGG.',
    '..WGGGGG.S.',
    '..WGGGGG...',
    '...DD.DD...',
    '...DD.DD...',
    '..DDD.DDD..',
  ];
  const COLORS = { G: GREEN, W: WHITE, S: '#F0C9A0', K: BG, D: '#8a8a8a' };

  function drawPlayer() {
    const sx = 2, sy = 2 * (1 - p.squash * 0.25);
    const ox = Math.round(p.x), oy = Math.round(p.y - camY + (2 * 13 - sy * 13));
    for (let r = 0; r < SPRITE.length; r++) {
      const row = SPRITE[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[p.face < 0 ? row.length - 1 - c : c];
        if (ch === '.') continue;
        ctx.fillStyle = COLORS[ch];
        ctx.fillRect(ox + c * sx, oy + r * sy, sx, Math.ceil(sy));
      }
    }
  }

  function drawFog(t) {
    const fy = fogY - camY;
    if (fy > H + 30) return;
    const g = ctx.createLinearGradient(0, fy - 24, 0, fy + 90);
    g.addColorStop(0, 'rgba(82,244,0,0)');
    g.addColorStop(0.3, 'rgba(82,244,0,0.35)');
    g.addColorStop(1, 'rgba(82,244,0,0.6)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, H + 1);
    for (let x = 0; x <= W; x += 12) ctx.lineTo(x, fy + Math.sin(x / 26 + t / 380) * 6);
    ctx.lineTo(W, H + 1); ctx.closePath(); ctx.fill();
  }

  function panel(y, h) {
    ctx.fillStyle = 'rgba(10,10,10,0.86)'; ctx.fillRect(24, y, W - 48, h);
    ctx.fillStyle = GREEN;
    ctx.fillRect(24, y, W - 48, 3); ctx.fillRect(24, y + h - 3, W - 48, 3);
    ctx.fillRect(24, y, 3, h); ctx.fillRect(W - 27, y, 3, h);
  }

  function blink(t) { return Math.floor(t / 450) % 2 === 0; }

  function draw(t) {
    drawBackground(t);
    drawLedges();
    for (const q of puffs) { ctx.fillStyle = q.c; ctx.fillRect(Math.round(q.x), Math.round(q.y - camY), 3, 3); }
    drawPlayer();
    drawFog(t);

    if (state !== 'title') {
      text(score + 'M', 10, 18, 12, WHITE, 'left');
      text('BEST ' + Math.max(best, score), W - 10, 18, 8, GREEN, 'right');
    }

    const cy = H * 0.36;
    if (state === 'title') {
      panel(cy - 90, 190);
      text('SUMMIT', W / 2, cy - 58, 22, WHITE);
      text('HOP', W / 2, cy - 28, 22, GREEN);
      text('Climb high. Outrun the fog.', W / 2, cy + 6, 7, WHITE);
      text(isTouch ? 'Slide or hold left / right' : '← →  or  A D  to steer', W / 2, cy + 30, 7, '#9aa39a');
      text('Green flasks = big jump', W / 2, cy + 48, 7, '#9aa39a');
      if (blink(t)) text(isTouch ? 'TAP TO START' : 'PRESS SPACE', W / 2, cy + 78, 10, GREEN);
      if (best) text('BEST ' + best + 'M', W / 2, cy + 120, 8, GREEN);
    } else if (state === 'over') {
      panel(cy - 70, 160);
      text(deathMsg, W / 2, cy - 40, 14, WHITE);
      text(score + 'M', W / 2, cy - 6, 22, GREEN);
      text(newBest ? 'NEW BEST!' : 'BEST ' + best + 'M', W / 2, cy + 24, 8, newBest ? WHITE : '#9aa39a');
      if (performance.now() - overAt > 650 && blink(t)) text(isTouch ? 'TAP TO CLIMB AGAIN' : 'SPACE TO CLIMB AGAIN', W / 2, cy + 58, 8, GREEN);
    }
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (t - last) / 1000 || 0);
    last = t;
    if (state === 'play') update(dt);
    draw(t);
  }

  /* ---------- input ---------- */
  /* Touch steering: hold a side of the screen, or slide. A finger that has not moved
     steers toward its half of the screen. Once it slides, the direction of the slide
     wins, joystick-style: an anchor trails the finger by up to DRAG px, so reversing
     a slide flips direction within a few px wherever the finger is on screen. */
  const DRAG = 18, DEAD = 6;   // CSS px
  function touchDir() {
    let d = 0;
    for (const t of pointers.values()) d = t.dir;   // most recent finger wins
    return d;
  }
  function pointerX(e) { return e.clientX - canvas.getBoundingClientRect().left; }
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (state !== 'play') start();
    if (state !== 'play') return;               // still on the title / game-over screen
    const x = pointerX(e);
    const side = x < canvas.getBoundingClientRect().width / 2 ? -1 : 1;
    pointers.set(e.pointerId, { downX: x, anchor: x, slid: false, dir: side });
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener('pointermove', e => {
    const t = pointers.get(e.pointerId);
    if (!t) return;
    const x = pointerX(e);
    let dx = x - t.anchor;
    if (dx > DRAG) { t.anchor = x - DRAG; dx = DRAG; } else if (dx < -DRAG) { t.anchor = x + DRAG; dx = -DRAG; }
    if (!t.slid && Math.abs(x - t.downX) > DEAD) t.slid = true;
    if (t.slid) t.dir = dx > DEAD ? 1 : dx < -DEAD ? -1 : 0;
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => canvas.addEventListener(n, e => pointers.delete(e.pointerId)));
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], GO = ['Space', 'Enter', 'ArrowUp', 'KeyW'];
  window.addEventListener('keydown', e => {
    if (overlay.hidden) return;
    if (e.code === 'Escape') { close(); return; }
    if (document.activeElement === closeBtn && (e.code === 'Enter' || e.code === 'Space')) return;
    if (LEFT.includes(e.code)) keys.left = true;
    else if (RIGHT.includes(e.code)) keys.right = true;
    else if (!GO.includes(e.code)) return;
    e.preventDefault();
    if (state !== 'play' && !e.repeat) start();
  });
  window.addEventListener('keyup', e => {
    if (LEFT.includes(e.code)) keys.left = false;
    if (RIGHT.includes(e.code)) keys.right = false;
  });
  window.addEventListener('blur', () => { keys.left = keys.right = false; pointers.clear(); });

  /* ---------- open / close ---------- */
  function open() {
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    resize();
    state = 'title';
    reset();
    canvas.focus({ preventScroll: true });
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  function close() {
    overlay.hidden = true;
    document.body.style.overflow = '';
    cancelAnimationFrame(raf);
    keys.left = keys.right = false; pointers.clear();
    state = 'title';
    playBtn.focus({ preventScroll: true });
  }

  playBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  overlay.addEventListener('pointerdown', e => { if (e.target === overlay) close(); });
  window.addEventListener('resize', () => {
    if (overlay.hidden) return;
    const oldH = H;
    resize();
    if (state !== 'play') { reset(); } else { camY += (oldH - H) * 0.4; }
  });
  if (document.fonts && document.fonts.load) document.fonts.load(`12px ${FONT}`).catch(() => {});
})();
