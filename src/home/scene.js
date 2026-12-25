// The 3D part of the Home page: Earth, the figure on top of it, the camera and the sky.
import { BackSide, ImageBitmapLoader, MathUtils, Mesh, MeshBasicMaterial, NoColorSpace, PerspectiveCamera, Quaternion, Ray, RedFormat, Scene, ShaderMaterial, Sphere, SphereGeometry, Texture, Vector3, WebGLRenderer } from 'three';
import { createFigure } from './figure.js';
import { createSky } from './sky.js';
import { ARRIVE } from './times.js';
import { nextFrame, pause } from '../pause.js';

const RADIUS = 5.3;
const GROUND = RADIUS + 0.008;
const SET_OFF = 0.65;
const WALK = 2.4; // radians of Earth he crosses
const ROLL = 0.2; // the part of that done by Earth turning towards us
const HOME = 80; // the longitude facing us: India

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const { clamp, lerp, degToRad, radToDeg, smoothstep, smootherstep } = MathUtils;

// Gentle start and stop, steady in between.
function walked(time) {
  const t = clamp((time - SET_OFF) / (ARRIVE - SET_OFF), 0, 1);
  const soft = 0.12;
  if (t < soft) return (t * t) / (2 * soft * (1 - soft));
  if (t > 1 - soft) return 1 - (1 - t) ** 2 / (2 * soft * (1 - soft));
  return (t - soft / 2) / (1 - soft);
}
// Earth's own turn during the walk.
const turned = (time) => -52 * (Math.PI / 180) - ROLL * WALK * (1 - walked(time));

// step() is called as each part is ready, STEPS times in all.
export const STEPS = 9;
export async function createScene({ weak, phone, wide, step }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: weak ? 'low-power' : 'high-performance' });
  renderer.setClearColor('#050505', 1);
  renderer.autoClear = false;
  renderer.debug.checkShaderErrors = false; // the check makes phones wait
  const world = new Scene();
  const camera = new PerspectiveCamera(20, 1, 1, 90);
  await pause();
  const sky = await createSky({ weak, phone });
  step();
  await pause();

  // Unpacks the maps in the background. They arrive upside down; the shader below turns them.
  const loader = new ImageBitmapLoader().setOptions({ premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const load = (name) => loader.loadAsync(`${import.meta.env.BASE_URL}images/home/${name}${small}.webp`).finally(step);
  // Part of a picture as a texture of its own; upload() below fills it.
  const piece = (from, left, width, options) => Object.assign(new Texture({ width, height: from.height }), {
    flipY: false, colorSpace: NoColorSpace, anisotropy: weak ? 2 : 8, userData: { from, left }, ...options,
  });
  const small = weak || phone ? '-2048' : '';
  const [land, shores, figure] = await Promise.all([
    load('earth'),
    load('coast'),
    createFigure({ height: wide ? 3.05 : 3.35, ground: GROUND }).finally(step),
  ]);
  // Room for one very large picture takes the graphics card long enough to hold up the gate,
  // so Earth comes in two halves and the coast in a single channel.
  const half = land.width / 2;
  const west = piece(land, 0, half);
  const east = piece(land, half, half);
  const coast = piece(shores, 0, shores.width, { format: RedFormat });

  await pause();

  // "coast" holds the distance to the nearest shore, so the ink line stays sharp at any size.
  const ball = new SphereGeometry(RADIUS, weak ? 96 : 160, weak ? 64 : 112);
  const earth = new Mesh(ball, new ShaderMaterial({
    uniforms: { west: { value: west }, east: { value: east }, coast: { value: coast } },
    vertexShader: `
      varying vec2 at; varying vec3 facing, eye;
      void main() {
        at = uv; vec4 seen = modelViewMatrix * vec4(position, 1.);
        facing = normalMatrix * normal; eye = -seen.xyz; gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: `
      uniform sampler2D west, east, coast; varying vec2 at; varying vec3 facing, eye;
      void main() {
        vec2 spot = vec2(at.x, 1. - at.y);
        // The slopes are taken before choosing a half, so no line shows where they meet.
        vec2 across = dFdx(spot) * vec2(1.516, .758), down = dFdy(spot) * vec2(1.516, .758);
        vec3 colour = spot.x < .5 ? textureGrad(west, vec2(spot.x * 2., spot.y), across, down).rgb : textureGrad(east, vec2(spot.x * 2. - 1., spot.y), across, down).rgb;
        float shore = (texture2D(coast, spot, -.6).r * 2. - 1.) * .018;
        float hand = sin(at.x * 310. + sin(at.y * 190.) * 2.) * sin(at.y * 270. + at.x * 130.);
        float line = .0027 * (1. + .38 * hand);
        float soft = max(fwidth(shore), .0004);
        float ink = 1. - smoothstep(line - soft * .5, line + soft, abs(shore + .0006));
        colour = mix(colour, vec3(.035, .075, .06), ink);
        float edge = dot(normalize(facing), normalize(eye));
        gl_FragColor = vec4(colour * mix(.62, 1., smoothstep(.0, .34, edge)), 1.);
      }`,
  }));
  const outline = new Mesh(ball, new MeshBasicMaterial({ color: '#26312d', side: BackSide }));
  outline.scale.setScalar((RADIUS + 0.023) / RADIUS);
  world.add(earth, outline, figure.root);

  const facing = new Quaternion().setFromAxisAngle(Y, -Math.PI / 2 - degToRad(HOME));
  const roll = new Quaternion();
  let size;

  // The camera sinks from high above to almost level and moves back, while its zoom
  // keeps Earth the same width on screen.
  function aim(time) {
    const t = smootherstep(time / ARRIVE, 0, 1);
    const { width, height, globe } = size;
    const far = lerp(size.wide ? 22 : size.phone ? 20 : 18, size.wide ? 42 : 26, t);
    const above = degToRad(lerp(64, size.wide ? 12 : 23, t));
    camera.position.set(0, Math.sin(above) * far, Math.cos(above) * far);
    camera.lookAt(0, 0, 0);
    camera.fov = radToDeg(2 * Math.atan((height * RADIUS) / (globe.diameter * Math.sqrt(far * far - RADIUS * RADIUS))));
    camera.aspect = width / height;
    camera.setViewOffset(width, height, 0, height / 2 - globe.crown - globe.diameter / 2, width, height);
    camera.updateMatrixWorld(true);
  }
  const lean = (time) => WALK * (1 - walked(time));
  const headAt = (time, up = 1) => new Vector3(0, 1, 0).applyAxisAngle(X, -lean(time)).multiplyScalar(GROUND + figure.height * up);
  const onScreen = (v) => { const p = v.clone().project(camera); return [(p.x + 1) * size.width / 2, (1 - p.y) * size.height / 2]; };

  // When his head first shows above the horizon, and the height text must stay above.
  function landmarks() {
    const horizon = new Sphere(new Vector3(), RADIUS + 0.023);
    let low = SET_OFF;
    let high = ARRIVE;
    for (let i = 0; i < 16; i++) {
      const time = (low + high) / 2;
      aim(time);
      const head = headAt(time);
      const way = head.clone().sub(camera.position);
      const hit = new Ray(camera.position, way.clone().normalize()).intersectSphere(horizon, new Vector3());
      if (hit && hit.distanceTo(camera.position) < way.length()) low = time;
      else high = time;
    }
    aim(ARRIVE);
    return { appears: high, headTop: onScreen(headAt(ARRIVE, 1.067))[1] };
  }

  // Hands a picture to the graphics card in thin slices, one per frame. In one piece it
  // holds everything on screen, the gate's bacteria too, for a quarter of a second.
  const SLICE = 1 << 21; // bytes
  async function upload(texture) {
    const gl = renderer.getContext();
    const { width, height } = texture.image;
    const { from = texture.image, left = 0 } = texture.userData;
    const single = texture.format === RedFormat;
    const rows = Math.max(64, Math.floor(SLICE / (width * (single ? 1 : 4))));
    await nextFrame();
    texture.source.dataReady = false; // only makes room for it
    texture.needsUpdate = true;
    renderer.initTexture(texture);
    texture.source.dataReady = true;
    for (let y = 0; y < height; y += rows) {
      await nextFrame();
      const tall = Math.min(rows, height - y);
      renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(texture).__webglTexture);
      const cut = { UNPACK_FLIP_Y_WEBGL: false, UNPACK_PREMULTIPLY_ALPHA_WEBGL: false, UNPACK_ROW_LENGTH: from.width, UNPACK_SKIP_PIXELS: left, UNPACK_SKIP_ROWS: y };
      for (const name in cut) gl.pixelStorei(gl[name], cut[name]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, width, tall, single ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, from);
      for (const name of ['UNPACK_ROW_LENGTH', 'UNPACK_SKIP_PIXELS', 'UNPACK_SKIP_ROWS']) gl.pixelStorei(gl[name], 0);
      if (y + tall === height) gl.generateMipmap(gl.TEXTURE_2D);
      gl.flush();
    }
  }

  return {
    canvas: renderer.domElement,
    async prepare() {
      for (const texture of [west, east, coast, figure.texture]) {
        await upload(texture);
        step();
      }
      for (const picture of [land, shores]) picture.close();
      await pause();
      await Promise.all([renderer.compileAsync(world, camera), renderer.compileAsync(sky.scene, sky.camera)]);
      step();
    },
    resize(next) {
      size = next;
      const budget = weak ? 2.1e6 : next.wide ? 8.3e6 : 4.2e6;
      size.ratio = Math.min(Math.max(devicePixelRatio, 1), weak ? 1.75 : 3, Math.sqrt(budget / (next.width * next.height)));
      renderer.setPixelRatio(size.ratio);
      renderer.setSize(next.width, next.height, false);
      sky.resize(size);
      return landmarks();
    },
    // time: the story. clock: seconds, for all that moves by itself. drift: Earth's own turn since he arrived.
    draw({ time, clock, drift, settled, spin, words, lower, still }) {
      aim(time);
      const bend = lean(time);
      const eyes = camera.position.clone().sub(headAt(time, 0.9)).applyAxisAngle(X, bend);
      roll.setFromAxisAngle(X, turned(time) + drift);
      earth.quaternion.copy(spin).multiply(roll).multiply(facing);
      figure.root.position.set(0, Math.cos(bend) * GROUND, -Math.sin(bend) * GROUND);
      figure.root.rotation.x = -bend;
      const way = clamp((time - SET_OFF) / (ARRIVE - SET_OFF), 0, 1);
      figure.pose({
        travelled: walked(time) * WALK * GROUND * (1 - ROLL),
        walking: smoothstep(way, 0, 0.1) * (1 - smoothstep(way, 0.86, 1)),
        settled,
        time: clock,
        look: Math.atan2(eyes.y, eyes.z),
        still,
      });
      sky.update({ time: clock, words, lower, still });
      renderer.clear();
      renderer.render(sky.scene, sky.camera);
      renderer.clearDepth();
      renderer.render(world, camera);
    },
    // The point of Earth under a screen position; past the edge, the nearest one.
    grab(x, y, loose) {
      const ray = new Ray();
      ray.origin.copy(camera.position);
      ray.direction.set((x / size.width) * 2 - 1, 1 - (y / size.height) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      const point = ray.intersectSphere(new Sphere(new Vector3(), RADIUS), new Vector3()) ?? (loose ? ray.closestPointToPoint(new Vector3(), new Vector3()) : null);
      return point?.normalize() ?? null;
    },
    // Used once, while building the site, to save the still picture of this scene.
    snapshot(state) {
      sky.scene.visible = false;
      renderer.setClearColor('#050505', 0);
      this.draw(state);
      const picture = renderer.domElement.toDataURL('image/png');
      renderer.setClearColor('#050505', 1);
      sky.scene.visible = true;
      return picture;
    },
    dispose() { renderer.dispose(); },
  };
}
