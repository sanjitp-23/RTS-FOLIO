// The petri dish beside the achievements: its bacteria swim into a new shape for each award.
// Positions are in dish radii, from -1 to 1, so it looks the same at any size.
import { sheet, KINDS } from './gate/ink.js';

const TAU = Math.PI * 2;
const [CREAM, BLUE, GREEN, SAND, CORAL] = [0, 1, 2, 3, 4];
const GAP = 0.084; // between two bacteria of a shape
const SWIMMERS = 22; // these stay free and circle the edge
const BOX = 200;

// Each shape is painted on a 200-wide square; the colours say which bacteria go where.
const SHAPES = {
  cup(fill, line) {
    line(SAND, 9, 'M60 38H36c-9 0-13 5-13 13 0 24 16 38 44 40M140 38h24c9 0 13 5 13 13 0 24-16 38-44 40');
    fill(SAND, 'M60 24h80c0 54-10 84-40 94-30-10-40-40-40-94z');
    fill(SAND, 'M91 114h18v30H91z');
    fill(CREAM, 'M64 146h72v22H64z');
  },
  eight(fill, line) {
    line(CREAM, 27, 'M100 95a32 32 0 1 1 .1 0z');
    line(BLUE, 28, 'M100 95a38 38 0 1 1-.1 0z');
  },
  capsule(fill) {
    fill(GREEN, 'M41 109l34-34 50 50-34 34a35.4 35.4 0 0 1-50-50z');
    fill(CREAM, 'M75 75l34-34a35.4 35.4 0 0 1 50 50l-34 34z');
  },
  drop(fill, line) {
    fill(BLUE, 'M100 22c30 44 52 68 52 98a52 52 0 0 1-104 0c0-30 22-54 52-98z');
    line(CREAM, 11, 'M72 122a29 29 0 0 0 24 28');
  },
  in(fill, line) {
    fill(BLUE, 'M50 26a16 16 0 1 1-.1 0z');
    line(BLUE, 22, 'M50 92v62');
    line(CREAM, 22, 'M96 154V90M96 114c0-28 52-32 52 6v34');
  },
  cap(fill, line) {
    fill(BLUE, 'M100 28l86 39-86 39-86-39z');
    fill(CREAM, 'M50 118l50 23 50-23v28c-28 22-72 22-100 0z');
    line(SAND, 11, 'M176 88v56');
  },
  id(fill, line) {
    line(GREEN, 13, 'M100 20a80 80 0 1 1-.1 0z');
    fill(CREAM, 'M68 54a10 10 0 1 1-.1 0z');
    line(CREAM, 16, 'M68 90v46');
    line(CREAM, 16, 'M96 74h10c44 0 44 62 0 62H96z');
  },
  flower(fill, line) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      line(SAND, 21, `M${100 + c * 50} ${100 + s * 50}L${100 + c * 74} ${100 + s * 74}`);
    }
    fill(GREEN, 'M100 72a28 28 0 1 1-.1 0z');
    fill(CREAM, 'M100 88a12 12 0 1 1-.1 0z');
  },
  bulb(fill, line) {
    fill(SAND, 'M100 48a41 41 0 0 1 25 74c-5 5-7 9-7 15H82c0-6-2-10-7-15a41 41 0 0 1 25-74z');
    fill(CREAM, 'M82 144h36v28H82z');
    line(CREAM, 9, 'M100 14v14M48 36l10 10M152 36l-10 10M26 88h14M174 88h-14');
  },
};

function pointsOf(name) {
  const canvas = Object.assign(document.createElement('canvas'), { width: BOX, height: BOX });
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  const colour = (c) => `rgb(${(c + 1) * 40} 0 0)`;
  pen.lineCap = pen.lineJoin = 'round';
  SHAPES[name](
    (c, path) => { pen.fillStyle = colour(c); pen.fill(new Path2D(path)); },
    (c, width, path) => { pen.strokeStyle = colour(c); pen.lineWidth = width; pen.stroke(new Path2D(path)); },
  );
  const { data } = pen.getImageData(0, 0, BOX, BOX);
  const points = [];
  const scale = 0.0088; // of the painted square, in dish radii
  const gap = GAP / scale;
  for (let row = 0, y = gap / 2; y < BOX; row++, y += gap * 0.87) {
    for (let x = row % 2 ? gap / 2 : 0; x < BOX; x += gap) {
      const at = (Math.round(y) * BOX + Math.round(x)) * 4;
      if (data[at + 3] < 250) continue;
      points.push({ x: (x - BOX / 2) * scale, y: (y - BOX / 2) * scale, colour: Math.round(data[at] / 40) - 1 });
    }
  }
  return points;
}

const any = (list) => list[Math.floor(Math.random() * list.length)];
const shuffled = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

export function createDish(canvas, names) {
  const pen = canvas.getContext('2d');
  if (!pen) return null;
  const pictures = sheet();
  const tile = pictures.width / 8;
  const shapes = names.map(pointsOf);
  const most = Math.max(...shapes.map((points) => points.length));
  const pointer = { x: 0, y: 0, on: false };
  let drops = [];
  let clock = 0;
  let size = 0;

  const cells = Array.from({ length: most + SWIMMERS }, (_, i) => {
    const free = i >= most;
    const [angle, away] = [Math.random() * TAU, free ? 0.85 : Math.sqrt(Math.random()) * 0.85];
    const resistant = free && i % 4 === 0;
    return {
      x: Math.cos(angle) * away, y: Math.sin(angle) * away, vx: 0, vy: 0,
      turn: Math.random() * TAU, phase: Math.random() * TAU, resistant,
      kind: resistant ? 0 : KINDS.indexOf(any(['rod', 'rod', 'pair', 'grapes', 'grapes'])),
      colour: resistant ? CORAL : any([CREAM, BLUE, GREEN, SAND]), next: null,
      scale: free ? (resistant ? 1 : 0.62) : 1, orbit: 0.8 + Math.random() * 0.1, way: Math.random() < 0.5 ? -1 : 1,
      home: null, wait: 0, change: 1, seen: 1, idle: false,
    };
  });

  function show(index, atOnce) {
    const points = shuffled(shapes[index]);
    cells.forEach((cell, i) => {
      if (i >= most) return;
      const home = points[i] ?? null;
      cell.home = home;
      cell.idle = !home; // not needed for this shape, so it shrinks away
      cell.wait = atOnce ? 0 : Math.random() * 0.28;
      cell.rest = Math.random() * TAU;
      cell.next = home ? home.colour : cell.colour;
      if (atOnce) {
        cell.colour = cell.next;
        cell.change = 1;
        cell.seen = home ? 1 : 0;
        if (home) Object.assign(cell, { x: home.x, y: home.y, turn: cell.rest });
      } else if (cell.next !== cell.colour) cell.change = 0;
    });
  }

  function flee(cell, x, y, reach, force, step) {
    if (cell.resistant) return;
    const [dx, dy] = [cell.x - x, cell.y - y];
    const away = Math.hypot(dx, dy) || 0.01;
    if (away > reach) return;
    const push = (force * (reach - away + 0.04) * step) / reach / away;
    cell.vx += dx * push;
    cell.vy += dy * push;
  }

  function move(step) {
    clock += step;
    for (const drop of drops) drop.age += step;
    drops = drops.filter((drop) => drop.age < 1.9);
    for (const cell of cells) {
      if (cell.wait > 0) cell.wait -= step;
      else {
        cell.seen += ((cell.idle ? 0 : 1) - cell.seen) * (1 - Math.exp(-7 * step));
        if (cell.change < 1) {
          cell.change = Math.min(1, cell.change + step * 2.6);
          if (cell.change > 0.5) cell.colour = cell.next;
        }
        if (cell.home) {
          cell.vx += (cell.home.x - cell.x) * 46 * step;
          cell.vy += (cell.home.y - cell.y) * 46 * step;
        } else {
          // Round and round, close to the glass.
          const away = Math.hypot(cell.x, cell.y) || 0.01;
          const [ux, uy] = [cell.x / away, cell.y / away];
          const out = (cell.orbit - away) * 14;
          const along = 0.9 * cell.way * (cell.resistant ? 1.3 : 0.7);
          cell.vx += (ux * out - uy * along) * step;
          cell.vy += (uy * out + ux * along) * step;
        }
      }
      if (pointer.on) flee(cell, pointer.x, pointer.y, 0.36, 26, step);
      for (const drop of drops) flee(cell, drop.x, drop.y, 0.62, 62 * Math.max(0, 1 - drop.age / 1.7), step);
      const slow = Math.exp(-(cell.home ? 8.5 : 3.2) * step);
      cell.vx *= slow;
      cell.vy *= slow;
      cell.x += cell.vx * step;
      cell.y += cell.vy * step;
      const away = Math.hypot(cell.x, cell.y);
      if (away > 0.92) { cell.x *= 0.92 / away; cell.y *= 0.92 / away; }
      // They face the way they swim, then settle.
      const speed = Math.hypot(cell.vx, cell.vy);
      const wanted = speed > 0.12 ? Math.atan2(cell.vy, cell.vx) : cell.home ? cell.rest : cell.turn;
      cell.turn += Math.sin(wanted - cell.turn) * Math.min(1, (speed > 0.12 ? 11 : 4) * step);
    }
  }

  function draw() {
    const half = size / 2;
    const unit = (half * GAP) / 50; // one drawing unit of the bacteria sheet
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, size, size);
    for (const cell of [...cells.slice(most), ...cells.slice(0, most)]) {
      if (cell.seen < 0.03) continue;
      const shrink = cell.seen * (cell.change < 1 ? 1 - Math.sin(cell.change * Math.PI) * 0.75 : 1);
      const scale = unit * cell.scale * shrink * 1.02;
      const angle = cell.turn + Math.sin(clock * 5 + cell.phase) * 0.09;
      const [c, s] = [Math.cos(angle) * scale, Math.sin(angle) * scale];
      const sway = cell.home ? 0.006 : 0;
      pen.setTransform(c, s, -s, c, half + (cell.x + Math.sin(clock * 1.7 + cell.phase) * sway) * half, half + (cell.y + Math.cos(clock * 1.4 + cell.phase) * sway) * half);
      if (cell.resistant) {
        pen.beginPath();
        for (let i = 0; i < 9; i++) pen.lineTo(-38 - i * 7, Math.sin(clock * 13 + cell.phase - i * 0.95) * (2 + i * 1.1));
        pen.strokeStyle = '#f0543f';
        pen.lineWidth = 3.4;
        pen.stroke();
      }
      const picture = cell.colour * KINDS.length + cell.kind;
      pen.drawImage(pictures, (picture % 8) * tile, Math.floor(picture / 8) * tile, tile, tile, -52, -52, 104, 104);
    }
    for (const { x, y, age } of drops) {
      const grown = Math.min(1, age / 0.16) * Math.min(1, (1.9 - age) / 0.3);
      pen.setTransform(1, 0, 0, 1, half + x * half, half + y * half);
      pen.beginPath(); pen.arc(0, 0, half * 0.075 * grown, 0, TAU); pen.fillStyle = '#fff'; pen.fill();
      pen.beginPath(); pen.arc(0, 0, half * 0.62 * Math.min(1, age / 0.5), 0, TAU);
      pen.strokeStyle = `rgb(241 243 237 / ${Math.max(0, 0.5 - age)})`; pen.lineWidth = size / 260; pen.stroke();
    }
  }

  return {
    show, move, draw,
    pointer(x, y, on) { Object.assign(pointer, { x, y, on }); },
    drop(x, y) { drops = [...drops.slice(-3), { x, y, age: 0 }]; },
    resize(pixels) { size = canvas.width = canvas.height = Math.max(1, Math.round(pixels)); pen.imageSmoothingQuality = 'high'; },
  };
}
