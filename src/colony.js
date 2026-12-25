// The culture behind the Experience page: a streak of bacteria that grows as the page is read, a
// colony for every role, and the loop that draws the streak. Distances are in page pixels.
import { sheet, KINDS } from './gate/ink.js';

const TAU = Math.PI * 2;
const [CREAM, BLUE, GREEN, SAND, CORAL] = [0, 1, 2, 3, 4];
const [ROD, PAIR, GRAPES] = [0, 1, 2];
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const smooth = (t) => t * t * (3 - 2 * t);

// The same numbers every time, so a colony keeps its form when the window changes size.
function dice(seed) {
  let n = seed;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Six ways colonies really grow. put(x, y, angle, look) adds a cell unless another is in the way.
const FORMS = {
  // A smooth, round colony.
  round(put, R, d) {
    for (let r = 0; r <= R; r += d) {
      const n = Math.max(1, Math.floor((TAU * r) / d));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + r;
        if (r < R * (0.93 + 0.07 * Math.sin(a * 5 + 1))) put(Math.cos(a) * r, Math.sin(a) * r, a + 1.3, { colour: r > R * 0.8 ? CREAM : SAND, kind: ROD });
      }
    }
  },
  // Tuberculosis grows in winding cords of slender rods; its stain is red.
  cords(put, R, d, random) {
    for (let rope = 0; rope < 14; rope++) {
      let turn = (rope / 14) * TAU + random() * 0.4;
      const [bend, phase] = [0.13 + random() * 0.12, random() * TAU];
      let [x, y] = [Math.cos(turn) * d, Math.sin(turn) * d];
      for (let i = 0; i < (R / d) * 1.5; i++) {
        turn += Math.sin(i * 0.42 + phase) * bend * 2.4;
        if (Math.hypot(x, y) > R * 0.88) turn += Math.sin(Math.atan2(-y, -x) - turn) * 0.5;
        x += Math.cos(turn) * d;
        y += Math.sin(turn) * d;
        for (const side of [-0.5, 0.5]) put(x - Math.sin(turn) * d * side * 0.8, y + Math.cos(turn) * d * side * 0.8, turn, { colour: CORAL, kind: ROD, slim: 0.55, near: 0.5 });
      }
    }
  },
  // Many kinds reaching outwards: a community.
  branches(put, R, d, random) {
    const colours = [GREEN, BLUE, CREAM, SAND];
    for (let r = 0; r < R * 0.17; r += d) for (let i = 0, n = Math.max(1, Math.floor((TAU * r) / d)); i < n; i++) put(Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, i, { colour: colours[i % 4], kind: GRAPES });
    const grow = (x, y, turn, length, colour, depth) => {
      const fork = 3 + Math.floor(random() * 2);
      for (let i = 0; i * d < length; i++) {
        turn += (random() - 0.5) * 0.34;
        x += Math.cos(turn) * d;
        y += Math.sin(turn) * d;
        if (Math.hypot(x, y) > R) return;
        const last = (i + 1) * d >= length;
        put(x, y, turn, { colour, kind: last ? GRAPES : i % 4 === 2 ? PAIR : ROD, near: 0.8 });
        if (depth < 3 && i && i % fork === 0) {
          const side = (i / fork) % 2 ? 1 : -1;
          grow(x, y, turn + side * (0.62 + random() * 0.3), (length - i * d) * 0.62, colour, depth + 1);
        }
      }
    };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2 + random() * 0.2;
      grow(Math.cos(a) * R * 0.14, Math.sin(a) * R * 0.14, a, R * (0.76 + random() * 0.14), colours[i % 4], 0);
    }
  },
  // Swarming bacteria spread, rest and spread again: a bull's-eye.
  rings(put, R, d) {
    for (const [from, to, colour] of [[0, 0.24, CREAM], [0.42, 0.6, BLUE], [0.78, 1, BLUE]]) {
      for (let r = R * from; r <= R * to; r += d) {
        const n = Math.max(1, Math.floor((TAU * r) / d));
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r * 0.7; put(Math.cos(a) * r, Math.sin(a) * r, a, { colour, kind: i % 5 ? ROD : PAIR }); }
      }
    }
  },
  // A colony that turns as it spreads.
  spiral(put, R, d) {
    for (let r = 0; r < R * 0.2; r += d) for (let i = 0, n = Math.max(1, Math.floor((TAU * r) / d)); i < n; i++) put(Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, (i / n) * TAU + 1.6, { colour: SAND, kind: ROD });
    for (let arm = 0; arm < 4; arm++) {
      for (let t = 0; t < 1; t += d / R / 2.6) {
        const r = mix(0.2, 1, t) * R;
        const a = (arm / 4) * TAU + t * 3.3;
        const wide = t > 0.9 ? 1 : t > 0.35 ? 3 : 2;
        for (let k = 0; k < wide; k++) put(Math.cos(a) * (r - k * d), Math.sin(a) * (r - k * d), a + 1.05, { colour: k === 1 ? CREAM : SAND, kind: ROD, near: 0.82 });
      }
    }
  },
  // Open at the edge: this one is not finished.
  open(put, R, d, random) {
    for (let r = 0; r <= R * 0.5; r += d) for (let i = 0, n = Math.max(1, Math.floor((TAU * r) / d)); i < n; i++) put(Math.cos((i / n) * TAU + r) * r, Math.sin((i / n) * TAU + r) * r, (i / n) * TAU + r, { colour: r > R * 0.36 ? CREAM : GREEN, kind: i % 3 ? ROD : PAIR });
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      const reach = mix(0.66, 1, random()) * R;
      const phase = random() * TAU;
      for (let r = R * 0.5; r < reach; r += d) { const b = a + Math.sin(r / 34 + phase) * 0.09; put(Math.cos(b) * r, Math.sin(b) * r, b, { colour: i % 3 ? GREEN : CREAM, kind: ROD, near: 0.86 }); }
    }
  },
};
const LEADER = { round: SAND, cords: CORAL, branches: GREEN, rings: BLUE, spiral: SAND, open: GREEN };

function cell(x, y, look, random) {
  return {
    x, y, fromX: x, fromY: y, angle: look.angle, kind: look.kind ?? ROD, colour: look.colour, slim: look.slim ?? 1, size: look.size ?? 1,
    wait: look.wait ?? 0, phase: random() * TAU, life: 0, ox: 0, oy: 0, vx: 0, vy: 0,
  };
}

function colonyCells(form, R, d, seed) {
  const random = dice(seed);
  const cells = [];
  FORMS[form]((x, y, angle, { near = 0.9, ...look }) => {
    const gap = (d * near) ** 2;
    if (cells.some((c) => (c.x - x) ** 2 + (c.y - y) ** 2 < gap)) return;
    cells.push(cell(x, y, { ...look, angle }, random));
  }, R, d, random);
  // The middle grows first, and every cell splits off from its nearest elder.
  const age = new Map(cells.map((c) => [c, Math.hypot(c.x, c.y) + random() * d * 2.4]));
  cells.sort((a, b) => age.get(a) - age.get(b));
  cells.forEach((c, i) => {
    let best = Infinity;
    for (let j = 0; j < i; j++) {
      const far = (cells[j].x - c.x) ** 2 + (cells[j].y - c.y) ** 2;
      if (far < best) { best = far; c.fromX = cells[j].x; c.fromY = cells[j].y; }
    }
    c.wait = i / cells.length;
  });
  return cells;
}

export function createCulture(canvas) {
  const pen = canvas.getContext('2d');
  if (!pen) return null;
  const pictures = sheet();
  const tile = pictures.width / 8;
  const pointer = { x: 0, y: 0, on: false };
  const loop = { x: 0, y: 0, lean: 0, sway: 0, heat: 1, lift: 0 };
  let colonies = [];
  let streak = [];
  let swimmers = [];
  let crowd = [];
  let field = null;
  let ripples = [];
  let clock = 0;
  let unit = 1; // page pixels per drawing unit of the bacteria
  let route = () => 0;
  let ends = { first: 0, last: 0 };
  let view = { top: 0, height: 0, scale: 1, width: 0 };

  // plate: where the first zigzag goes. stops: one per colony. paths: which x to follow, by y.
  // field: the end of the page, where loose bacteria swim around the words.
  function build({ width, plate, stops, paths, field: end }) {
    const small = width < 700;
    const d = small ? 13 : 16;
    unit = d / 72;
    const old = colonies;
    colonies = stops.map((stop, i) => {
      const cells = colonyCells(stop.form, stop.R, d, 71 + i * 13);
      const grown = old[i]?.shown ?? 0;
      return { ...stop, cells, shown: grown, want: grown, hold: 0, stir: 0, stirred: 0 };
    });

    // Where the streak is at each height: from one place to the next, with the hand's own wobble.
    const reach = plate.width * 0.42;
    route = (y) => {
      let i = 0;
      while (i < paths.length - 2 && y > paths[i + 1].y) i++;
      const [a, b] = [paths[i], paths[i + 1]];
      const base = mix(a.x, b.x, smooth(clamp((y - a.y) / (b.y - a.y || 1))));
      if (y < plate.y + plate.height) {
        // Side to side across the plate, a little wider each time, as in the laboratory.
        const t = clamp((y - plate.y) / plate.height);
        const wave = Math.asin(Math.sin(t * TAU * 3.25 + 0.6)) / (Math.PI / 2);
        return base + wave * reach * mix(0.55, 1, Math.sin(t * Math.PI)) * clamp((1 - t) * 5);
      }
      const calm = clamp((y - plate.y - plate.height) / 90);
      return base + (Math.sin(y / 31) * (small ? 4 : 13) + Math.sin(y / 73) * (small ? 3 : 12)) * calm;
    };
    ends = { first: plate.y, last: stops.at(-1).y };

    const random = dice(7);
    streak = [];
    let [px, py, walked, next] = [route(ends.first), ends.first, 0, 0];
    for (let y = ends.first; y < ends.last; y += 0.5) {
      const x = route(y);
      walked += Math.hypot(x - px, y - py);
      if (walked >= next) {
        next = walked + d * 1.12;
        const angle = Math.atan2(y - py, x - px);
        const ahead = stops.find((s) => s.y > y) ?? stops.at(-1);
        const inside = stops.some((s) => Math.hypot(s.x - x, s.y - y) < s.R * 0.62);
        const nearness = clamp(1 - (ahead.y - y) / 420);
        const colour = () => (random() < nearness * 0.85 ? LEADER[ahead.form] : random() < 0.62 ? CREAM : [BLUE, GREEN, SAND][Math.floor(random() * 3)]);
        if (!inside) {
          const add = (side, wait) => {
            const c = cell(x - Math.sin(angle) * side * d + (random() - 0.5) * 5, y + Math.cos(angle) * side * d + (random() - 0.5) * 5, { angle: angle + (random() - 0.5) * 0.9, kind: random() < 0.72 ? ROD : random() < 0.6 ? PAIR : GRAPES, colour: colour(), wait, size: 0.82 + random() * 0.2 }, random);
            c.fromX = x; c.fromY = y; c.head = y;
            streak.push(c);
          };
          // The line first; its neighbours grow in behind the loop.
          add(0, 0);
          const plateau = y < plate.y + plate.height;
          for (const side of [-1, 1]) {
            if (random() < (plateau ? 0.5 : 0.7)) add(side * 0.95, 40 + random() * 130);
            if (!small && !plateau && random() < 0.26) add(side * 1.85, 170 + random() * 260);
          }
        }
      }
      [px, py] = [x, y];
    }
    streak.sort((a, b) => a.y - b.y);
    swimmers = [];
    field = end;
    crowd = Array.from({ length: Math.round(clamp((end.width * end.height) / 15000, 22, 90)) }, (_, i) => {
      const resists = i % 9 === 0;
      let [x, y] = [0, 0];
      for (let tries = 0; tries < 20; tries++) {
        [x, y] = [end.x + random() * end.width, end.y + random() * end.height];
        const { text } = end;
        if (x < text.x - 46 || x > text.x + text.width + 46 || y < text.y - 40 || y > text.y + text.height + 40) break;
      }
      const c = cell(x, y, { angle: random() * TAU, kind: [ROD, ROD, PAIR, GRAPES][i % 4], colour: resists ? CORAL : [GREEN, CREAM, BLUE, SAND, GREEN][i % 5], size: 0.95 + random() * 0.25, wait: random() }, random);
      return { ...c, speed: 14 + random() * 22, bend: (random() - 0.5) * 1.4, resists };
    });
  }

  // They keep clear of the words and of the cursor; the red ones do not mind the cursor.
  function roam(step) {
    const last = colonies.at(-1);
    if (!field || view.top + view.height < field.y - field.height * 0.2) return;
    const { x: left, y: top, width, height, text } = field;
    const room = Math.min(46, width * 0.05);
    for (const c of crowd) {
      c.life += ((last.shown > c.wait ? 1 : 0) - c.life) * (step ? 1 - Math.exp(-3 * step) : 1);
      if (step) {
        c.angle += Math.sin(clock * 0.9 + c.phase) * c.bend * step;
        c.x += Math.cos(c.angle) * c.speed * step;
        c.y += Math.sin(c.angle) * c.speed * step;
        const [dx, dy] = [(c.x - text.x - text.width / 2) / (text.width / 2 + room), (c.y - text.y - text.height / 2) / (text.height / 2 + room)];
        const out = Math.max(Math.abs(dx), Math.abs(dy));
        const face = (turn, rate) => { c.angle += Math.sin(turn - c.angle) * rate * step; };
        if (out < 1) { // away from the words, along the shorter way
          const side = Math.abs(dx) > Math.abs(dy);
          c[side ? 'x' : 'y'] += (Math.sign(side ? dx : dy) || 1) * 70 * step;
          face(side ? (dx > 0 ? 0 : Math.PI) : (dy > 0 ? 1 : -1) * Math.PI / 2, 4);
        }
        const middle = Math.atan2(top + height / 2 - c.y, left + width / 2 - c.x);
        if (c.x < left + 20 || c.x > left + width - 20 || c.y < top + 10 || c.y > top + height - 16) face(middle, 5);
        if (pointer.on && !c.resists) push(c, c.x, c.y, 130, 3600, step);
        const slow = Math.exp(-3 * step);
        c.vx *= slow; c.vy *= slow;
        c.x += c.vx * step; c.y += c.vy * step;
      }
      if (c.life > 0.02) stamp(c, c.x, c.y, c.angle + (step ? Math.sin(clock * 8 + c.phase) * 0.13 : 0), c.life * c.size, 1);
    }
  }

  function push(c, x, y, reach, force, step) {
    const [dx, dy] = [x + c.ox - pointer.x, y + c.oy - pointer.y];
    const away = Math.hypot(dx, dy) || 1;
    if (away > reach) return;
    const power = (force * (1 - away / reach) * step) / away;
    c.vx += dx * power;
    c.vy += dy * power;
  }

  // One cell: grow towards its place, shy away from the cursor, then draw.
  function live(c, baseX, baseY, wanted, step, stir) {
    if (step) c.life += (wanted - c.life) * (1 - Math.exp(-(wanted ? 6.5 : 9) * step));
    else c.life = wanted;
    if (c.life < 0.02) return;
    const x = baseX + mix(c.fromX, c.x, c.life);
    const y = baseY + mix(c.fromY, c.y, c.life);
    if (step) {
      if (pointer.on) push(c, x, y, 92, 3400, step);
      c.vx += -c.ox * 58 * step;
      c.vy += -c.oy * 58 * step;
      const slow = Math.exp(-7 * step);
      c.vx *= slow; c.vy *= slow;
      c.ox += c.vx * step; c.oy += c.vy * step;
    }
    const pop = c.life * (1 + 0.5 * Math.sin(c.life * Math.PI) * (wanted ? 0.7 : 0));
    const sway = step ? 1 + stir * 3 : 0;
    stamp(c, x + c.ox + Math.sin(clock * 1.7 + c.phase) * 0.7 * sway, y + c.oy + Math.cos(clock * 1.4 + c.phase) * 0.7 * sway, c.angle + Math.sin(clock * (3 + stir * 6) + c.phase) * 0.07 * sway + (c.vx - c.vy) * 0.002, pop * c.size * (1 + stir * 0.07), 1);
  }

  function stamp(c, x, y, angle, grown, alpha) {
    const top = y - view.top;
    if (top < -30 || top > view.height + 30) return;
    const scale = unit * grown * view.scale;
    const [cos, sin] = [Math.cos(angle) * scale, Math.sin(angle) * scale];
    pen.setTransform(cos, sin, -sin * c.slim, cos * c.slim, x * view.scale, top * view.scale);
    if (alpha !== 1) pen.globalAlpha = alpha;
    const picture = c.colour * KINDS.length + c.kind;
    pen.drawImage(pictures, (picture % 8) * tile, Math.floor(picture / 8) * tile, tile, tile, -52, -52, 104, 104);
    if (alpha !== 1) pen.globalAlpha = 1;
  }

  // The last colony never stops: cells at its edge divide and swim off.
  function wander(step) {
    const colony = colonies.at(-1);
    if (colony && colony.shown > 0.98 && !colony.hold && swimmers.length < 26 && Math.random() < step * 5) {
      const from = colony.cells[Math.floor(colony.cells.length * (0.72 + Math.random() * 0.28))];
      const turn = Math.atan2(from.y, from.x) + (Math.random() - 0.5);
      swimmers.push({ ...from, x: colony.x + from.x, y: colony.y + from.y, angle: turn, age: 0, bend: (Math.random() - 0.5) * 1.6, speed: 22 + Math.random() * 26 });
    }
    swimmers = swimmers.filter((s) => s.age < 5.5);
    for (const s of swimmers) {
      s.age += step;
      s.angle += Math.sin(clock * 1.3 + s.phase) * s.bend * step;
      s.x += Math.cos(s.angle) * s.speed * step;
      s.y += Math.sin(s.angle) * s.speed * step;
      stamp(s, s.x, s.y, s.angle + Math.sin(clock * 9 + s.phase) * 0.16, Math.min(1, s.age * 2.5), clamp((5.5 - s.age) / 1.6));
    }
  }

  // A wire loop in a metal handle. It is flamed red before use and cools as it touches the plate.
  function drawLoop() {
    const { x, y, lean, heat, lift } = loop;
    if (lift >= 1) return;
    const small = view.width < 700;
    const size = small ? 0.78 : 1.12;
    const end = small ? 230 : 330;
    const s = size * view.scale;
    const angle = lean + Math.sin(clock * 2.1) * 0.015 + loop.sway;
    pen.setTransform(Math.cos(angle) * s, Math.sin(angle) * s, -Math.sin(angle) * s, Math.cos(angle) * s, (x + Math.cos(angle) * lift * 260) * view.scale, (y - view.top + Math.sin(angle) * lift * 260) * view.scale);
    pen.globalAlpha = clamp((1 - lift) * 2);
    pen.lineCap = pen.lineJoin = 'round';
    const hot = (from, to) => `rgb(${from.map((v, i) => Math.round(mix(v, to[i], heat))).join(' ')})`;
    const wire = () => { pen.beginPath(); pen.arc(0, 0, 12, 0, TAU); pen.moveTo(12, 0); for (let i = 0; i <= 9; i++) pen.lineTo(14 + i * 2.4, i % 2 ? 2 : -2); pen.lineTo(92, 0); };
    if (heat > 0.02) { pen.lineWidth = 16; pen.strokeStyle = `rgb(240 84 63 / ${0.2 * heat})`; wire(); pen.stroke(); }
    pen.lineWidth = 7; pen.strokeStyle = '#050505'; wire(); pen.stroke();
    pen.lineWidth = 3; pen.strokeStyle = hot([223, 229, 226], [255, 128, 72]); wire(); pen.stroke();
    const bar = (from, to, thick, colour) => { pen.beginPath(); pen.moveTo(from, 0); pen.lineTo(to, 0); pen.lineWidth = thick; pen.strokeStyle = colour; pen.stroke(); };
    bar(94, end, 17, '#050505');
    bar(94, 122, 11, '#9aa39f');
    bar(126, end, 13, '#f1f3ed');
    pen.lineCap = 'butt';
    for (let i = 0; i < 7; i++) bar(134 + i * 7, 137 + i * 7, 13, '#07100e');
    pen.beginPath(); pen.moveTo(196, -3); pen.lineTo(end, -3); pen.lineWidth = 2; pen.strokeStyle = '#ffffff'; pen.stroke();
    pen.globalAlpha = 1;
  }

  // step 0 draws the finished picture, for visitors who turn motion off.
  function draw(step, head) {
    clock += step;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    const [from, to] = [view.top - 40, view.top + view.height + 40];
    let [low, high] = [0, streak.length];
    while (low < high) { const middle = (low + high) >> 1; if (streak[middle].y < from) low = middle + 1; else high = middle; }
    for (let i = low; i < streak.length && streak[i].y < to; i++) live(streak[i], 0, 0, head > streak[i].head + streak[i].wait ? 1 : 0, step, 0);
    for (const colony of colonies) {
      if (step) {
        colony.hold = Math.max(0, colony.hold - step);
        const wanted = colony.hold ? 0 : colony.want;
        colony.shown += clamp(wanted - colony.shown, -2.4 * step, 1.05 * step);
        colony.stir += (colony.stirred - colony.stir) * (1 - Math.exp(-6 * step));
      } else colony.shown = 1;
      if (colony.y + colony.R < from || colony.y - colony.R > to) continue;
      for (const c of colony.cells) live(c, colony.x, colony.y, c.wait < colony.shown ? 1 : 0, step, colony.stir);
    }
    roam(step);
    if (!step) return;
    wander(step);
    ripples = ripples.filter((r) => (r.age += step) < 0.9);
    for (const { x, y, age, size } of ripples) {
      pen.setTransform(view.scale, 0, 0, view.scale, x * view.scale, (y - view.top) * view.scale);
      pen.beginPath(); pen.arc(0, 0, size * (1 - (1 - age / 0.9) ** 3), 0, TAU);
      pen.lineWidth = 1.5; pen.strokeStyle = `rgb(241 243 237 / ${0.6 * (1 - age / 0.9)})`; pen.stroke();
    }
    drawLoop();
  }

  return {
    build, draw, loop, pointer,
    at: (y) => route(y),
    get ends() { return ends; },
    get colonies() { return colonies; },
    ripple(x, y, size = 46) { ripples = [...ripples.slice(-4), { x, y, size, age: 0 }]; },
    // Everything already grown is there at once, for a visitor who comes back.
    settle(head) {
      for (const c of streak) c.life = head > c.head + c.wait ? 1 : 0;
      for (const colony of colonies) { colony.shown = colony.want; for (const c of colony.cells) c.life = c.wait < colony.shown ? 1 : 0; }
    },
    scatter(x, y) {
      for (const colony of colonies) {
        if (Math.hypot(colony.x - x, colony.y - y) > colony.R * 1.08) continue;
        colony.hold = 0.34;
        for (const c of colony.cells) {
          const [dx, dy] = [colony.x + c.x - x, colony.y + c.y - y];
          const away = Math.hypot(dx, dy) || 1;
          const speed = 380 + Math.random() * 900;
          c.vx += (dx / away) * speed;
          c.vy += (dy / away) * speed;
        }
        this.ripple(x, y, colony.R * 1.2);
        return true;
      }
      return false;
    },
    // The canvas is a window onto the page: taller than the screen, and moved only now and then.
    window({ top, height, width, scale }) {
      if (height !== view.height || width !== view.width || scale !== view.scale) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        canvas.style.height = `${height}px`;
      }
      view = { top, height, width, scale };
      canvas.style.transform = `translateY(${top}px)`;
    },
  };
}
