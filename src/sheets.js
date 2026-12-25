// Draws the curved pictures of the Works page with WebGL.
// Each picture is a sheet wrapped around an upright cylinder. A sheet is
// described by a "pose"; bend() turns a point of the sheet into a point on screen.

export const RATIO = 870 / 1600; // height of every project picture, as a part of its width
const DEPTH = 0.225; // how quickly things shrink as they turn away
const COLUMNS = 64;

export const radiusFor = (arc) => (0.5 * (1 + DEPTH * (1 - Math.cos(arc / 2)))) / Math.sin(arc / 2);

// u and v run from -.5 to .5 across the picture. The shader below repeats this sum.
function bend(pose, view, u, v) {
  const angle = pose.turn + u * view.arc + pose.sway * (v * 0.18 + u * 0.1);
  const away = (1 - Math.cos(angle)) * (1 - 0.85 * pose.flat) + pose.flat * 0.115 * (u * pose.leanX + v * pose.leanY);
  const x = view.radius * Math.sin(angle) * (1 - 0.85 * pose.flat) + u * 0.85 * pose.flat;
  const y = pose.rise + v * RATIO + u * pose.sway * 0.062;
  const near = pose.size / (1 + DEPTH * away);
  return [view.width / 2 + x * near, view.centre + y * near];
}

// The box around a bent sheet, used to place its link and its notes.
export function boxOf(pose, view) {
  let [left, top, right, bottom] = [Infinity, Infinity, 0, -Infinity];
  for (let i = 0; i <= 12; i++) {
    for (const v of [-0.5, 0.5]) {
      const [x, y] = bend(pose, view, i / 12 - 0.5, v);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return { left, top, width: right - left, height: bottom - top };
}

const vertex = `#version 300 es
in vec2 at;
uniform vec4 pose;   // turn, rise, size, sway
uniform vec3 hold;   // flat, leanX, leanY
uniform vec2 curve;  // arc, radius
uniform vec3 view;   // width, height, centre
out vec2 spot;
out float away;
void main() {
  float angle = pose.x + at.x * curve.x + pose.w * (at.y * .18 + at.x * .1);
  float keep = 1. - .85 * hold.x;
  away = (1. - cos(angle)) * keep + hold.x * .115 * dot(at, hold.yz);
  float x = curve.y * sin(angle) * keep + at.x * .85 * hold.x;
  float y = pose.y + at.y * ${RATIO} + at.x * pose.w * .062;
  float deep = 1. + ${DEPTH} * away;
  spot = at + .5;
  gl_Position = vec4(2. * pose.z * x / view.x, (1. - 2. * view.z / view.y) * deep - 2. * pose.z * y / view.y, 0., deep);
}`;

const fragment = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform vec4 light;  // distance from the front, hover, glint position, glint strength
uniform vec2 state;  // picture loaded, small layout
in vec2 spot;
in float away;
out vec4 colour;
void main() {
  float side = smoothstep(.15, 1.2, light.x);
  float shade = 1. - (1. - state.y) * (side * .1 + smoothstep(.1, 1.7, away) * .16);
  float glint = (spot.x - .5 - light.z * .38) * 4.;
  shade += exp(-glint * glint) * light.w;
  float seen = (1. - smoothstep(1.02, 1.65, light.x)) * (1. - .5 * side * light.y);
  vec3 ink = mix(vec3(.078), texture(picture, spot, -.3).rgb, state.x);
  colour = vec4(mix(vec3(5. / 255.), ink * shade, seen), 1.);
}`;

// Starts building the drawing program. The graphics driver may finish it in the background.
function program(gl) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return made;
}

// Returns null when WebGL is missing; the page then shows the plain pictures.
// changed() is called when drawing can start, or with false if this device cannot do it.
export function createSheets(canvas, { light: weak, changed }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  let at;
  let textures;
  let grain;
  let ready = false;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');

  function build() {
    ready = false;
    const made = program(gl);
    const check = () => {
      if (gl.isContextLost()) return;
      if (parallel && !gl.getProgramParameter(made, parallel.COMPLETION_STATUS_KHR)) return void setTimeout(check, 16);
      ready = gl.getProgramParameter(made, gl.LINK_STATUS);
      if (ready) begin(made);
      changed(ready);
    };
    setTimeout(check);
  }
  function begin(made) {
    gl.useProgram(made);
    at = Object.fromEntries(['pose', 'hold', 'curve', 'view', 'light', 'state'].map((n) => [n, gl.getUniformLocation(made, n)]));
    const strip = new Float32Array(Array.from({ length: COLUMNS + 1 }, (_, i) => [i / COLUMNS - 0.5, -0.5, i / COLUMNS - 0.5, 0.5]).flat());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);
    const place = gl.getAttribLocation(made, 'at');
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.CULL_FACE); // hides the back of a sheet that turns right round
    gl.clearColor(5 / 255, 5 / 255, 5 / 255, 1);
    textures = new Map();
    grain = gl.getExtension('EXT_texture_filter_anisotropic');
  }
  build();

  function textureOf(card) {
    const { image } = card;
    let entry = textures.get(image);
    if (!entry) {
      entry = { texture: gl.createTexture(), from: '' };
      textures.set(image, entry);
      gl.bindTexture(gl.TEXTURE_2D, entry.texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (grain) gl.texParameterf(gl.TEXTURE_2D, grain.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(grain.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    gl.bindTexture(gl.TEXTURE_2D, entry.texture);
    if (image.complete && image.naturalWidth && entry.from !== image.currentSrc) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, card.unpacked ?? image);
      card.unpacked?.close();
      card.unpacked = null;
      gl.generateMipmap(gl.TEXTURE_2D);
      entry.from = image.currentSrc;
    }
  }

  return {
    canvas,
    get ready() { return ready; },
    restore: build,
    prepare: (card) => ready && textureOf(card), // sends a picture to the graphics card before it is needed
    resize(width, height) {
      const budget = weak ? 2.1e6 : 8.3e6;
      const sharp = Math.min(Math.max(devicePixelRatio, 1), weak ? 2 : 3, Math.sqrt(budget / (width * height)));
      canvas.width = Math.round(width * sharp);
      canvas.height = Math.round(height * sharp);
    },
    // sheets: farthest first, so the front picture is painted last
    draw(sheets, view, hover) {
      if (!ready) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(at.curve, view.arc, view.radius);
      gl.uniform3f(at.view, view.width, view.height, view.centre);
      for (const card of sheets) {
        const { pose: p, distance, shown } = card;
        textureOf(card);
        gl.uniform4f(at.pose, p.turn, p.rise, p.size, p.sway);
        gl.uniform3f(at.hold, p.flat, p.leanX, p.leanY);
        gl.uniform4f(at.light, distance, hover, p.leanX, 0.13 * Math.abs(p.sway) + 0.09 * hover);
        gl.uniform2f(at.state, shown, view.small ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);
      }
    },
  };
}
