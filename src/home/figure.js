// Raghav. The drawing in figure.svg is cut into parts, and each part is puffed up into a
// rounded 3D shape. From the front it looks exactly like the drawing; the legs, coat and
// head really move in 3D. The camera only ever sees his front, so he has no back.
import { Bone, BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Skeleton, SkinnedMesh, SRGBColorSpace, Uint16BufferAttribute } from 'three';
import drawing from '../art/figure.svg?raw';
import { breathe, pause } from '../pause.js';

const TALL = 1000; // the drawing is 1000 units tall, centred on x = 200
const SHARP = 2; // pixels per unit in the texture
const INK = '#0b0c0c';

// Area of each part in the drawing: x, y, width, height.
const AREAS = {
  coat: [42, 146, 316, 514],
  head: [126, 2, 148, 192],
  lids: [126, 2, 148, 192],
  leg: [90, 464, 116, 494],
  leg2: [90, 464, 116, 494],
  shoe: [100, 920, 100, 90],
  back: [82, 476, 236, 172],
};
const HIP = [150, 505];
const KNEE = 735;
const ANKLE = 948;
const THIGH = KNEE - HIP[1];
const SHIN = ANKLE - KNEE;

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

async function paint() {
  const svg = new DOMParser().parseFromString(drawing, 'image/svg+xml').documentElement;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  const cells = {};
  let x = 4;
  let y = 4;
  let row = 0;
  const pictures = Object.entries(AREAS).map(([name, area]) => {
    const [width, height] = [area[2] * SHARP, area[3] * SHARP];
    if (x + width + 4 > canvas.width) [x, y, row] = [4, y + row + 8, 0];
    const cell = { area, x, y };
    [x, row] = [x + width + 8, Math.max(row, height)];
    const alone = svg.cloneNode(false);
    alone.setAttribute('viewBox', area.join(' '));
    alone.setAttribute('width', width);
    alone.setAttribute('height', height);
    alone.append(svg.querySelector(`#${name}`).cloneNode(true));
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(alone))}`;
    return { name, cell, image, width, height, ready: image.decode() };
  });
  for (const { name, cell, image, width, height, ready } of pictures) {
    await ready;
    await pause();
    pen.drawImage(image, cell.x, cell.y, width, height);
    cell.alpha = pen.getImageData(cell.x, cell.y, width, height).data;
    cells[name] = cell;
  }
  await pause();
  // Woven grain on the trousers.
  pen.globalCompositeOperation = 'source-atop';
  for (const { x: left, y: top, area } of [cells.leg, cells.leg2]) {
    for (let i = 0; i < 9000; i++) {
      if (i % 500 === 0) await breathe();
      pen.fillStyle = `rgb(255 255 255 / ${0.04 + Math.random() ** 3 * 0.26})`;
      pen.fillRect(left + Math.random() * area[2] * SHARP, top + Math.random() * area[3] * SHARP, 1.4, 1.4);
    }
  }
  // Ink behind everything but the eyelids, so no edge shows a light fringe.
  pen.globalCompositeOperation = 'destination-over';
  pen.fillStyle = INK;
  for (const [name, { x: left, y: top, area }] of Object.entries(cells)) {
    if (name !== 'lids') pen.fillRect(left - 3, top - 3, area[2] * SHARP + 6, area[3] * SHARP + 6);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.flipY = false;
  return { cells, texture };
}

// First and last painted unit of one row of the drawing.
function edges({ area, alpha }, y) {
  const width = area[2] * SHARP;
  const line = clamp(Math.round((y - area[1]) * SHARP), 0, area[3] * SHARP - 1) * width;
  let from = 0;
  let to = width - 1;
  while (from < width && alpha[(line + from) * 4 + 3] < 140) from++;
  while (to > from && alpha[(line + to) * 4 + 3] < 140) to--;
  return from < to ? [area[0] + (from + 0.5) / SHARP, area[0] + (to + 0.5) / SHARP] : null;
}

// Puffs rows top..bottom of a part into a rounded sheet around a pivot point.
function puff(cell, { top, bottom, pivot, depth, cut = (span) => span, step = 4, columns = 14, forward = 0 }) {
  const points = [];
  const uvs = [];
  const faces = [];
  const count = Math.ceil((bottom - top) / step);
  let above = null;
  for (let r = 0; r <= count; r++) {
    const y = mix(top, bottom, r / count);
    const whole = edges(cell, y);
    const span = whole && cut(whole, y);
    if (!span) { above = null; continue; }
    const first = points.length / 3;
    for (let c = 0; c <= columns; c++) {
      const x = mix(span[0], span[1], (1 - Math.cos((Math.PI * c) / columns)) / 2);
      points.push(x - pivot[0], pivot[1] - y, depth(x, y, whole) + forward);
      uvs.push((cell.x + (x - cell.area[0]) * SHARP) / 2048, (cell.y + (y - cell.area[1]) * SHARP) / 2048);
      if (above !== null && c) {
        const [a, b] = [above + c, first + c];
        faces.push(a - 1, b - 1, a, a, b - 1, b);
      }
    }
    above = first;
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(points, 3));
  shape.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  shape.setIndex(faces);
  return shape;
}

const round = (amount, most = Infinity) => (x, y, [left, right]) => {
  const half = (right - left) / 2;
  const off = (x - (left + right) / 2) / half;
  return Math.min(half, most) * amount * Math.sqrt(Math.max(0, 1 - off * off));
};

// A mesh with two bones: the second bends everything below the first. weight(y) says how
// much a point follows it, so cloth curves instead of folding like a hinge.
function bending(shape, material, joint, weight) {
  const y = shape.attributes.position;
  const bones = [];
  const pull = [];
  for (let i = 0; i < y.count; i++) {
    const w = smooth(clamp(weight(y.getY(i)), 0, 1));
    bones.push(0, 1, 0, 0);
    pull.push(1 - w, w, 0, 0);
  }
  shape.setAttribute('skinIndex', new Uint16BufferAttribute(bones, 4));
  shape.setAttribute('skinWeight', new Float32BufferAttribute(pull, 4));
  const [upper, lower] = [new Bone(), new Bone()];
  lower.position.y = joint;
  upper.add(lower);
  const mesh = new SkinnedMesh(shape, material);
  mesh.add(upper);
  mesh.updateMatrixWorld(true);
  mesh.bind(new Skeleton([upper, lower]));
  mesh.frustumCulled = false;
  return { mesh, upper, lower };
}

const BLINKS = [2.9, 7.4, 7.8, 12.6, 15.1, 19.7];
const blinking = (time) => BLINKS.some((at) => { const t = (time % 22) - at; return t > 0 && t < 0.13; });

export async function createFigure({ height, ground }) {
  const { cells, texture } = await paint();
  const ink = new MeshBasicMaterial({ map: texture });
  const cloth = new MeshBasicMaterial({ map: texture, side: 2 }); // for the parts that bend
  const lidInk = new MeshBasicMaterial({ map: texture, transparent: true });
  const part = (shape, material = ink) => { const mesh = new Mesh(shape, material); mesh.frustumCulled = false; return mesh; };

  const root = new Group(); // feet on the ground at its origin, facing +z
  const body = new Group(); // drawing units, y up
  body.scale.setScalar(height / TALL);
  root.add(body);
  const upper = new Group(); // everything above the legs turns around the hips
  upper.position.y = TALL - HIP[1];
  body.add(upper);

  await breathe();
  // Coat: chest and arms in one piece, two front panels that swing with the legs.
  const chest = round(0.42);
  const middle = [200, HIP[1]];
  // The panels stand a little further out towards the hem, so the knees stay behind them.
  const flare = (x, y, whole) => chest(x, y, whole) + 30 * smooth(clamp((y - 486) / 70, 0, 1));
  upper.add(part(puff(cells.coat, { top: 152, bottom: 491, pivot: middle, depth: chest, columns: 24 })));
  await breathe();
  const opening = (y) => 164.6 - (y - 484) * 0.094;
  const panels = [-1, 1].map((side) => {
    const shape = puff(cells.coat, {
      top: 484, bottom: 656, pivot: [200, 486], depth: flare, forward: 2,
      cut: ([left, right], y) => (side < 0 ? (left < opening(y) - 4 ? [left, opening(y)] : null) : right > 404 - opening(y) ? [400 - opening(y), right] : null),
    });
    const panel = bending(shape, cloth, 0, (y) => -y / 90);
    panel.mesh.position.y = HIP[1] - 486;
    upper.add(panel.mesh);
    return panel;
  });
  await breathe();
  const back = part(puff(cells.back, { top: 480, bottom: 646, pivot: middle, depth: () => -34 }));
  upper.add(back);

  const head = new Group();
  const neck = [200, 172];
  head.position.y = HIP[1] - neck[1];
  // Head: a rounded skull with a nose, a full beard and ears set further back.
  const bump = (x, y, cx, cy, w, h, much) => much * Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);
  const skull = (x, y) => {
    const off = (x - 200) / 57;
    const tall = y < 74 ? Math.sqrt(Math.max(0, 1 - ((y - 74) / 72) ** 2)) : y > 140 ? 1 - 0.34 * smooth(clamp((y - 140) / 46, 0, 1)) : 1;
    return 54 * tall * Math.sqrt(Math.max(0, 1 - off * off)) + bump(x, y, 200, 103, 9, 15, 15) + bump(x, y, 200, 160, 30, 22, 10) + bump(x, y, 200, 72, 40, 7, 3) + 10;
  };
  await breathe();
  const faceShape = puff(cells.head, { top: 5, bottom: 186, pivot: neck, depth: skull, columns: 36, step: 3 });
  await breathe();
  // The eyelids use the same rounded shape, painted from their own area.
  const lidShape = faceShape.clone();
  const lidUv = lidShape.attributes.uv;
  for (let i = 0; i < lidUv.count; i++) lidUv.setXY(i, lidUv.getX(i) + (cells.lids.x - cells.head.x) / 2048, lidUv.getY(i) + (cells.lids.y - cells.head.y) / 2048);
  const lids = part(lidShape, lidInk);
  lids.position.z = 0.6;
  lids.visible = false;
  head.add(part(faceShape), lids);
  upper.add(head);

  // Legs: each has its own folds; the second is mirrored.
  const toe = (x, y, span) => round(1)(x, y, span) * mix(0.5, 1.75, smooth(clamp((y - 932) / 46, 0, 1))) - 14;
  await breathe();
  const shoeShape = puff(cells.shoe, { top: 923, bottom: 1005, pivot: [150, ANKLE], depth: toe, step: 3 });
  const shade = shadow();
  const legs = [['leg', 1], ['leg2', -1]].map(([name, mirror]) => {
    const shape = puff(cells[name], { top: 468, bottom: 954, pivot: HIP, depth: round(0.78), step: 5 });
    const leg = { side: new Group(), shoe: part(shoeShape), shade: new Mesh(shade.shape, shade.material.clone()), ...bending(shape, cloth, -THIGH, (y) => (55 - THIGH - y) / 110) };
    leg.side.scale.x = mirror;
    leg.side.position.x = mirror * (HIP[0] - 200);
    leg.side.add(leg.mesh, leg.shoe, leg.shade);
    body.add(leg.side);
    return leg;
  });
  // Mirroring turns the faces inside out, so both sides are drawn.
  ink.side = 2;

  const unit = height / TALL;
  const radius = ground / unit;
  const stride = 590;

  // travelled: distance walked. walking: 0 standing, 1 full steps. settled: 1 once he has stood a while. look: how far the camera is above his eyes.
  function pose({ travelled, walking, settled, time, look, still }) {
    const cycle = travelled / unit / stride;
    const drop = walking * (23 + 13 * Math.cos(cycle * 4 * Math.PI));
    const breath = still ? 0 : Math.sin(time * 1.5);
    const sway = Math.sin(cycle * 2 * Math.PI) * walking;
    const hip = TALL - HIP[1] - drop;
    // Standing, he shifts his weight a little and looks around.
    const rest = still ? 0 : (1 - walking) * settled;
    const shift = Math.sin(time * 0.42) * rest;
    upper.position.set(sway * 5 + shift * 2.5, hip, 0);
    upper.rotation.set(0.05 * walking, sway * 0.05, sway * 0.022 - shift * 0.006);
    upper.scale.y = 1 + 0.0035 * breath * (1 - walking);
    head.rotation.set(clamp(-look, -0.5, 0.42) - 0.05 * walking, -sway * 0.05 + Math.sin(time * 0.31) * rest * 0.07, -sway * 0.03 + 0.008 * breath + shift * 0.012);
    lids.visible = !still && blinking(time);

    legs.forEach((leg, i) => {
      const at = (((cycle + i / 2) % 1) + 1) % 1;
      let z;
      let up = 0;
      let tip = 0;
      if (at < 0.6) {
        z = (0.3 - at) * stride; // on the ground, carried back under the body
        tip = 0.5 * smooth(clamp((at - 0.44) / 0.16, 0, 1));
      } else {
        const swing = (at - 0.6) / 0.4;
        z = mix(-0.3, 0.3, smooth(swing)) * stride;
        up = Math.sin(swing * Math.PI) * 62;
        tip = mix(0.5, -0.28, smooth(clamp(swing * 1.35, 0, 1))) * (swing > 0.8 ? 1 - (swing - 0.8) * 5 : 1);
      }
      z *= walking;
      tip *= walking;
      const floor = Math.sqrt(radius * radius - z * z) - radius;
      // Rolling onto the toes lifts the ankle.
      const ankle = TALL - ANKLE + floor + up * walking + Math.max(0, tip) * 62;
      const reach = clamp(Math.hypot(z, hip - ankle), 60, THIGH + SHIN - 0.5);
      const line = Math.atan2(z, hip - ankle);
      const bend = Math.acos(clamp((THIGH ** 2 + reach ** 2 - SHIN ** 2) / (2 * THIGH * reach), -1, 1));
      const lift = line + bend;
      const knee = [hip - Math.cos(lift) * THIGH, Math.sin(lift) * THIGH];
      leg.mesh.position.y = hip;
      leg.upper.rotation.x = -lift;
      leg.lower.rotation.x = lift - Math.atan2(Math.sin(line) * reach - knee[1], knee[0] - (hip - Math.cos(line) * reach));
      leg.shoe.position.set(0, ankle, z);
      leg.shoe.rotation.x = tip;
      leg.shade.position.set(0, floor + 3, z + 16);
      leg.shade.material.opacity = 0.6 * Math.exp(-up * walking * 0.05);
      panels[i].lower.rotation.x = -Math.max(0, lift) * 0.8 - 0.02;
    });
    back.rotation.x = 0.1 * walking;
  }

  return { root, height, pose, texture };
}

// Soft dark spot under each shoe.
function shadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  // Drawn without the graphics card, which would stop everything to get ready for a gradient.
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  const fade = pen.createRadialGradient(32, 32, 2, 32, 32, 31);
  fade.addColorStop(0, 'rgb(3 16 22)');
  fade.addColorStop(0.5, 'rgb(3 16 22 / .6)');
  fade.addColorStop(1, 'rgb(3 16 22 / 0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 64);
  const shape = new PlaneGeometry(116, 190).rotateX(-Math.PI / 2);
  const material = new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false, side: 2 });
  return { shape, material };
}
