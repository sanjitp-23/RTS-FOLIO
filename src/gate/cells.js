// The living culture of the gate: how the bacteria grow, swim, flee and are swept away. It
// normally runs in a worker, so it stays smooth while the page is busy building Earth.
import { createInk, KINDS, DISC } from './ink.js';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const pop = (v) => { const t = clamp01(v) - 1; return 1 + 2.2 * t ** 3 + 1.2 * t ** 2; };

const SHARES = [34, 26, 22, 18]; // cream, blue, green, sand
const MOST = 1600;
const OPENING = 1.5; // seconds

// started() is called once the first bacteria are on screen, opened() once the last have left.
export function createCells(canvas, { width, height, ratio, area, bigger, still }, started = () => {}, opened = () => {}) {
  const ink = createInk(canvas, MOST + 8);
  const shapes = ['rod', 'rod', 'rod', 'pair', 'grapes', 'grapes', 'spiral'];
  const bag = SHARES.flatMap((share, i) => Array(share).fill(i));
  const any = (list) => list[Math.floor(Math.random() * list.length)];

  const middle = { x: width / 2, y: height / 2, r: 0, push: 2600 };
  const door = { x: width / 2, y: height / 2 }; // where it opens
  const mouse = { x: 0, y: 0, r: 0, want: 0, push: 5200, soft: true };
  let drops = [];
  let progress = 0;
  let reach = 200; // the clear zone once everything is loaded
  let cells = [];
  let opening = -1;
  let clock = 0;
  let last = 0;
  let frame = 0;
  const next = globalThis.requestAnimationFrame?.bind(globalThis) ?? ((go) => setTimeout(() => go(performance.now()), 16));

  function sow() {
    // Colonies start at a few points and spread until they cover the plate.
    const seeds = Array.from({ length: 9 }, () => [Math.random() * width, Math.random() * height]);
    const far = Math.hypot(width, height) * 0.36;
    cells = Array.from({ length: Math.min(MOST, Math.round((width * height) / area)) }, (_, i) => {
      const [x, y] = [Math.random() * (width + 80) - 40, Math.random() * (height + 80) - 40];
      const resistant = i % 15 === 0;
      const near = Math.min(...seeds.map(([a, b]) => Math.hypot(a - x, b - y))) / far;
      const depth = resistant ? 0.8 + Math.random() * 0.2 : Math.random();
      return {
        x, y, vx: 0, vy: 0, turn: Math.random() * TAU, spin: 0, resistant, depth,
        picture: (resistant ? SHARES.length : any(bag)) * KINDS.length + KINDS.indexOf(resistant ? any(['rod', 'rod', 'pair']) : any(shapes)),
        size: (resistant ? 0.5 : mix(0.2, 0.44, depth)) * bigger * (0.9 + Math.random() * 0.2),
        speed: bigger * mix(8, 30, Math.random()) * mix(0.5, 1, depth), born: still ? -9 : near * 1.3 + Math.random() * 0.2,
        phase: Math.random() * TAU, tail: resistant ? 2 : depth > 0.72 && Math.random() < 0.3 ? 1 : 0,
      };
    }).sort((a, b) => a.depth - b.depth);
  }

  function push(cell, zone, step) {
    if (zone.r < 1 || (cell.resistant && zone.soft)) return;
    const [dx, dy] = [cell.x - zone.x, cell.y - zone.y];
    const away = Math.hypot(dx, dy) || 1;
    if (away > zone.r) return;
    const force = (0.12 + (zone.r - away) / zone.r) * zone.push * step;
    cell.vx += (dx / away) * force;
    cell.vy += (dy / away) * force;
    // It turns to swim away.
    const side = Math.sin(Math.atan2(dy, dx) - cell.turn);
    cell.turn += side * Math.min(1, 9 * step);
  }

  function move(step) {
    clock += step;
    middle.r += (reach * mix(0.8, 1, progress) - middle.r) * (1 - Math.exp(-5 * step));
    mouse.r += (mouse.want - mouse.r) * (1 - Math.exp(-9 * step));
    for (const drop of drops) {
      drop.age += step;
      drop.r = drop.reach * pop(drop.age / 0.7) * (1 - smooth((drop.age - 5) / 0.8));
    }
    drops = drops.filter((drop) => drop.age < 5.8);
    const burst = opening >= 0 ? hole() : 0;
    if (burst) drops = drops.filter((drop) => Math.hypot(drop.x - door.x, drop.y - door.y) > burst + 14);
    for (const cell of cells) {
      if (clock < cell.born) continue;
      cell.spin += ((Math.random() - 0.5) * 16 - cell.spin * 2) * step;
      cell.turn += cell.spin * step;
      const ease = 1 - Math.exp(-3.2 * step);
      cell.vx += (Math.cos(cell.turn) * cell.speed - cell.vx) * ease;
      cell.vy += (Math.sin(cell.turn) * cell.speed - cell.vy) * ease;
      push(cell, middle, step);
      push(cell, mouse, step);
      for (const drop of drops) push(cell, drop, step);
      cell.x += cell.vx * step;
      cell.y += cell.vy * step;
      if (opening >= 0) {
        // Swept along by the edge of the opening.
        const [dx, dy] = [cell.x - door.x, cell.y - door.y];
        const away = Math.hypot(dx, dy) || 1;
        const edge = burst + 14 + cell.phase * 26;
        if (away < edge) { cell.x = door.x + (dx / away) * edge; cell.y = door.y + (dy / away) * edge; cell.turn += step * (cell.phase - 3) * 1.6; }
        continue;
      }
      if (cell.x < -45) cell.x = width + 40; else if (cell.x > width + 45) cell.x = -40;
      if (cell.y < -45) cell.y = height + 40; else if (cell.y > height + 45) cell.y = -40;
    }
  }

  const farthest = () => Math.hypot(Math.max(door.x, width - door.x), Math.max(door.y, height - door.y)) + 60;
  function hole() {
    const t = clamp01(opening / OPENING);
    return farthest() * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
  }

  function draw() {
    const burst = opening >= 0 ? hole() : 0;
    const grow = 1 + 1.9 * (burst / farthest()); // the camera rushes through them
    let count = 0;
    const add = (...values) => { ink.numbers.set(values, count * 8); count++; };
    for (const cell of cells) {
      if (clock < cell.born) continue;
      const size = cell.size * grow * (still ? 1 : pop((clock - cell.born) / 0.45));
      add(cell.x, cell.y, size, cell.turn + Math.sin(clock * 7 + cell.phase) * 0.07, cell.picture, mix(0.34, 1, cell.depth), cell.phase, cell.tail);
    }
    // Antibiotic discs dropped by the visitor.
    for (const { x, y, age } of drops) add(x, y, 0.3 * Math.max(0, pop(age / 0.3) * (1 - smooth((age - 5) / 0.8))), 0, DISC, 1, 0, 0);
    ink.draw({ width, height, ratio, clock, count, door: [door.x, door.y, burst || -9, burst ? 0.85 * (1 - opening / OPENING) : 0] });
  }

  function tick(now) {
    const step = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (opening >= 0) opening += step;
    move(step);
    draw();
    if (clock > 0.15 && started) { started(); started = null; }
    frame = opening > OPENING ? 0 : next(tick);
    if (!frame) opened();
  }

  if (!ink) return null;
  sow();
  if (still) started(); else frame = next(tick);

  return {
    // Where the text and disc are, and how much room they need.
    centre(at) {
      Object.assign(middle, { x: at.x, y: at.y });
      Object.assign(door, at.door);
      reach = at.reach;
      if (middle.r) return;
      // At first, nothing sits on the words.
      middle.r = reach * 0.8;
      for (const cell of cells) {
        const [dx, dy] = [cell.x - at.x, cell.y - at.y];
        const away = Math.hypot(dx, dy) || 1;
        if (away < reach) { cell.x = at.x + (dx / away) * (reach + away * 0.3); cell.y = at.y + (dy / away) * (reach + away * 0.3); }
      }
      if (still) draw();
    },
    progress(part) { progress = part; },
    pointer({ x, y, r }) {
      if (r && mouse.r < 1) mouse.r = 1;
      if (r) Object.assign(mouse, { x, y });
      mouse.want = r;
    },
    drop({ x, y, reach: size }) { drops = [...drops.slice(-6), { x, y, reach: size, r: 0, age: 0, push: 5200, soft: true }]; },
    open() { mouse.want = 0; opening = 0; if (!frame && !still) frame = next(tick); },
    resize(to) {
      const [wide, tall] = [to.width / width, to.height / height];
      ({ width, height, ratio } = to);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      for (const cell of cells) { cell.x *= wide; cell.y *= tall; }
      if (still) draw();
    },
  };
}
export const OPENS_IN = OPENING * 1000;
