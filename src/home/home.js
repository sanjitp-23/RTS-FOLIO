// Home: the gate first, then Earth alone. Scrolling brings the headline forward and
// walks him over the horizon; scrolling back undoes it. Once he stands there, Earth keeps turning.
import { createWords } from './words.js';
import { createGate } from '../gate/gate.js';
import { OPEN, ARRIVE } from './times.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const DONE = ARRIVE + 4;
const PACE = 1.85; // story seconds per second when R replays it
const FASTEST = 4.6; // and the most a quick flick can ask for
const FOLLOW = 7; // how closely the story follows the scrolling
const TAIL = 0.94; // the part of the scroll that is used; the rest is a short rest at the end
const DRIFT = 0.15; // Earth's own turn, radians per second: once in about 42 seconds
const ARRIVAL = 2100; // Earth settles into place as the gate opens
const PATIENCE = 20000;

export async function setupHome() {
  const home = document.querySelector('.home');
  if (!home) return;
  const root = document.documentElement;
  const track = document.querySelector('.home-track');
  const stage = home.querySelector('.home-stage');
  const globe = home.querySelector('.home-globe'); // its box is Earth's place; home.css decides it
  const status = home.querySelector('.home-status');
  const words = createWords(home);
  const cameBack = root.classList.contains('returning');
  const gate = createGate();
  const weak = (navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;
  history.scrollRestoration = 'manual'; // a refresh starts from the top

  // Without a scroll to follow, the page is simply the finished picture.
  const flat = () => still.matches || root.classList.contains('flat');
  const length = () => track.offsetHeight - home.offsetHeight;
  const asked = () => (flat() ? DONE : OPEN + Math.max(0, Math.min(1, scrollY / (length() * TAIL))) * (ARRIVE - OPEN));

  let time = cameBack || still.matches ? DONE : OPEN;
  let clock = 0; // seconds on the page, for everything that moves by itself
  let settled = time === DONE ? 1 : 0; // eases to 1 once he has arrived
  let drift = settled * 0.293; // the turn Earth has in the still picture
  let paused = false;
  let playing = false; // the R key is replaying the walk
  let arrived = time === DONE;
  let marks = { appears: 5, headTop: innerHeight * 0.14 }; // close guess until the 3D is ready
  let size;
  let scene;
  let spin;
  let frame = 0;
  let last = 0;

  function measure() {
    const width = home.clientWidth;
    const height = home.clientHeight;
    const box = globe.getBoundingClientRect();
    const wide = width >= 1100;
    size = { width, height, globe: { diameter: box.width, crown: box.top - home.getBoundingClientRect().top }, wide, phone: width <= 480, side: width > height && (!wide || height < 650) };
  }
  function resize() {
    if (!home.clientWidth || !home.clientHeight) return;
    measure();
    if (scene) marks = scene.resize(size);
    else marks.headTop = size.globe.crown - size.globe.diameter * (size.wide ? 0.296 : 0.325);
    words.resize(size, marks);
    if (scene) draw();
    else words.update(time);
    wake();
  }

  const draw = () => {
    words.update(time);
    scene.draw({ time, clock, drift, settled, spin: spin.turn, words: words.boxes, lower: words.rock, still: still.matches });
  };
  function follow(step) {
    const goal = asked();
    const most = (playing ? PACE : FASTEST) * step;
    const way = (goal - time) * (1 - Math.exp(-FOLLOW * step));
    time += Math.max(-most, Math.min(most, way));
    if (Math.abs(goal - time) < 0.002) time = goal;
    const there = time > ARRIVE - 0.02;
    if (there) playing = false;
    if (there !== arrived) {
      arrived = there;
      if (arrived) status.textContent = 'Raghav has arrived. Drag Earth or use the arrow keys to turn it.';
    }
    // Earth starts turning gently after he arrives and comes to rest when you scroll back.
    settled += ((arrived ? 1 : 0) - settled) * (1 - Math.exp(-(arrived ? 1.4 : 5) * step));
    if (!paused) drift += DRIFT * settled * step;
  }
  function tick(now) {
    frame = 0;
    if (document.hidden) return;
    if (weak && last && now - last < 31) { frame = requestAnimationFrame(tick); return; }
    const step = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    const moving = spin.update(step);
    if (still.matches) time = DONE;
    else {
      follow(step);
      if (!paused) clock += step;
    }
    draw();
    if (!still.matches || moving) frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (frame || !scene || document.hidden) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }

  function enter() {
    const fresh = !home.classList.contains('ready');
    home.classList.add('ready');
    if (fresh && !still.matches) stage.animate([{ scale: 1.7, translate: '0 16svh' }, { scale: 1, translate: '0 0' }], { duration: ARRIVAL, easing: 'cubic-bezier(.2, .7, .2, 1)' });
    gate.leave();
  }
  // No 3D, or not in time: the still picture and the full headline, with nothing to scroll.
  function flatten() {
    root.classList.add('flat');
    time = DONE;
    settled = 1;
    drift = 0.293;
    resize();
  }

  // Plays the walk by itself; any scrolling by hand takes over again.
  function play() {
    playing = true;
    scrollTo({ top: length() });
    wake();
  }
  for (const type of ['wheel', 'touchmove']) addEventListener(type, () => { playing = false; }, { passive: true });

  await Promise.allSettled([document.fonts.load('900 100px Allo', 'Microbiology'), document.fonts.load('400 20px "DM Mono"'), document.fonts.load('italic 400 100px "Instrument Serif"')]);
  gate.reached(0.12);
  // Coming back from another page: the finished picture at once.
  if (cameBack) {
    scrollTo(0, length());
    home.classList.add('ready');
  }
  resize();
  new ResizeObserver(resize).observe(home);

  // The bacteria go first: building Earth at the same moment would hold them up.
  const parts = Promise.all([import('./scene.js'), import('./spin.js')]);
  parts.catch(() => {});
  await gate.growing;
  const late = setTimeout(() => { flatten(); enter(); }, PATIENCE);
  try {
    const [{ createScene, STEPS }, { createSpin }] = await parts;
    let steps = 0;
    const made = await createScene({ weak, phone: size.phone, wide: size.wide, step: () => gate.reached(0.2 + (0.8 * ++steps) / STEPS) });
    const { canvas } = made;
    spin = createSpin(canvas, { grab: made.grab, changed: wake, still: () => still.matches, scrolls: () => !flat() });
    made.resize(size);
    await made.prepare();
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'Raghav standing on Earth. Drag or use the arrow keys to turn Earth. Space pauses, R replays, Home resets.');
    canvas.addEventListener('keydown', keys);
    canvas.addEventListener('webglcontextlost', (e) => {
      // The still picture underneath takes over.
      e.preventDefault();
      cancelAnimationFrame(frame);
      scene = null;
      stage.classList.remove('live');
      canvas.remove();
      flatten();
    });
    stage.append(canvas);
    scene = made;
    // One unseen picture of him standing and blinking, so nothing is drawn for the first time while scrolling.
    words.update(ARRIVE);
    scene.draw({ time: ARRIVE, clock: 2.95, drift: 0, settled: 1, spin: spin.turn, words: words.boxes, lower: words.rock, still: false });
    resize();
    stage.classList.add('live');
    if (import.meta.env.DEV) window.homeScene = { scene, spin, draw, state: () => ({ time, clock, drift, settled, paused, playing, marks, size }) };
  } catch (error) {
    console.warn('Showing the still picture of Earth.', error);
    flatten();
  }
  clearTimeout(late);
  await gate.entered(still.matches);
  enter();

  function keys(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const turns = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    if (turns[e.key]) spin.nudge(...turns[e.key]);
    else if (e.key === 'Home') spin.reset();
    else if (e.key === ' ') {
      if (still.matches) return;
      paused = !paused;
      status.textContent = paused ? 'Paused.' : 'Playing.';
      wake();
    } else if (e.key.toLowerCase() === 'r') {
      if (flat()) return;
      time = OPEN;
      paused = false;
      spin.reset();
      status.textContent = 'Starting again.';
      play();
    } else return;
    e.preventDefault();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else wake();
  });
  still.addEventListener('change', () => {
    if (still.matches) time = DONE;
    if (scene) draw();
    wake();
  });
}
