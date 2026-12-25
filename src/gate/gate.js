// The gate to Home: a living culture that spreads while the page loads. The visitor's cursor
// or finger is the antibiotic; only the resistant cells stay. The disc in the middle opens it.
import { createCells, OPENS_IN } from './cells.js';

const WAIT = 9000; // with nobody touching anything, it opens by itself

export function createGate() {
  const root = document.documentElement;
  const gate = document.querySelector('.gate');
  const canvas = gate.querySelector('.gate-cells');
  const middle = gate.querySelector('.gate-middle');
  const disc = gate.querySelector('.gate-disc');
  const count = gate.querySelector('.gate-count');
  const ring = gate.querySelector('.gate-ring');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Coming from another page of this site, the gate opens without asking. A refresh always asks.
  const fresh = performance.getEntriesByType('navigation')[0]?.type === 'reload' || !document.referrer.startsWith(location.origin);
  const fastest = 1 / (fresh ? 1500 : 700);
  const others = [...document.body.children].filter((el) => el !== gate && el.tagName !== 'SCRIPT');
  const shown = root.classList.contains('loading');
  let goal = 0;
  let part = 0;
  let speed = 0;
  let last = performance.now();
  let ready = false;
  let left = false;
  let enter;
  let opened;
  const through = new Promise((go) => { opened = go; });
  const entered = new Promise((go) => { enter = go; });

  let started;
  const growing = new Promise((go) => { started = go; });
  let send = () => {};
  let worker;
  if (shown) {
    for (const el of others) el.inert = true;
    start();
    setTimeout(started, 2500);
  } else started();

  function sizes() {
    const [width, height] = [gate.clientWidth, gate.clientHeight];
    return { width, height, ratio: Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (width * height))) };
  }
  function start() {
    // On big screens the bacteria are bigger, not smaller and fewer.
    const bigger = Math.max(1, Math.min(2, Math.sqrt((innerWidth * innerHeight) / 1.2e6)));
    const size = { ...sizes(), bigger, area: (innerWidth < 700 ? 740 : 820) * bigger ** 2, still: calm };
    canvas.width = Math.round(size.width * size.ratio);
    canvas.height = Math.round(size.height * size.ratio);
    try {
      if (calm || !canvas.transferControlToOffscreen) throw 0;
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => { if (data === 'opened') return opened(); if (data === 'plain') plain(); started(); };
      const off = canvas.transferControlToOffscreen();
      worker.postMessage(['start', { ...size, canvas: off }], [off]);
      send = (name, value) => worker.postMessage([name, value]);
    } catch {
      const cells = createCells(canvas, size, () => started(), opened);
      if (cells) send = (name, value) => cells[name](value);
      else plain();
    }
    place();
    document.fonts.ready.then(place);
  }
  // Without graphics there are no bacteria: the disc simply opens and the gate fades.
  function plain() { gate.classList.add('plain'); started(); setTimeout(opened, 0); }
  function place() {
    if (left) return;
    const box = middle.getBoundingClientRect();
    const at = disc.getBoundingClientRect();
    // The clear zone is a circle around the text block; the opening starts from the same point.
    const corner = Math.hypot(Math.min(box.width, at.width * 2.3) / 2, box.height / 2);
    send('centre', { x: box.left + box.width / 2, y: box.top + box.height / 2, door: { x: at.left + at.width / 2, y: at.top + at.height / 2 }, reach: Math.min(corner + 46, Math.max(innerWidth, innerHeight) * 0.46) });
  }
  const resize = () => { send('resize', sizes()); place(); };
  if (shown) addEventListener('resize', resize);

  /* Playing */
  let lastMove = performance.now();
  let travelled = 0;
  let from;
  const touched = () => { lastMove = performance.now(); };
  const learned = () => gate.classList.add('learned'); // the second line of the hint
  gate.addEventListener('pointermove', (e) => {
    touched();
    if (from) travelled += Math.hypot(e.clientX - from[0], e.clientY - from[1]);
    from = [e.clientX, e.clientY];
    send('pointer', { x: e.clientX, y: e.clientY, r: e.pointerType === 'touch' ? 92 : 118 * Math.max(1, innerWidth / 1600) });
    if (travelled > 700) learned();
  });
  gate.addEventListener('pointerdown', (e) => {
    touched();
    from = [e.clientX, e.clientY];
    if (e.target.closest('.gate-disc')) return;
    send('drop', { x: e.clientX, y: e.clientY, reach: innerWidth < 700 ? 88 : 135 });
    setTimeout(learned, 700);
  });
  const lift = (e) => { if (e.type === 'pointerleave' || e.pointerType === 'touch') send('pointer', { x: 0, y: 0, r: 0 }); };
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) gate.addEventListener(type, lift);
  gate.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });

  /* Entering: the disc, a scroll, or the keyboard */
  const go = () => { if (ready) enter(); };
  disc.addEventListener('click', go);
  const wheel = (e) => { if (e.deltaY > 0) go(); };
  const key = (e) => { if (['Enter', ' ', 'ArrowDown', 'PageDown'].includes(e.key) && ready) { e.preventDefault(); go(); } };
  addEventListener('wheel', wheel, { passive: true });
  addEventListener('keydown', key);

  function show() {
    const now = performance.now();
    // The ring speeds up and slows down gently, however unevenly the parts arrive.
    const step = Math.min(100, now - last);
    last = now;
    speed += (Math.min(fastest, (goal - part) / 160) - speed) * (1 - Math.exp(-step / 110));
    part = Math.min(goal, part + speed * step);
    if (goal === 1 && part > 0.996) part = 1;
    const percent = Math.round(part * 100);
    if (!ready) {
      count.textContent = percent;
      ring.setAttribute('aria-valuenow', percent);
      ring.style.setProperty('--part', part);
      send('progress', part);
    }
    if (part < 1) return;
    if (!ready) {
      ready = true;
      lastMove = now;
      gate.classList.add('open-me');
      disc.disabled = false;
      if (!fresh) setTimeout(enter, 250);
    } else if (document.hidden) lastMove = now;
    else if (now - lastMove > WAIT) enter();
  }
  // With every frame, and by a timer in a hidden tab, so a page opened in a background tab still finishes.
  const timer = setInterval(() => { if (document.hidden) show(); }, 100);
  let turn = requestAnimationFrame(function next() { show(); turn = requestAnimationFrame(next); });

  return {
    // Resolves when the bacteria are growing, so the heavy work of Home can wait for them.
    growing,
    reached(value) { goal = Math.max(goal, Math.min(1, value)); },
    // Resolves once everything is loaded and the visitor goes in.
    entered(atOnce) {
      goal = 1;
      if (atOnce || !shown) enter();
      return entered;
    },
    async leave() {
      if (left) return;
      left = true;
      clearInterval(timer);
      cancelAnimationFrame(turn);
      clearTimeout(window.loadingGuard);
      removeEventListener('wheel', wheel);
      removeEventListener('keydown', key);
      removeEventListener('resize', resize);
      if (shown && !calm) {
        gate.classList.add('leaving');
        send('open');
        // The page starts to scroll only when Earth is in view.
        await new Promise((done) => setTimeout(done, OPENS_IN * 0.62));
      }
      root.classList.remove('loading');
      for (const el of others) el.inert = false;
      // Gone only once the opening is past the edges, which takes longer on a busy computer.
      if (shown && !calm) await Promise.all([new Promise((done) => setTimeout(done, OPENS_IN * 0.4)), Promise.race([through, new Promise((done) => setTimeout(done, 4000))])]);
      worker?.terminate();
      gate.remove();
    },
  };
}
