// Stars, dust, shooting stars, small rocks and the asteroid. All of it is laid out in
// screen pixels and drawn behind Earth.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, Group, IcosahedronGeometry, AmbientLight, Mesh, MeshBasicMaterial, MeshLambertMaterial, OrthographicCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Vector2, Vector4 } from 'three';
import { breathe } from '../pause.js';

// The same sky every visit.
let seed = 20261;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const spread = () => Math.sqrt(-2 * Math.log(Math.max(1e-4, random()))) * Math.cos(6.2832 * random());

// Light fades out near the words, the figure and the header, so text stays easy to read.
const clearings = `
uniform vec2 size; uniform vec4 words[4]; uniform float middle;
float open(vec2 p) {
  float seen = smoothstep(78., 108., p.y);
  for (int i = 0; i < 4; i++) {
    vec2 gap = max(words[i].xy - p, p - words[i].zw) - 15.;
    seen *= smoothstep(-3., 16., max(gap.x, gap.y));
  }
  float side = abs(p.x / size.x - .5);
  return p.y > size.y * .105 ? seen * smoothstep(middle, middle + .042, side) : seen;
}
vec4 place(vec2 p) { return vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.); }`;

export async function createSky({ weak, phone }) {
  await breathe();
  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 0, -1, -2000, 2000);
  const shared = {
    size: { value: new Vector2(1, 1) },
    words: { value: [new Vector4(), new Vector4(), new Vector4(), new Vector4()] },
    middle: { value: 0.105 },
    time: { value: 0 },
    ratio: { value: 1 },
  };
  const light = (vertexShader, fragmentShader) => new ShaderMaterial({ uniforms: shared, vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending });

  /* Stars: a scattered field, a river of dust and three faint clouds. */
  const stars = [];
  for (let i = 0; i < 300; i++) {
    const bright = i % 31 === 0;
    stars.push({ at: [0.015 + random() * 0.97, 0.08 + random() * 0.75], size: bright ? 4.5 + random() * 2.8 : 1 + random() * 1.7, rays: bright ? 1 : 0, glow: 0.34 + random() * 0.55, twinkle: 0.3 });
  }
  for (let i = 0; i < (weak ? 260 : 530); i++) stars.push({ river: [random(), spread(), spread()], size: 0.65 + random() * 0.7, rays: 0, glow: 0.08 + random() * 0.16, twinkle: 0.13 });
  for (let i = 0; i < (weak ? 80 : 165); i++) stars.push({ cloud: [i % 3, spread(), spread()], size: 0.8 + random() * 0.85, rays: 0, glow: 0.11 + random() * 0.14, twinkle: 0.13 });
  const field = new BufferGeometry();
  const spots = new BufferAttribute(new Float32Array(stars.length * 3), 3);
  field.setAttribute('position', spots);
  field.setAttribute('look', new Float32BufferAttribute(stars.flatMap((s) => [s.size, s.rays, s.glow, s.twinkle]), 4));
  field.setAttribute('mood', new Float32BufferAttribute(stars.flatMap(() => [random() * 6.28, random() > 0.86 ? 0.7 : 0.08]), 2));
  const points = new Points(field, light(`
    attribute vec4 look; attribute vec2 mood; uniform float time, ratio; varying vec3 v; ${clearings}
    void main() {
      vec2 p = position.xy + vec2(sin(time * .045 + mood.x) * .004, cos(time * .035 + mood.x) * .003);
      p *= size;
      v = vec3(look.z * open(p) * (1. - look.w + look.w * sin(time * (.35 + mood.y * .3) + mood.x)), look.y, mood.y);
      gl_Position = place(p); gl_PointSize = look.x * ratio;
    }`, `
    varying vec3 v;
    void main() {
      vec2 p = gl_PointCoord * 2. - 1.;
      float dotty = 1. - smoothstep(.05, 1., length(p));
      vec2 arm = exp(-abs(p) * 24.) * pow(max(vec2(0.), 1. - abs(p.yx)), vec2(1.8));
      float star = mix(dotty, max(exp(-dot(p, p) * 20.), max(arm.x, arm.y)), v.y);
      gl_FragColor = vec4(mix(vec3(.8, .89, 1.), vec3(1., .91, .77), v.z), v.x * star);
    }`));
  points.frustumCulled = false;
  scene.add(points);

  /* Shooting stars: seven paths, each crossing once every 8.4 seconds. */
  const paths = [[0.9, 0.13, -0.17, 0.15], [0.34, 0.13, -0.16, 0.11], [0.97, 0.34, -0.14, 0.14], [0.08, 0.1, 0.14, 0.1], [0.9, 0.23, -0.13, 0.12], [0.25, 0.6, -0.14, 0.1], [0.3, 0.17, -0.14, 0.1]];
  const trails = new BufferGeometry();
  const each = (f) => new Float32BufferAttribute(paths.flatMap((p, i) => [[0, -1], [1, -1], [0, 1], [1, 1]].flatMap((c) => f(p, i, c))), f(paths[0], 0, [0, 0]).length);
  trails.setAttribute('position', each((p, i, c) => [c[0], c[1], 0]));
  trails.setAttribute('path', each((p) => p));
  trails.setAttribute('timing', each((p, i) => [i * 1.2, 1.45 + (i % 3) * 0.16, 44 + (i % 4) * 16]));
  trails.setIndex(paths.flatMap((p, i) => [0, 1, 2, 2, 1, 3].map((n) => n + i * 4)));
  const meteors = new Mesh(trails, light(`
    attribute vec4 path; attribute vec3 timing; uniform float time; varying vec3 v; ${clearings}
    void main() {
      float go = mod(time + timing.x, 8.4) / timing.y;
      vec2 head = (path.xy + path.zw * go) * size;
      vec2 along = normalize(path.zw * size);
      float reach = timing.z * (.45 + .55 * sin(3.1416 * clamp(go, 0., 1.))) * (size.x < 481. ? .54 : 1.);
      vec2 p = head - along * reach * (1. - position.x) + vec2(-along.y, along.x) * position.y * 2.2;
      v = vec3(position.xy, go < 1. ? pow(sin(3.1416 * go), .65) * open(head) * .9 : 0.);
      gl_Position = place(p);
    }`, `
    varying vec3 v;
    void main() { gl_FragColor = vec4(.88, .94, 1., v.z * pow(v.x, 1.85) * (exp(-v.y * v.y * 12.) + .2 * exp(-v.y * v.y * 3.))); }`));
  meteors.frustumCulled = false;
  scene.add(meteors);

  await breathe();
  /* Rocks */
  const sun = new DirectionalLight('#fff', 3.4);
  sun.position.set(-10, 12, 8);
  scene.add(sun, new AmbientLight('#fff', 0.12));
  const lumpy = (detail, roughness) => {
    const rock = new IcosahedronGeometry(1, detail);
    const p = rock.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const lump = 0.86 + roughness * (Math.sin(x * 3.1 + y * 4.3) + Math.sin(y * 5.7 - z * 3.9 + 1) + 0.6 * Math.sin(z * 9.1 + x * 7.7) + 0.35 * Math.sin(x * 17 + z * 13) * Math.sin(y * 19));
      p.setXYZ(i, x * lump, y * lump, z * lump);
    }
    rock.computeVertexNormals();
    return rock;
  };
  const pebbles = [[0.28, 0.19, 9], [0.86, 0.27, 12], [0.76, 0.47, 8], [0.14, 0.62, 7], [0.94, 0.54, 6]].map(([x, y, wide], i) => {
    const mesh = new Mesh(lumpy(0, 0.05), new MeshLambertMaterial({ color: i === 3 ? '#a17f67' : '#8198a9', transparent: true, flatShading: true }));
    scene.add(mesh);
    return { mesh, x, y, wide, phase: i * 1.73 };
  });

  await breathe();
  // The asteroid is modelled on Bennu: a dark pile of rubble, widest around its middle.
  const asteroid = new Group();
  const stone = new IcosahedronGeometry(1, weak || phone ? 16 : 26);
  const scatter = (count, size) => Array.from({ length: count }, () => { const a = [spread(), spread(), spread()]; const l = Math.hypot(...a); return [...a.map((n) => n / l), size(random())]; });
  const dents = scatter(16, (r) => 0.12 + r * r * 0.26);
  const boulders = scatter(90, (r) => 0.05 + r ** 3 * 0.17);
  await breathe();
  const p = stone.attributes.position;
  const tint = [];
  const known = new Map(); // neighbouring triangles share corners, so each corner is worked out once
  for (let i = 0; i < p.count; i++) {
    if (i % 256 === 0) await breathe();
    const at = [p.getX(i), p.getY(i), p.getZ(i)]; // one unit from the centre
    const key = at.map((n) => Math.round(n * 1e4)).join();
    const same = known.get(key);
    if (same !== undefined) {
      p.setXYZ(i, p.getX(same), p.getY(same), p.getZ(same));
      tint.push(tint[same * 3], tint[same * 3 + 1], tint[same * 3 + 2]);
      continue;
    }
    known.set(key, i);
    const near = ([x, y, z, r]) => { const d = at[0] * x + at[1] * y + at[2] * z; return d > 0.8 ? Math.acos(Math.min(1, d)) / r : 9; };
    let dent = 0;
    for (const one of dents) {
      const d = near(one);
      if (d < 1.25) dent += d < 1 ? -(1 - d * d) * one[3] * 0.24 : (1.25 - d) * one[3] * 0.16;
    }
    let lump = 0;
    for (const one of boulders) {
      const d = near(one);
      if (d < 1) lump = Math.max(lump, Math.min(1, (1 - d) * 2.6) * one[3] * 0.5);
    }
    const grit = (random() - 0.5) * 0.014;
    const wave = 0.03 * (Math.sin(at[0] * 3.1 + at[1] * 4.3) + Math.sin(at[1] * 5.7 - at[2] * 3.9 + 1));
    const s = 0.9 + 0.13 * Math.exp(-((at[1] / 0.42) ** 2)) + wave + dent + lump + grit;
    p.setXYZ(i, at[0] * s, at[1] * s * 0.92, at[2] * s);
    const c = 0.46 + dent * 1.8 + lump * 2.4 + grit * 7;
    tint.push(c, c, c * 1.03);
  }
  await breathe();
  stone.setAttribute('color', new Float32BufferAttribute(tint, 3));
  stone.computeVertexNormals();
  await breathe();
  const rock = new Mesh(stone, new MeshLambertMaterial({ vertexColors: true, color: new Color('#6d7174') }));
  asteroid.add(rock);
  const lines = Array.from({ length: 5 }, (_, i) => {
    const line = new Mesh(new PlaneGeometry(0.3 + i * 0.055, 0.018 + (i % 2) * 0.008).translate((0.3 + i * 0.055) / 2, 0, 0), new MeshBasicMaterial({ color: '#fff', transparent: true, depthTest: false }));
    line.rotation.z = -0.34;
    asteroid.add(line);
    return line;
  });
  scene.add(asteroid);

  let plan;
  return {
    scene,
    camera,
    resize({ width, height, ratio, globe, phone, wide }) {
      plan = { width, height, phone, wide, unit: globe.diameter / 10.6, crown: globe.crown };
      camera.right = width;
      camera.bottom = -height;
      camera.updateProjectionMatrix();
      shared.size.value.set(width, height);
      shared.ratio.value = ratio;
      shared.middle.value = phone ? 0.145 : 0.105;
      const clouds = wide ? [[0.25, 0.18], [0.84, 0.29], [0.76, 0.49]] : [[0.12, 0.35], [0.86, 0.4], [0.78, 0.57]];
      stars.forEach(({ at, river, cloud }, i) => {
        let [x, y] = at ?? [];
        if (river) {
          const [t, side, off] = river;
          x = 0.025 + 0.95 * t + off * 0.016;
          y = phone ? 0.23 + 0.42 * t + side * 0.033 : 0.075 + 0.56 * t * t + Math.sin(t * 9.42) * 0.036 + side * (0.018 + 0.024 * t);
        } else if (cloud) {
          x = clouds[cloud[0]][0] + cloud[1] * (phone ? 0.025 : 0.04);
          y = clouds[cloud[0]][1] + cloud[2] * 0.026;
        }
        spots.setXYZ(i, x, y, 0);
      });
      spots.needsUpdate = true;
    },
    // words: boxes the sky keeps clear, in pixels. lower: how far the asteroid sits below its usual place.
    update({ time, words, lower, still }) {
      const { width, height, unit, crown, phone } = plan;
      shared.time.value = time;
      words.forEach((box, i) => shared.words.value[i].set(box.left, box.top, box.right, box.bottom));
      meteors.visible = !still;
      for (const { mesh, x, y, wide, phase } of pebbles) {
        const at = [(x + Math.sin(time * 0.055 + phase) * 0.011) * width, (y + Math.cos(time * 0.043 + phase) * 0.009) * height];
        const gap = Math.min(...words.map((b) => Math.max(b.left - at[0], at[0] - b.right, b.top - at[1], at[1] - b.bottom)));
        mesh.material.opacity = 0.82 * clamp01((gap - 8) / 16);
        mesh.visible = mesh.material.opacity > 0.02 && Math.abs(at[0] / width - 0.5) > 0.14;
        mesh.position.set(at[0], -at[1], 0);
        mesh.scale.setScalar((phone ? 0.31 : 0.5) * wide);
        mesh.rotation.set(time * 0.18 + phase, time * 0.13, phase);
      }
      asteroid.position.set(
        width * (width / height < 0.65 ? 0.74 : 0.84) + Math.sin(time * 2) * 0.045 * unit,
        -(crown - 1.15 * unit + lower) + Math.sin(time * 2.5) * 0.045 * unit,
        0,
      );
      asteroid.scale.setScalar(unit * (phone ? 0.82 : 1));
      asteroid.rotation.z = -0.2 + Math.sin(time * 2.1) * 0.045;
      rock.scale.setScalar(0.33);
      rock.rotation.set(0.15 + time * 0.025, -0.25 + time * 0.05, 0.15);
      lines.forEach((line, i) => {
        const go = (time * 2.8 + i * 0.19) % 1;
        line.visible = !still;
        line.position.set(0.43 + go * 0.62, -0.12 - (i - 2) * 0.095 - go * 0.21, 0);
        line.scale.x = 0.75 + go * 0.5;
        line.material.opacity = Math.sin(go * Math.PI) * (0.64 + (i % 2) * 0.18);
      });
    },
  };
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
