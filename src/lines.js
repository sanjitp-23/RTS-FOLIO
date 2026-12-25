// Direct lines: pointing at a line dials its number, as on the telephone above, and the bacteria in
// the middle of the dial swim into its sign. The dial can also be turned by hand.
import { layered } from './awards.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const FIRST = 60; // where hole 1 rests, in degrees from the top
const STEP = 30; // between two holes
const reach = (hole) => 104 - FIRST + STEP * hole; // how far a hole turns to the finger stop

export function setupLines() {
  const stage = document.querySelector('.line-stage');
  if (!stage) return;
  const lines = [...stage.querySelectorAll('.line')];
  const dial = stage.querySelector('.dial');
  const plate = dial.querySelector('.dial-plate');
  const numbers = [...dial.querySelectorAll('[data-line]')];
  const glass = dial.querySelector('.dial-dish');
  const canvas = glass.querySelector('canvas');
  for (const line of lines) layered(line.querySelector('.line-name'));

  let dish = null;
  let active = -1;
  let visible = false;
  let frame = 0;
  let last = 0;
  let turn = 0;
  let goal = 0;
  let held = null; // the hole a visitor turns by hand
  let touring = 0;

  if (!reduced.matches && !document.documentElement.classList.contains('returning')) {
    const watch = new IntersectionObserver((entries) => {
      let order = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        watch.unobserve(target);
        target.style.setProperty('--after', `${order++ * 90}ms`);
        target.classList.replace('waiting', 'shown');
        setTimeout(() => target.classList.remove('shown'), 2200);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    for (const el of [document.querySelector('.lines .boxed-heading'), ...lines, dial]) { el.classList.add('waiting'); watch.observe(el); }
  }

  function choose(index, turned) {
    if (index === active) return;
    for (const list of [lines, numbers]) { list[active]?.classList.remove('on'); list[index].classList.add('on'); }
    active = index;
    dish?.show(index, reduced.matches);
    if (reduced.matches) dish?.draw();
    else if (!turned) goal = reach(index);
  }

  function tick(now) {
    const step = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    if (!held) {
      if (goal) { // to the finger stop
        turn += Math.max(120 * step, (goal - turn) * (1 - Math.exp(-9 * step)));
        if (turn >= goal - 0.5) { turn = goal; goal = 0; }
      } else if (turn) turn = Math.max(0, turn - 250 * step); // and back, at a steady speed
    }
    plate.style.transform = `rotate(${turn.toFixed(2)}deg)`;
    dish.move(step);
    dish.draw();
    frame = requestAnimationFrame(tick);
  }
  function run() {
    const wanted = visible && dish && !reduced.matches;
    if (wanted && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    if (!wanted) {
      cancelAnimationFrame(frame);
      frame = turn = goal = 0;
      plate.style.transform = '';
      dish?.draw();
    }
  }
  function fit() {
    dish?.resize(glass.offsetWidth * Math.min(2, devicePixelRatio || 1));
    if (!frame) dish?.draw();
  }

  // Without a mouse, the dial shows every line once, then rests on the first.
  function tour() {
    if (touring || reduced.matches || matchMedia('(hover: hover)').matches) return;
    let next = 1;
    touring = setInterval(() => {
      if (!visible) return;
      choose(next % lines.length);
      if (next++ === lines.length) clearInterval(touring);
    }, 2600);
  }

  new IntersectionObserver(async (entries) => {
    visible = entries.at(-1).isIntersecting; // a quick jump can report twice; the last one counts
    if (visible && !dish) {
      const { createDish } = await import('./dish.js');
      dish ??= createDish(canvas, lines.map((line) => line.dataset.shape));
      if (!dish) return;
      fit();
      dish.show(Math.max(0, active), reduced.matches);
      dish.draw();
    }
    run();
  }).observe(dial);
  // The first number is dialled once the dial is really in view.
  const arrive = new IntersectionObserver((entries) => {
    if (!entries.at(-1).isIntersecting) return;
    arrive.disconnect();
    if (active < 0) choose(0);
    tour();
  }, { threshold: 0.45 });
  arrive.observe(dial);
  new ResizeObserver(fit).observe(glass);
  reduced.addEventListener('change', run);

  lines.forEach((line, i) => {
    line.addEventListener('pointerenter', ({ pointerType }) => { if (pointerType === 'mouse') choose(i); });
    line.addEventListener('focusin', () => choose(i));
  });

  // Turning it by hand: a click dials the number, a drag takes the hole round to the stop.
  const around = (e) => {
    const box = dial.getBoundingClientRect();
    return (Math.atan2(e.clientX - box.left - box.width / 2, box.top + box.height / 2 - e.clientY) * 180) / Math.PI;
  };
  dial.addEventListener('pointerdown', (e) => {
    clearInterval(touring);
    const box = dial.getBoundingClientRect();
    const out = Math.hypot(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2) / box.width;
    if (out < 0.26 || out > 0.48) return;
    const from = around(e);
    const hole = Math.round((((FIRST + turn - from) % 360) + 360) % 360 / STEP);
    if (hole > 9) return;
    held = { hole, from, start: turn, moved: 0, last: from };
    goal = 0;
    if (e.pointerType === 'touch') return; // a finger taps, so the page can still be scrolled
    e.preventDefault();
    dial.setPointerCapture(e.pointerId);
    dial.classList.add('held');
  });
  dial.addEventListener('pointermove', (e) => {
    if (dish && e.pointerType === 'mouse') {
      const box = glass.getBoundingClientRect();
      const [x, y] = [((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1];
      dish.pointer(x, y, Math.hypot(x, y) < 1.1);
    }
    if (!held || e.pointerType === 'touch') return;
    const at = around(e);
    held.moved += ((at - held.last + 540) % 360) - 180;
    held.last = at;
    if (!reduced.matches) turn = Math.max(0, Math.min(reach(held.hole), held.start + held.moved));
  });
  const letGo = (e) => {
    if (!held) return;
    const { hole, moved } = held;
    const tapped = Math.abs(moved) < 4;
    const full = turn > reach(hole) - 12;
    held = null;
    dial.classList.remove('held');
    if (e.type !== 'pointerup' || hole >= lines.length) return;
    if (tapped) { if (hole === active) goal = reduced.matches ? 0 : reach(hole); else choose(hole); } else if (full) choose(hole, true);
  };
  dial.addEventListener('pointerup', letGo);
  dial.addEventListener('pointercancel', letGo);
  dial.addEventListener('pointerleave', () => dish?.pointer(0, 0, false));
  glass.addEventListener('click', (e) => {
    if (reduced.matches || !dish) return;
    const box = glass.getBoundingClientRect();
    dish.drop(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
  });
}
