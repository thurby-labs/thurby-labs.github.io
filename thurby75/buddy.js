// The Thurby 75 cat buddy.
// A tiny cat who hangs out on top of the app: peeks in from the edges, sits on cards, naps,
// and cheers when you check things off. He never blocks a tap: the overlay ignores touches,
// only his own body takes them, and he only sits where nothing tappable is underneath.
// The app tells him what happened with window 't75' events and window.T75.state() (see index.html).
// Turn him off on the Family tab (stored per phone in localStorage 't75-buddy-off').
(() => {
'use strict';
if (window.__t75buddy) return; window.__t75buddy = true;

const W = 48, H = 54;                      // on-screen size of the cat box (svg viewBox 64 x 72, scale .75)
const OFF = 't75-buddy-off', SIGNK = 't75-buddy-sign', EVEK = 't75-buddy-eve', ASKK = 't75-buddy-ask';
const LOADED = Date.now();
const START = new Date(2026, 11, 7), CPD = [14, 28, 42, 56, 70, 75];
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const VW = () => document.documentElement.clientWidth, VH = () => innerHeight;
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.random() * (b - a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dayKey = () => new Date().toDateString();
const dayNum = () => { const t = new Date(); return Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - START) / 864e5) + 1; };
const appState = () => { try { return (window.T75 && window.T75.state()) || {}; } catch (e) { return {}; } };

/* ---------- art: an original cartoon of the family cat ----------
   fluffy white, caramel cap and back patch, dark brown ears and tail, pale blue eyes, a dark mustache spot */
const INK = '#14213D', FUR = '#FFFFFF', CAR = '#D9A066', DRK = '#4A3228';
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -8 64 72" aria-hidden="true">
<defs><clipPath id="bdHeadClip"><ellipse cx="32" cy="24" rx="16" ry="14"/></clipPath><clipPath id="bdBodyClip"><ellipse cx="32" cy="47" rx="14" ry="13"/></clipPath></defs>
<g class="bd-tail"><path d="M43 57C55 60 63 51 59 40c-1.2-3.4-5.6-2.6-4.8.8C56 48 52 53 44 52z" fill="${DRK}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/></g>
<ellipse cx="32" cy="47" rx="14" ry="13" fill="${FUR}" stroke="${INK}" stroke-width="1.4"/>
<ellipse cx="42" cy="47" rx="6.5" ry="9" fill="${CAR}" clip-path="url(#bdBodyClip)"/>
<path d="M27 38l2.5 3 2.5-3 2.5 3 2.5-3" fill="none" stroke="#D6DCE8" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="26.5" cy="59" rx="4.3" ry="2.7" fill="${FUR}" stroke="${INK}" stroke-width="1.3"/>
<ellipse cx="37.5" cy="59" rx="4.3" ry="2.7" fill="${FUR}" stroke="${INK}" stroke-width="1.3"/>
<path d="M18 17L16.5 2.5 29 11z" fill="${DRK}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M46 17l1.5-14.5L35 11z" fill="${DRK}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M19.6 13.5l-.7-7 5.8 4z M44.4 13.5l.7-7-5.8 4z" fill="#E9A7B3"/>
<ellipse cx="32" cy="24" rx="16" ry="14" fill="${FUR}"/>
<g clip-path="url(#bdHeadClip)"><ellipse cx="32" cy="10" rx="13" ry="7.5" fill="${CAR}"/><ellipse cx="18" cy="12" rx="5" ry="5" fill="${DRK}" opacity=".8"/><ellipse cx="46" cy="12" rx="5" ry="5" fill="${DRK}" opacity=".8"/></g>
<ellipse cx="32" cy="24" rx="16" ry="14" fill="none" stroke="${INK}" stroke-width="1.4"/>
<g class="bd-eyes"><ellipse cx="25" cy="24" rx="3.7" ry="4.1" fill="#A9D4F5" stroke="${INK}" stroke-width="1"/><ellipse cx="39" cy="24" rx="3.7" ry="4.1" fill="#A9D4F5" stroke="${INK}" stroke-width="1"/>
<circle cx="25.3" cy="24.6" r="2" fill="${INK}"/><circle cx="39.3" cy="24.6" r="2" fill="${INK}"/><circle cx="26.3" cy="23" r=".9" fill="#fff"/><circle cx="40.3" cy="23" r=".9" fill="#fff"/></g>
<g display="none" class="bd-shut" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"><path d="M21.5 25q3.5 2.4 7 0M35.5 25q3.5 2.4 7 0"/></g>
<ellipse cx="20.5" cy="29.5" rx="2.6" ry="1.5" fill="#F5A3B5" opacity=".55"/><ellipse cx="43.5" cy="29.5" rx="2.6" ry="1.5" fill="#F5A3B5" opacity=".55"/>
<path d="M30.4 28.2h3.2l-1.6 1.7z" fill="#E79AA6"/>
<path d="M28.8 31.3q3.2-1.9 6.4 0q-1 2.3-3.2 2.3t-3.2-2.3z" fill="#2A1E1A"/>
<path d="M29.6 34.6q1.2 1.1 2.4 0q1.2 1.1 2.4 0" fill="none" stroke="${INK}" stroke-width=".9" stroke-linecap="round"/>
<g stroke="#9AA3B5" stroke-width=".8" stroke-linecap="round"><path d="M23 30l-10-2M23 31.5l-10 1.5M41 30l10-2M41 31.5l10 1.5"/></g>
<g display="none" class="bd-arm"><path d="M41 44q7-5 9-15" fill="none" stroke="${INK}" stroke-width="7.6" stroke-linecap="round"/><path d="M41 44q7-5 9-15" fill="none" stroke="${FUR}" stroke-width="5" stroke-linecap="round"/></g>
<g display="none" class="bd-curl"><path d="M24.5 40.5l-4.5 9.5" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M24.5 40.5l-4.5 9.5" fill="none" stroke="${FUR}" stroke-width="5.4" stroke-linecap="round"/>
<g class="bd-fore"><rect x="12" y="58" width="16" height="2.8" rx="1.2" fill="#B8C0CF" stroke="${INK}" stroke-width=".9"/><rect x="8.6" y="54.4" width="5" height="10" rx="1.6" fill="#2E3648" stroke="${INK}" stroke-width="1"/><rect x="26.4" y="54.4" width="5" height="10" rx="1.6" fill="#2E3648" stroke="${INK}" stroke-width="1"/>
<path d="M20 50v8" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M20 50v8" fill="none" stroke="${FUR}" stroke-width="5.4" stroke-linecap="round"/><path d="M18.3 59.8h3.4" stroke="${INK}" stroke-width=".8" stroke-linecap="round"/></g></g>
<g display="none" class="bd-hat"><path d="M25.5 11.5L32-5l6.5 16.5z" fill="#FFB703" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><path d="M28 5l7 2M29.8 0l4.4 1.3" stroke="#E5484D" stroke-width="1.6" stroke-linecap="round"/><circle cx="32" cy="-5.5" r="2.6" fill="#E5484D" stroke="${INK}" stroke-width="1"/></g>
</svg>`;

const CSS = `
#bd{position:fixed;inset:0;z-index:8;pointer-events:none;overflow:hidden}
#bd[hidden]{display:none}
.bd-cat{position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:auto;cursor:pointer;opacity:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;filter:drop-shadow(0 2px 2px rgba(10,17,32,.18))}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .bd-cat{filter:drop-shadow(0 0 1.5px rgba(255,255,255,.75)) drop-shadow(0 2px 3px rgba(0,0,0,.4))}}
:root[data-theme=dark] .bd-cat{filter:drop-shadow(0 0 1.5px rgba(255,255,255,.75)) drop-shadow(0 2px 3px rgba(0,0,0,.4))}
.bd-pose,.bd-body{width:100%;height:100%}
.bd-body{transform-origin:50% 100%}
.bd-cat svg{display:block;width:100%;height:100%;overflow:visible}
.bd-tail{transform-box:view-box;transform-origin:44px 55px;animation:bdSwish 3.2s ease-in-out infinite}
@keyframes bdSwish{0%,100%{transform:rotate(0)}50%{transform:rotate(-14deg)}}
.bd-eyes{transform-box:view-box;transform-origin:32px 24px;animation:bdBlink 4.6s infinite}
@keyframes bdBlink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.bd-shut,.bd-hat,.bd-arm,.bd-curl{display:none}
.bd-cat.nap .bd-eyes{display:none}.bd-cat.nap .bd-shut{display:inline}
.bd-cat.nap .bd-body{animation:bdBreathe 2.6s ease-in-out infinite}
@keyframes bdBreathe{50%{transform:scale(1.04,.96)}}
.bd-cat.party .bd-hat,.bd-cat.arm .bd-arm{display:inline}
.bd-arm{transform-box:view-box;transform-origin:41px 44px}
.bd-cat.wave .bd-arm{animation:bdWave .35s ease-in-out 6 alternate}
.bd-cat.curl .bd-curl{display:inline}
.bd-fore{transform-box:view-box;transform-origin:20px 50px;transform:rotate(35deg)}
.bd-cat.curl .bd-fore{animation:bdCurl 1.2s ease-in-out infinite}
@keyframes bdCurl{0%,100%{transform:rotate(35deg)}42%,58%{transform:rotate(165deg)}}
.bd-cat.curl .bd-body{animation:bdStrain 1.2s ease-in-out infinite}
@keyframes bdStrain{0%,100%{transform:none}42%,58%{transform:scale(1.03,.97)}}
@keyframes bdWave{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}
.bd-cat.walk .bd-body{animation:bdBob .28s ease-in-out infinite alternate}
@keyframes bdBob{to{transform:translateY(-3px) rotate(3deg)}}
.bd-cat.hop .bd-body{animation:bdHop .5s ease-out 2}
@keyframes bdHop{0%,100%{transform:none}15%{transform:scale(1.08,.9)}45%{transform:translateY(-14px) scale(.95,1.06)}}
.bd-cat.spin .bd-body{transform-origin:50% 60%;animation:bdSpin .7s ease-in-out}
@keyframes bdSpin{to{transform:rotate(360deg)}}
.bd-cat.dance .bd-body{animation:bdDance .32s ease-in-out 7 alternate}
@keyframes bdDance{from{transform:rotate(-14deg)}to{transform:rotate(14deg) translateY(-6px)}}
.bd-bubble,.bd-sign{position:absolute;left:0;top:0;opacity:0;transform:scale(.85);transition:opacity .2s,transform .2s;pointer-events:none}
.bd-bubble{width:max-content;max-width:170px;background:var(--card,#fff);color:var(--ink,#14213D);border:2px solid var(--ink,#14213D);border-radius:14px;padding:5px 10px;font:700 13px/1.25 Inter,system-ui,sans-serif;text-align:center}
.bd-sign{width:max-content;background:#FFB703;color:#14213D;border:2px solid #14213D;border-radius:8px;padding:5px 10px;font:800 15px/1.1 'Bricolage Grotesque',Inter,sans-serif;transform-origin:50% 100%}
.bd-sign::after{content:'';position:absolute;left:var(--sx,50%);top:100%;width:3px;height:24px;margin-left:-1.5px;background:#8A5A3C}
.bd-bubble.on,.bd-sign.on{opacity:1;transform:none}
.bd-ask{position:absolute;left:0;top:0;width:196px;display:none;flex-direction:column;gap:8px;pointer-events:auto;background:var(--card,#fff);color:var(--ink,#14213D);border:2px solid var(--ink,#14213D);border-radius:14px;padding:9px 10px 10px;font:700 14px/1.25 Inter,system-ui,sans-serif;text-align:center;box-shadow:0 6px 18px rgba(10,17,32,.22)}
.bd-ask.on{display:flex}
.bd-ask div{display:flex;gap:6px}
.bd-ask button{flex:1;min-height:40px;border-radius:10px;border:none;font:800 14px Inter,system-ui,sans-serif;background:#FFB703;color:#14213D;cursor:pointer}
.bd-ask button+button{background:var(--soft,#EEF1F7);color:var(--ink,#14213D)}
.bd-z{position:absolute;font:800 13px 'Bricolage Grotesque',Inter,sans-serif;color:var(--sub,#4A5672);animation:bdZ 2s ease-out forwards}
@keyframes bdZ{from{opacity:0;transform:translate(0,0)}25%{opacity:1}to{opacity:0;transform:translate(10px,-22px)}}
.bd-conf{position:absolute;width:6px;height:9px;border-radius:2px;animation:bdFall 1.5s ease-in forwards}
@keyframes bdFall{from{transform:translate(0,0) rotate(0);opacity:1}to{transform:translate(var(--dx),var(--dy)) rotate(540deg);opacity:0}}
`;

/* ---------- words ---------- */
const SAY = {
  move: ['Strong!', 'Nice moves!', 'Move: done!'],
  read: ['Bookworm!', 'Good book?', 'Read to me next time?'],
  fuel: ['Yum! Good fuel.', 'Veggies? Nice.', 'Fuel: done!'],
  any: ['Nice!', 'One down!', 'Purr-fect!', 'Way to go!', 'Look at you go!'],
  sip: ['Slurp!', 'Sip sip!', 'Water break!'],
  tap: ['Mrrp?', 'Purr...', 'Hi!', 'Boop!', 'Meow!', 'Hehe, that tickles.'],
  idle: ['Just checking on you.', 'Need a stretch?', 'I believe in you!', 'Purr...', 'Mrrp.'],
  sleepy: ['Huh? I was napping.', 'Five more minutes...', 'Mrrp? Oh, hi!']
};

// "Drink more water!" joins his idle and tap lines while today's water goal is not met yet.
const thirsty = () => { const st = appState(); return !!st.goal && !st.sick && st.water < st.goal; };
const lines = k => thirsty() ? SAY[k].concat('Drink more water!', 'Drink more water!') : SAY[k];

/* ---------- DOM ---------- */
const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
const ov = document.createElement('div'); ov.id = 'bd'; ov.hidden = true; ov.setAttribute('aria-hidden', 'true');
ov.innerHTML = `<div class="bd-cat"><div class="bd-pose"><div class="bd-body">${SVG}</div></div></div><div class="bd-bubble"></div><div class="bd-sign"></div><div class="bd-ask" role="dialog" aria-label="Play a game?">Want to play a game?<div><button data-buddy="yes">Yes!</button><button data-buddy="no">Not now</button></div></div>`;
document.body.appendChild(ov);
ov.removeAttribute('aria-hidden'); ov.querySelector('.bd-cat').setAttribute('aria-hidden', 'true'); ov.querySelector('.bd-bubble').setAttribute('aria-hidden', 'true'); ov.querySelector('.bd-sign').setAttribute('aria-hidden', 'true');
const askEl = ov.querySelector('.bd-ask');
const cat = ov.querySelector('.bd-cat'), poseEl = ov.querySelector('.bd-pose'), bubble = ov.querySelector('.bd-bubble'), sign = ov.querySelector('.bd-sign');

/* ---------- where he can be ---------- */
const ROT = { sit: '', peekL: 'rotate(90deg)', peekR: 'rotate(-90deg)', hang: 'rotate(180deg)' };
const isPeek = s => s.pose === 'peekL' || s.pose === 'peekR';
const hdrB = () => { const h = document.querySelector('header.top'); return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0; };
const tabT = () => { const t = document.querySelector('nav.tabs'); return t ? t.getBoundingClientRect().top : VH(); };
const cards = () => [...document.querySelectorAll('#view .card')];
function vis(s) { // the box he covers on screen
  if (isPeek(s)) { const cx = s.x + W / 2, cy = s.y + H / 2; return { l: cx - H / 2, r: cx + H / 2, t: cy - W / 2, b: cy + W / 2 }; }
  return { l: s.x, r: s.x + W, t: s.y, b: s.y + H };
}
const BLOCK = 'button,a,input,textarea,select,label,summary,[data-act],[data-buddy],nav,header,[role=button],.timer';
// Empty background he may cover: the page itself and bare card or row backgrounds (no text, icons or controls).
const BARE = '#view,.card,.hab,.row,.daynav,.lib,.week,.cps,.dots,.topin';
let strict = true;
const free = s => rectFree(vis(s));
function rectFree(r) { // true when nothing tappable (and, in strict mode, no content at all) is under this box
  const l = Math.max(r.l, 0) + 4, rr = Math.min(r.r, VW()) - 4, t = r.t + 5, b = r.b - 5;
  if (rr <= l) return true;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const el = document.elementsFromPoint(l + (rr - l) * i / 3, t + (b - t) * j / 3).find(e => !ov.contains(e));
    if (!el || el === document.body || el === document.documentElement) continue;
    if (el.closest(BLOCK)) return false;
    if (strict && !el.matches(BARE)) return false;
  }
  return true;
}
// Reactions may sit over plain text when no empty spot exists (never over anything tappable).
function spot(...fs) { for (const lenient of [false, true]) { strict = !lenient; for (const f of fs) { const s = f(); if (s) { strict = true; return s; } } } strict = true; return null; }
function ledge() { // sitting on top of the tab bar
  const y = tabT() - H + 2, vw = VW(), xs = [vw - W - 14];
  for (let i = 0; i < 7; i++) xs.push(rnd(8, vw - W - 8));
  for (const x of xs) { const s = { x, y, pose: 'sit', kind: 'ledge' }; if (free(s)) return s; }
  return null;
}
function perch() { // sitting on the top edge of a card
  const top = hdrB() + 6, bot = tabT() - 6, cs = cards();
  const idx = cs.map((c, i) => i).filter(i => { const r = cs[i].getBoundingClientRect(); return r.top - H + 8 > top && r.top + 8 < bot && r.width > W * 2; }).sort(() => Math.random() - .5);
  for (const i of idx.slice(0, 5)) {
    const r = cs[i].getBoundingClientRect();
    for (const dx of [r.width - W - 14, 14, rnd(14, r.width - W - 14)]) { const s = { x: r.left + dx, y: r.top - H + 8, pose: 'sit', kind: 'perch', idx: i, dx }; if (free(s)) return s; }
  }
  return null;
}
function peek() { // head poking in from a screen edge
  const side = Math.random() < .5 ? 'L' : 'R', top = hdrB() + 16, bot = tabT() - W - 16;
  if (bot <= top) return null;
  for (let k = 0; k < 6; k++) { const s = { x: side === 'L' ? -21 : VW() - 27, y: rnd(top, bot) - (H - W) / 2, pose: 'peek' + side, kind: 'peek' }; if (free(s)) return s; }
  return null;
}
function hang() { // upside down from the bottom of the header
  const y = hdrB() - 4;
  for (let k = 0; k < 5; k++) { const s = { x: rnd(20, VW() - W - 20), y, pose: 'hang', kind: 'hang' }; if (free(s)) return s; }
  return null;
}
const hiddenOf = s => s.pose === 'peekL' ? { ...s, x: -62 } : s.pose === 'peekR' ? { ...s, x: VW() + 14 } : s.pose === 'hang' ? { ...s, y: s.y - 14 } : { ...s, y: s.y + 6 };

/* ---------- moving ---------- */
let cur = null, gen = 0, busy = false, prio = 0, napping = false, lastTouch = Date.now(), lastChat = 0, pending = null, shownOnce = false;
const tr = s => `translate3d(${Math.round(s.x)}px,${Math.round(s.y)}px,0)`;
function setPos(s, dur, op) {
  cat.style.transition = dur ? `transform ${dur}s ease-in-out, opacity .3s` : 'opacity .3s';
  cat.style.transform = tr(s); if (op != null) cat.style.opacity = op;
}
async function appear(s) {
  const h = hiddenOf(s);
  cat.style.transition = 'none'; poseEl.style.transform = ROT[s.pose];
  cat.style.transform = tr(h); cat.style.opacity = isPeek(s) ? 1 : 0;
  void cat.offsetWidth;
  setPos(s, isPeek(s) ? .6 : .35, 1); cur = s;
  await sleep(620);
}
async function vanish(fast) {
  if (!cur) return;
  const s = cur; cur = null; hideBubble(); hideSign(); hideAsk(); wake(); cat.classList.remove('curl');
  if (isPeek(s)) setPos(hiddenOf(s), fast ? .25 : .5); else cat.style.opacity = 0;
  await sleep(fast ? 300 : 520);
}
async function walkTo(s) {
  const d = Math.min(2.6, Math.max(.6, Math.abs(s.x - cur.x) / 90));
  cat.classList.add('walk'); setPos(s, d, 1); cur = s;
  await sleep(d * 1000); cat.classList.remove('walk');
}
function anim(c, ms) { cat.classList.remove(c); void cat.offsetWidth; cat.classList.add(c); setTimeout(() => cat.classList.remove(c), ms); }

/* ---------- talking ---------- */
let bT, sT;
const loose = r => { strict = false; const ok = rectFree(r); strict = true; return ok; }; // nothing tappable under r
function placeBubble() {
  if (!cur || !bubble.classList.contains('on')) return;
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight, signOn = sign.classList.contains('on'), midY = cur.y + H / 2 - bh / 2;
  let opts;
  if (cur.pose === 'peekL') opts = [[34, midY]];
  else if (cur.pose === 'peekR') opts = [[VW() - 34 - bw, midY]];
  else if (cur.pose === 'hang') opts = [[cur.x + W / 2 - bw / 2, cur.y + H + 6]];
  else opts = [[cur.x + W / 2 - bw / 2, cur.y - bh - 6], [cur.x - bw - 6, cur.y + 4], [cur.x + W + 6, cur.y + 4], [cur.x + W / 2 - bw / 2, cur.y + H + 6]];
  if (signOn) opts = opts.slice(1);
  const fit = ([x, y]) => [Math.max(8, Math.min(VW() - bw - 8, x)), Math.max(hdrB() + 4, Math.min(tabT() - bh - 4, y))];
  const fitted = opts.map(fit), best = fitted.find(([x, y]) => loose({ l: x, t: y, r: x + bw, b: y + bh })) || fitted[0];
  bubble.style.left = best[0] + 'px'; bubble.style.top = best[1] + 'px';
}
function say(text, ms = 3000) { bubble.textContent = text; bubble.classList.add('on'); placeBubble(); lastChat = Date.now(); clearTimeout(bT); bT = setTimeout(hideBubble, ms); }
function hideBubble() { clearTimeout(bT); bubble.classList.remove('on'); }
function placeSign() { // held up on a stick from his raised paw; false when every spot would cover something tappable
  if (!cur) return false;
  const sw = sign.offsetWidth, sh = sign.offsetHeight, paw = cur.x + 37, top = cur.y + 1 - sh;
  if (top < hdrB() + 4) return false;
  for (let left of [paw - sw / 2, paw - sw + 16, paw - 16]) {
    left = Math.max(8, Math.min(VW() - sw - 8, left));
    if (paw < left + 10 || paw > left + sw - 10) continue;
    if (!loose({ l: left, t: top, r: left + sw, b: top + sh + 18 })) continue;
    sign.style.left = left + 'px'; sign.style.top = top + 'px'; sign.style.setProperty('--sx', (paw - left) + 'px');
    return true;
  }
  return false;
}
function showSign(text, ms = 3200) {
  sign.textContent = text;
  if (!placeSign()) { say(text, ms); return; }
  cat.classList.add('arm'); sign.classList.add('on'); clearTimeout(sT); sT = setTimeout(hideSign, ms);
}
function hideSign() { clearTimeout(sT); sign.classList.remove('on'); cat.classList.remove('arm', 'wave'); }
function confetti() {
  if (!cur || RM.matches) return;
  const cx = cur.x + W / 2, cy = cur.y;
  for (let i = 0; i < 16; i++) {
    const c = document.createElement('i'); c.className = 'bd-conf';
    c.style.cssText = `left:${cx}px;top:${cy}px;background:${pick(['#FFB703', '#E5484D', '#2FA84F', '#4C8DFF', '#D9A066'])};--dx:${rnd(-70, 70)}px;--dy:${rnd(40, 120)}px;animation-delay:${rnd(0, .2)}s`;
    ov.appendChild(c); setTimeout(() => c.remove(), 1900);
  }
}
let zT;
function wake() { if (!napping) return; napping = false; cat.classList.remove('nap'); clearInterval(zT); }
function nap() {
  cat.classList.remove('curl'); napping = true; cat.classList.add('nap'); clearInterval(zT);
  zT = setInterval(() => {
    if (!cur || !napping) return;
    const z = document.createElement('span'); z.className = 'bd-z'; z.textContent = 'z';
    z.style.left = (cur.x + W - 6) + 'px'; z.style.top = (cur.y + 2) + 'px'; ov.appendChild(z); setTimeout(() => z.remove(), 2100);
  }, 1100);
}

// He had to get out of the way (scroll, tap nearby, tab change): leave now and come back somewhere else soon.
function stepAway(back) { ++gen; busy = false; prio = 0; vanish(true); schedule(back != null ? back : rnd(2000, 4000)); }

/* ---------- idle life ---------- */
let tick;
function schedule(ms) { clearTimeout(tick); tick = setTimeout(onTick, ms != null ? ms : rnd(9000, 18000)); }
async function onTick() {
  schedule();
  if (ov.hidden || busy || napping) return;
  const st = appState(), h = new Date().getHours();
  if (h >= 19 && h < 22 && st.done < 5 && !st.sick && ls.get(EVEK) !== dayKey()) { ls.set(EVEK, dayKey()); return react('evening'); }
  if (RM.matches) { if (!cur) { const s = spot(ledge, peek); if (s) await appear(s); } return; }
  if (Date.now() - lastTouch > 60000) return goNap();
  roam();
}
async function roam() {
  const g = ++gen, r = Math.random();
  if (cur && cur.kind === 'ledge' && r < .3) { const s = ledge(); if (s) return walkTo(s); }
  const order = r < .4 ? [peek, perch, ledge] : r < .65 ? [perch, peek, ledge] : r < .88 ? [ledge, peek] : [hang, peek];
  const s = spot(...order, peek, ledge);
  if (cur) await vanish(); if (g !== gen) return;
  if (!s) { schedule(rnd(3000, 5000)); return; } // nowhere free right now: try again soon
  await appear(s); if (g !== gen) return;
  if (Date.now() - lastChat > 180000 && Math.random() < .35) say(pick(lines('idle')), 2600);
  if (s.pose === 'sit' && !RM.matches && Math.random() < .22) return curl(g);
  if (s.kind === 'peek') { await sleep(rnd(2400, 4000)); if (g === gen) { await vanish(); schedule(rnd(3000, 6000)); } }
}
// A little workout: single-arm dumbbell curls, counting his reps out loud.
async function curl(g) {
  cat.classList.add('curl');
  const reps = 3 + Math.floor(Math.random() * 3);
  for (let i = 1; i <= reps; i++) { await sleep(i === 1 ? 500 : 1200); if (g !== gen || !cur) return cat.classList.remove('curl'); say(i + (i === reps ? '!' : '...'), 1000); }
  await sleep(700); cat.classList.remove('curl'); if (g !== gen || !cur) return;
  anim('hop', 1000); say(pick(['Feel the burn!', 'Strong paws!', 'Arm day!', 'Phew! Your turn.']), 2400);
}
async function goNap() {
  const g = ++gen;
  const s = cur && cur.pose === 'sit' ? cur : ledge(); if (!s) return;
  if (s !== cur) { if (cur) await vanish(); if (g !== gen) return; await appear(s); if (g !== gen) return; }
  nap();
}

/* ---------- reactions ---------- */
const PRIO = { daydone: 3, workout: 2, greet: 2, evening: 2 };
async function react(kind, text) {
  const P = PRIO[kind] || 1;
  if (busy && P < prio) return;
  if (ov.hidden) { pending = { kind, text, at: Date.now() }; return; }
  const g = ++gen; hideAsk(); busy = true; prio = P; wake(); cat.classList.remove('curl');
  if (!cur || cur.pose !== 'sit') {
    const s = (kind in PRIO ? spot(ledge, perch) : null) || spot(ledge, perch, peek); // sign moments want him sitting
    if (cur) await vanish(true); if (g !== gen) return;
    if (!s) { busy = false; prio = 0; return; }
    await appear(s); if (g !== gen) return;
  }
  const seated = cur.pose === 'sit', st = appState();
  let dur = 2600;
  if (kind === 'daydone') { anim('hop', 1000); seated ? showSign('Day done!') : say('Day done!'); confetti(); dur = 3400; }
  else if (kind === 'workout') { anim('hop', 1000); if (seated) cat.classList.add('arm'); say(text || 'You crushed it!'); }
  else if (kind === 'wave') { if (seated) cat.classList.add('arm', 'wave'); say(text); }
  else if (kind === 'greet' || kind === 'evening') {
    if (kind === 'greet') { say(st.name ? 'Hi, ' + st.name + '!' : 'Hi!', 2400); await sleep(2600); if (g !== gen) return; }
    if (kind === 'evening' || (st.done < 5 && !st.sick && ls.get(SIGNK) !== dayKey())) {
      ls.set(SIGNK, dayKey());
      seated ? showSign('You got this!') : say('You got this!'); dur = 3400;
      if (kind === 'evening') { await sleep(1200); if (g !== gen) return; say('Still time today!', 2400); }
    } else dur = 200;
  }
  else { anim('hop', 1000); say(text); }
  await sleep(dur); if (g !== gen) return;
  busy = false; prio = 0; hideSign();
  schedule();
  if (kind === 'hop' || kind === 'daydone') maybeAsk();
}

/* ---------- "Want to play a game?" ---------- */
// At random after a check-off: at most once a day, not in the first 30 seconds, only when he's sitting.
let aT;
function maybeAsk() {
  if (ov.hidden || busy || !cur || cur.pose !== 'sit' || ls.get(ASKK) === dayKey() || Date.now() - LOADED < 30000) return;
  if (Math.random() > .4) return;
  ls.set(ASKK, dayKey()); ++gen; busy = true; prio = 1;
  askEl.classList.add('on'); placeAsk(); askEl.querySelector('button').focus({ preventScroll: true });
  clearTimeout(aT); aT = setTimeout(() => endAsk(false, true), 10000);
}
function placeAsk() {
  if (!cur || !askEl.classList.contains('on')) return;
  const aw = askEl.offsetWidth, ah = askEl.offsetHeight;
  const opts = [[cur.x + W / 2 - aw / 2, cur.y - ah - 8], [cur.x - aw - 8, cur.y + H - ah], [cur.x + W + 8, cur.y + H - ah], [cur.x + W / 2 - aw / 2, cur.y + H + 8]];
  const fit = ([x, y]) => [Math.max(8, Math.min(VW() - aw - 8, x)), Math.max(hdrB() + 4, Math.min(tabT() - ah - 4, y))];
  const fitted = opts.map(fit), best = fitted.find(([x, y]) => loose({ l: x, t: y, r: x + aw, b: y + ah })) || fitted[0];
  askEl.style.left = best[0] + 'px'; askEl.style.top = best[1] + 'px';
}
function hideAsk() { clearTimeout(aT); askEl.classList.remove('on'); }
function endAsk(yes, timedOut) {
  if (!askEl.classList.contains('on')) return;
  hideAsk(); busy = false; prio = 0;
  if (yes) openGame(); else if (!timedOut) say('Okay! Press and hold me anytime to play.', 3000);
  schedule();
}
askEl.addEventListener('click', e => { const b = e.target.closest('[data-buddy]'); if (b) endAsk(b.dataset.buddy === 'yes'); });

/* ---------- Water Catch (buddy-game.js, loaded the first time someone plays) ---------- */
let gameLoading = false;
function openGame() {
  if (document.getElementById('bdgame') || gameLoading) return;
  ls.set(ASKK, dayKey()); // playing counts as today's invite, so he never asks "Want to play?" right after a game
  const st = appState();
  const go = () => window.T75WaterCatch.open({
    svg: SVG, pid: st.person, name: st.name,
    onScore: score => { try { if (window.T75 && window.T75.gameScore) window.T75.gameScore(score); } catch (e) {} },
    onClose: r => { if (r && r.finished) react('hop', r.isBest ? 'New best! ' + r.score + '!' : pick(['Nice catch!', 'Good game!', 'So much water!']) + ' ' + r.score + ' points.'); }
  });
  if (window.T75WaterCatch) return go();
  gameLoading = true;
  const sc = document.createElement('script'); sc.src = 'buddy-game.js';
  sc.onload = () => { gameLoading = false; go(); };
  sc.onerror = () => { gameLoading = false; say('Oops, the game did not load. Try again?'); };
  document.head.appendChild(sc);
}

/* the app's events: see bud() in index.html */
addEventListener('t75', e => {
  const d = e.detail || {};
  if (d.type === 'log') {
    const a = d.prev || {}, b = d.next || {}, goal = d.goal || 48, steps = d.stepsGoal || 8000;
    if (b.sick) return;
    if (d.after === 5 && d.before < 5) return react('daydone');
    if (b.move && !a.move) return react('hop', pick(SAY.move.concat(SAY.any)));
    if (b.read && !a.read) return react('hop', pick(SAY.read.concat(SAY.any)));
    if (b.fuel && !a.fuel) return react('hop', pick(SAY.fuel.concat(SAY.any)));
    if (b.rest && !a.rest) return react('hop', 'Rest up!');
    const wa = Number(a.water) || 0, wb = Number(b.water) || 0;
    if (wb >= goal && wa < goal) return react('hop', 'Water goal done!');
    if (wb > wa) return react('hop', pick(SAY.sip));
    if ((Number(b.steps) || 0) >= steps && (Number(a.steps) || 0) < steps) return react('hop', '8,000 steps! Wow!');
  }
  else if (d.type === 'workout') react('workout');
  else if (d.type === 'journal') react('wave', pick(['Thanks for writing!', 'Journal: done!']));
  else if (d.type === 'cheer') react('wave', 'Go team!');
});

/* ---------- touching ---------- */
let lp, lpFired = false, taps = [];
cat.addEventListener('pointerdown', e => { e.preventDefault(); lpFired = false; clearTimeout(lp); lp = setTimeout(() => { lpFired = true; longPress(); }, 600); });
cat.addEventListener('pointerup', () => { clearTimeout(lp); if (!lpFired) tapCat(); });
cat.addEventListener('pointerleave', () => clearTimeout(lp));
cat.addEventListener('pointercancel', () => clearTimeout(lp));
cat.addEventListener('contextmenu', e => e.preventDefault());
function tapCat() {
  lastTouch = Date.now();
  if (napping) { wake(); anim('hop', 1000); say(pick(SAY.sleepy)); schedule(); return; }
  const now = Date.now(); taps = taps.filter(t => now - t < 2000); taps.push(now);
  if (taps.length >= 5) { taps = []; anim('dance', 2400); say('Dance party!'); confetti(); return; }
  anim(pick(['hop', 'spin']), 1000); say(pick(lines('tap')), 2200);
}
function longPress() { lastTouch = Date.now(); wake(); hideBubble(); openGame(); }
// a tap near him (but not on him) makes him scoot out of the way. Scrolls don't count: a tap ends in a click, a scroll doesn't.
document.addEventListener('pointerdown', e => { lastTouch = Date.now(); if (napping && !cat.contains(e.target)) wake(); }, true);
document.addEventListener('click', e => {
  if (!cur || cat.contains(e.target) || e.target.closest('[data-buddy]')) return;
  const r = cat.getBoundingClientRect();
  if (Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < 64) stepAway();
}, true);

/* ---------- following the page ---------- */
let raf = 0, scrollEnd;
function follow() {
  raf = 0; if (!cur) return;
  if (cur.kind === 'perch') {
    const c = cards()[cur.idx];
    if (!c) { stepAway(); return; }
    const r = c.getBoundingClientRect(); cur.x = r.left + cur.dx; cur.y = r.top - H + 8;
    if (cur.y < hdrB() - 10 || cur.y + H > tabT() + 10) { stepAway(); return; }
    cat.style.transition = 'opacity .3s'; cat.style.transform = tr(cur);
  } else if (cur.kind === 'ledge') { cur.y = tabT() - H + 2; cat.style.transform = tr(cur); }
  placeBubble(); placeAsk(); if (sign.classList.contains('on') && !placeSign()) hideSign();
  clearTimeout(scrollEnd);
  scrollEnd = setTimeout(() => { strict = false; const ok = !cur || free(cur); strict = true; if (!ok) stepAway(rnd(1200, 2500)); }, 300);
}
const later = () => { if (!raf) raf = requestAnimationFrame(follow); };
addEventListener('scroll', later, { passive: true });
addEventListener('resize', later);
addEventListener('hashchange', () => { if (cur && cur.kind === 'perch') stepAway(rnd(1200, 2500)); });
const view = document.getElementById('view');
if (view) new MutationObserver(later).observe(view, { childList: true, subtree: true });

/* ---------- when to hide ---------- */
function shouldHide() {
  if (ls.get(OFF) === '1') return true;
  const g = document.getElementById('gate'); if (g && getComputedStyle(g).display !== 'none') return true;
  if (document.getElementById('timer') || document.getElementById('bdgame')) return true;
  if (!appState().person) return true;
  const a = document.activeElement;
  if (a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['button', 'checkbox', 'radio'].includes(a.type)))) return true;
  return false;
}
function poll() {
  const h = shouldHide();
  if (h !== ov.hidden) {
    ov.hidden = h;
    if (h) { ++gen; busy = false; prio = 0; wake(); cat.classList.remove('curl'); cur = null; cat.style.opacity = 0; hideBubble(); hideSign(); }
    else {
      if (pending && Date.now() - pending.at < 8000) { const p = pending; pending = null; react(p.kind, p.text); }
      else if (!shownOnce) { shownOnce = true; pending = null; setTimeout(() => react('greet'), 900); }
      else { pending = null; schedule(rnd(1500, 4000)); }
    }
  }
  cat.classList.toggle('party', CPD.includes(dayNum()));
}
setInterval(poll, 400); poll();
document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(tick); else if (!ov.hidden) schedule(3000); });

/* ---------- the on/off switch on the Family tab ---------- */
document.addEventListener('click', e => {
  if (e.target.closest('[data-buddy=play]')) { openGame(); return; } // Play button on the Family tab's Water Catch board
  const b = e.target.closest('[data-buddy=toggle]'); if (!b) return;
  const off = ls.get(OFF) !== '1';
  ls.set(OFF, off ? '1' : '0'); b.setAttribute('aria-pressed', String(!off));
  if (!off) shownOnce = false;
  poll();
});
})();
