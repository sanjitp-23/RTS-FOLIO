// Draws the culture in three calls: the black plate with its opening, the tails, then the bodies.
const SIZE = 128; // pixels of one picture in the sheet
const UNITS = 104; // drawing units across it
const COLUMNS = 8;
const TAU = Math.PI * 2;
const INK = '#07100e';
export const KINDS = ['rod', 'pair', 'grapes', 'spiral'];
export const DISC = 20;
// Earth's own colours; coral is kept for the resistant ones.
const COLOURS = [['#f1f3ed', '#ffffff'], ['#3f9fe6', '#8fd0ff'], ['#67b52c', '#aee36c'], ['#e6a245', '#ffd793'], ['#f0543f', '#ff9d86']];

export function sheet() {
  const [width, height] = [SIZE * COLUMNS, SIZE * 4];
  const canvas = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width, height }) : new OffscreenCanvas(width, height);
  const pen = canvas.getContext('2d');
  pen.lineCap = pen.lineJoin = 'round';
  const line = (thick, colour, draw) => { pen.lineWidth = thick; pen.strokeStyle = colour; pen.beginPath(); draw(); pen.stroke(); };
  const ball = (x, y, r, colour) => { pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fillStyle = colour; pen.fill(); };
  const at = (i) => pen.setTransform(SIZE / UNITS, 0, 0, SIZE / UNITS, ((i % COLUMNS) + 0.5) * SIZE, (Math.floor(i / COLUMNS) + 0.5) * SIZE);
  COLOURS.forEach(([fill, light], c) => KINDS.forEach((kind, k) => {
    at(c * KINDS.length + k);
    if (kind === 'rod' || kind === 'pair') {
      const body = () => { pen.moveTo(-25, 0); pen.lineTo(25, 0); };
      line(34, INK, body);
      line(27, fill, body);
      if (kind === 'pair') line(3.5, INK, () => { pen.moveTo(0, -13); pen.quadraticCurveTo(-4, 0, 0, 13); }); // about to divide
      line(5, light, () => { pen.moveTo(-24, -6.5); pen.lineTo(kind === 'pair' ? -9 : 12, -6.5); });
      if (kind === 'pair') line(5, light, () => { pen.moveTo(10, -6.5); pen.lineTo(21, -6.5); });
    } else if (kind === 'grapes') {
      for (const [x, y] of [[-16, -9], [4, -18], [19, -2], [-5, 5], [-19, 15], [11, 17]]) {
        ball(x, y, 14.5, INK);
        ball(x, y, 11.4, fill);
        ball(x - 3.5, y - 4, 3, light);
      }
    } else {
      const wave = (up) => () => { for (let x = -36; x <= 36; x += 3) pen.lineTo(x, Math.sin(x / 7.2) * 9 + up); };
      line(20, INK, wave(0));
      line(13.5, fill, wave(0));
      line(3, light, wave(-3));
    }
  }));
  at(DISC);
  ball(0, 0, 44, '#fff');
  line(3, '#9aa39f', () => pen.arc(0, 0, 27, 0, TAU));
  return canvas;
}

const place = `#version 300 es
precision highp float;
uniform vec2 screen;
vec4 put(vec2 p) { return vec4(p.x / screen.x * 2. - 1., 1. - p.y / screen.y * 2., 0., 1.); }
vec2 turned(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
`;
const cell = `layout(location = 0) in vec4 where; layout(location = 1) in vec4 look;
`; // where: x, y, size, angle. look: picture, opacity, phase, tail
const plateShader = [`${place}void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`, `#version 300 es
precision highp float;
uniform vec4 door; uniform float ratio, tall; out vec4 ink;
void main() {
  vec2 p = vec2(gl_FragCoord.x, tall - gl_FragCoord.y) / ratio;
  float away = distance(p, door.xy) - door.z;
  float ring = door.w * (1. - smoothstep(.8, 2.2, abs(away)));
  float shut = smoothstep(-.6, .6, away);
  ink = mix(vec4(vec3(.0196) * shut, shut), vec4(.945, .953, .929, 1.), ring);
}`];
const tailShader = [`${place}${cell}uniform float clock; out vec4 colour;
void main() {
  float i = float(gl_VertexID / 2), side = float(gl_VertexID % 2) * 2. - 1.;
  vec2 p = vec2(-36. - i * 7., sin(clock * 13. + look.z - i * .95) * (2. + i * 1.1) + side * 1.7);
  gl_Position = look.w > 0. ? put(where.xy + turned(p, where.w) * where.z) : vec4(2., 2., 0., 1.);
  colour = vec4(look.w > 1.5 ? vec3(.94, .33, .25) : vec3(.6, .64, .62), 1.) * look.y;
}`, `#version 300 es
precision mediump float;
in vec4 colour; out vec4 ink; void main() { ink = colour; }`];
const bodyShader = [`${place}${cell}out vec2 spot; out float seen;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = put(where.xy + turned((corner - .5) * ${UNITS}., where.w) * where.z);
  spot = (vec2(mod(look.x, ${COLUMNS}.), floor(look.x / ${COLUMNS}.)) + corner) / vec2(${COLUMNS}., 4.);
  seen = look.y;
}`, `#version 300 es
precision mediump float;
uniform sampler2D sheet; in vec2 spot; in float seen; out vec4 ink; void main() { ink = texture(sheet, spot, -.6) * seen; }`];

export function createInk(canvas, most) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) return null;
  const program = ([vertex, fragment]) => {
    const made = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
    const spots = {};
    return { made, set: (name, ...values) => gl[`uniform${values.length}f`](spots[name] ??= gl.getUniformLocation(made, name), ...values) };
  };
  const [plate, tails, bodies] = [plateShader, tailShader, bodyShader].map(program);

  const numbers = new Float32Array(most * 8);
  const plain = gl.createVertexArray();
  const each = gl.createVertexArray();
  gl.bindVertexArray(each);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, numbers.byteLength, gl.DYNAMIC_DRAW);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    numbers,
    // door: x, y, radius of the opening, strength of its ring
    draw({ width, height, ratio, clock, count, door }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(plate.made);
      gl.bindVertexArray(plain);
      plate.set('door', ...door);
      plate.set('ratio', ratio);
      plate.set('tall', canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      gl.bindVertexArray(each);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, numbers, 0, count * 8);
      gl.useProgram(tails.made);
      tails.set('screen', width, height);
      tails.set('clock', clock);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 18, count);
      gl.useProgram(bodies.made);
      bodies.set('screen', width, height);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
  };
}
