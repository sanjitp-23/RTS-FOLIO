// The headline and the two lines under it. "Microbiology" comes forward from the depth as one
// word; then the left part slides away, then the right part, leaving a gap as wide as the figure.
// "Researcher" writes itself out under "biology" as he arrives, and the sentence follows.
import { OPEN, START, ARRIVE } from './times.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => { const v = clamp01(t); return v * v * v * (v * (v * 6 - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const LINE_TIME = 1.1; // the line fades in over the last 1.1 story seconds
const UNSEEN = 0.0015; // too faint to see, but drawn, so the first scroll never waits for the letters
const BASE = 0.755; // its baseline, from the top of its line
const TIDY = 2.2 * 1.35; // the sentence reads best on two lines
const NOWHERE = { left: -99, right: -98, top: -99, bottom: -98 };

export function createWords(home) {
  const title = home.querySelector('.home-title');
  const [left, right, role] = title.children;
  title.setAttribute('aria-label', title.textContent.trim()); // read as words, not letter by letter
  role.innerHTML = [...role.textContent].map((letter) => `<span>${letter}</span>`).join('');
  const letters = [...role.children];
  const line = home.querySelector('.home-line');
  let shape; // word widths at 1px
  let name; // the width of "Researcher" at 1px
  let plan;
  let boxes = [];

  function measure() {
    title.classList.add('set');
    const wide = (el) => { el.style.fontSize = '100px'; el.style.transform = 'none'; return el.offsetWidth / 100; };
    shape = [wide(left), wide(right)];
    name = wide(role);
  }

  // Finds the biggest size for the sentence that fits on two lines (three if two would be too
  // small) and still clears the header, his head or Earth.
  function fitLine({ width, height, globe, wide, side }, { headTop, column, foot, margin }) {
    const header = document.querySelector('.site-header');
    const under = header.offsetTop + header.offsetHeight;
    const most = side ? 18 : width >= 900 ? Math.max(26, Math.min(56, width * 0.022, height * 0.055)) : 24;
    const set = (font, room) => {
      Object.assign(line.style, { fontSize: `${font}px`, width: `${room}px` });
      return line.offsetHeight;
    };
    if (!side && width < 900) {
      line.style.textAlign = 'center';
      const room = Math.min(600, width - margin * 2);
      for (const lines of [TIDY, 9]) for (let font = most; font >= 13; font -= 0.25) {
        const tall = set(font, room);
        const gap = Math.min(24, (headTop - under - tall) / 2);
        if (tall > font * lines || gap < 10) continue;
        const top = Math.max(under + gap, Math.min(height * 0.205 + Math.min(16, height * 0.018), headTop - gap - tall));
        return { left: (width - room) / 2, top, width: room, height: tall, follows: false };
      }
    }
    line.style.textAlign = 'left';
    const radius = globe.diameter / 2;
    let spot;
    for (const lines of [TIDY, 9]) for (let font = most; font >= 13; font -= 0.25) {
      const tall = set(font, column.width);
      if (tall > font * lines) continue;
      // Its last line stands on the same baseline as "Researcher", if there is room for that.
      const top = Math.max(foot - tall + font * 0.42, column.top);
      const words = document.createRange();
      words.selectNodeContents(line);
      const origin = line.getBoundingClientRect();
      const clear = [...words.getClientRects()].every((r) => {
        const off = column.left + r.right - origin.left - width / 2;
        const ground = Math.abs(off) >= radius ? Infinity : globe.crown + radius - Math.sqrt(radius * radius - off * off);
        return top + r.bottom - origin.top <= ground - 6;
      });
      spot = { left: column.left, top, width: column.width, height: tall, follows: true };
      if (clear && top + tall <= height - 12) return spot;
    }
    return spot;
  }

  return {
    get boxes() { return boxes; },
    resize(size, { appears, headTop }) {
      if (!shape) measure();
      const { width, height, globe, phone, wide, side } = size;
      const margin = width * (phone ? 0.055 : wide ? 0.042 : 0.045);
      const figure = ((1.14 * (wide ? 0.838 : 1) * globe.diameter) / 10.6) * (wide ? 1.08 : 1.18);
      const air = Math.max(phone ? 12 : 22, width * (wide ? 0.023 : 0.02));
      const long = Math.max(...shape);
      const base = Math.min(width / 2 - figure / 2 - air - margin, height * 0.38 * Math.min(...shape)) / long;
      // The shorter half is set a little bigger, so both sides feel equally strong.
      const sizes = shape.map((w) => base * Math.min(1.12, long / w));
      const together = Math.min(base * (phone ? 1.15 : 1), (width - margin * 2) / (shape[0] + shape[1]));
      // "Researcher" is exactly as wide as "biology" and sits just under the tails of g and y.
      const nameSize = (shape[1] * sizes[1]) / name;
      const drop = sizes[1] * 0.57 + nameSize * BASE; // from the middle of the headline to its baseline
      // The headline rises a little where "Researcher" would otherwise touch Earth.
      const radius = globe.diameter / 2;
      const off = figure / 2 + air;
      const ground = globe.crown + radius - Math.sqrt(radius * radius - off * off);
      const middle = Math.min(height * (side ? 0.46 : wide ? 0.375 : phone ? 0.49 : 0.44), ground - nameSize * 0.13 - drop);
      plan = {
        width, middle, sizes, together, appears, role: nameSize,
        roleTop: middle + sizes[1] * 0.57,
        ends: [width / 2 - figure / 2 - air - shape[0] * sizes[0], width / 2 + figure / 2 + air],
      };
      const foot = middle + drop;
      // The asteroid floats clear below it.
      const unit = globe.diameter / 10.6;
      plan.rock = Math.max(height * (wide ? 0.145 : phone ? 0 : 0.08), foot + unit * 0.42 + 18 - (globe.crown - 1.15 * unit));
      left.style.fontSize = `${sizes[0]}px`;
      right.style.fontSize = `${sizes[1]}px`;
      role.style.fontSize = `${plan.role}px`;
      plan.line = fitLine(size, { headTop, margin, foot, column: { left: plan.ends[0], top: middle + sizes[0] * 0.5 + (wide ? 16 : 6), width: shape[0] * sizes[0] } });
    },
    get rock() { return plan.rock; },
    update(time) {
      // The right half has to cross the middle, so it is gone before his head gets that high.
      const first = Math.max(START, plan.appears - 1.1);
      const parts = [1 - (1 - ease((time - first) / (ARRIVE - first))) ** 3, 1 - (1 - ease((time - plan.appears + 0.5) / 3.9)) ** 2];
      title.classList.toggle('moving', time < ARRIVE);
      // Before that, the whole word grows out of the dark above Earth.
      const near = ease((time - OPEN - 0.15) / (START - OPEN - 0.15));
      const zoom = mix(0.4, 1, near);
      const rise = (1 - near) * plan.sizes[0] * 0.7;
      const begin = (plan.width - (shape[0] + shape[1]) * plan.together) / 2;
      const starts = [begin, begin + shape[0] * plan.together];
      boxes = [left, right].map((el, i) => {
        const font = mix(plan.together, plan.sizes[i], parts[1]) * zoom;
        const x = plan.width / 2 + (mix(starts[i], plan.ends[i], parts[i]) - plan.width / 2) * zoom;
        const y = plan.middle - font / 2 + rise;
        el.style.opacity = Math.max(UNSEEN, near);
        el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${font / plan.sizes[i]})`;
        return near > 0.01 ? { left: x, right: x + shape[i] * font * near, top: y, bottom: y + font * near } : NOWHERE;
      });
      const shown = ease((time - ARRIVE + LINE_TIME) / LINE_TIME);
      const { left: x, top, width, height, follows } = plan.line;
      const at = follows ? boxes[0].left : x;
      const y = top + (1 - shown) * 6;
      line.style.opacity = shown;
      line.style.transform = `translate3d(${at}px, ${y}px, 0)`;
      boxes.push(shown > 0.01 ? { left: at, right: at + width, top: y, bottom: y + height } : NOWHERE);
      const named = ease((time - ARRIVE + 2.6) / 2.3);
      const spot = { left: boxes[1].left, top: plan.roleTop };
      // One letter after another, each overlapping the next, like handwriting.
      letters.forEach((letter, i) => { letter.style.opacity = Math.max(UNSEEN, ease((named - (i / letters.length) * 0.62) / 0.4)); });
      role.style.transform = `translate3d(${spot.left}px, ${spot.top}px, 0)`;
      boxes.push(named > 0.01 ? { ...spot, right: spot.left + name * plan.role * named, bottom: spot.top + plan.role } : NOWHERE);
    },
  };
}
