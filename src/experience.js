// Experience: scrolling draws a streak of bacteria from role to role, and each role grows a colony.
import { layered } from './awards.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function setupExperience() {
  const trail = document.querySelector('.trail');
  if (!trail) return;
  const canvas = trail.querySelector('.culture');
  const plate = trail.querySelector('.plate');
  const roles = [...trail.querySelectorAll('.role')];
  const dishes = roles.map((role) => role.querySelector('.colony'));
  const words = roles.map((role) => role.querySelector('.role-text'));
  const ruler = trail.querySelector('.ruler');
  const rods = [...ruler.querySelectorAll('.rod')];
  const marker = ruler.querySelector('.ruler-now');
  const month = ruler.querySelector('.ruler-month');
  const cameBack = document.documentElement.classList.contains('returning');
  for (const role of roles) layered(role.querySelector('.turn'));

  // The ruler ends today, whenever the page is opened.
  const start = Number(ruler.dataset.start);
  const today = new Date();
  const span = Math.max(31, (today.getFullYear() - 2000) * 12 + today.getMonth() + 1 - start);
  ruler.style.setProperty('--span', span);
  for (const year of ruler.querySelectorAll('.ruler-years span')) year.hidden = Number(year.style.getPropertyValue('--from')) > span - 2;
  const starts = rods.map((rod) => Number(rod.dataset.from));
  const ends = rods.map((rod) => Number(rod.style.getPropertyValue('--to')) || span);

  if (!reduced.matches && !cameBack) {
    const watch = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        watch.unobserve(target);
        target.classList.replace('waiting', 'shown');
        setTimeout(() => target.classList.remove('shown'), 2400);
      }
    }, { rootMargin: '0px 0px -14% 0px' });
    for (const el of [...words, trail.querySelector('.trail-end')]) { el.classList.add('waiting'); watch.observe(el); }
  }

  let culture = null;
  let stops = [];
  const page = { y: scrollY }; // read once per scroll, because asking again mid-frame is slow
  let size = { width: 0, height: 0, screen: 0 };
  let head = 0;
  let begun = 0;
  let last = 0;
  let frame = 0;
  let active = -1;
  let shown = '';
  let touched = false;
  const mouse = { x: 0, y: 0 };

  const box = (el) => { // where an element is on the page, without its entrance animation
    let [x, y] = [0, 0];
    for (let e = el; e && e !== trail; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return { x, y, width: el.offsetWidth, height: el.offsetHeight };
  };

  function measure() {
    page.y = scrollY;
    const width = trail.clientWidth;
    const small = width < 700;
    size = { width, height: trail.offsetHeight, screen: innerHeight, foot: box(trail.querySelector('.trail-end')).y };
    const p = box(plate);
    size.first = p.y + p.height; // the first zigzag ends here
    size.rest = p.y + p.height * 0.94; // and the loop waits here
    stops = dishes.map((dish) => {
      const b = box(dish);
      return { form: dish.dataset.colony, x: b.x + b.width / 2, y: b.y + b.height / 2, R: (b.width / 2) * Number(dish.dataset.size) };
    });
    const zigzag = box(plate);
    const paths = [{ x: zigzag.x + zigzag.width / 2, y: zigzag.y }, { x: zigzag.x + zigzag.width / 2, y: zigzag.y + zigzag.height }];
    stops.forEach((stop, i) => {
      const text = box(words[i]);
      const half = small ? stop.R : Math.max(stop.R, text.height / 2);
      paths.push({ x: stop.x, y: Math.max(paths.at(-1).y + 40, stop.y - half * (small ? 0.9 : 0.8)) }, { x: stop.x, y: stop.y + stop.R * 0.75 });
      // On a phone the streak runs down the margin, beside the words.
      if (small) paths.push({ x: 15, y: text.y + 6 }, { x: 15, y: text.y + text.height });
      else if (text.height / 2 > stop.R) paths.push({ x: stop.x, y: stop.y + text.height / 2 });
    });
    const foot = box(trail.querySelector('.trail-end'));
    const parts = [...trail.querySelector('.trail-end').children].map(box);
    const left = Math.min(...parts.map((b) => b.x));
    const right = Math.max(...parts.map((b) => b.x + b.width));
    const text = { x: left, y: parts[0].y, width: right - left, height: parts.at(-1).y + parts.at(-1).height - parts[0].y };
    culture?.build({ width, plate: zigzag, stops, paths, field: { ...foot, text } });
    place(true);
  }

  // Keeps the canvas over the part of the page on screen.
  let top = -1;
  function place(again) {
    if (!culture) return false;
    const { width, height, screen } = size;
    const tall = Math.min(height, Math.round(screen * 1.6));
    const spare = (tall - screen) / 2;
    if (!again && top >= 0 && page.y >= Math.min(top + 8, height - tall) && page.y + screen <= top + tall - 8) return false;
    if (!again && top === clamp(Math.round(page.y - spare), 0, height - tall)) return false;
    top = clamp(Math.round(page.y - spare), 0, height - tall);
    const scale = Math.min(2, devicePixelRatio || 1, Math.sqrt(7e6 / (width * tall)));
    culture.window({ top, height: tall, width, scale });
    return true;
  }

  // How far down the page the loop should be. It waits at the end of the first zigzag.
  function wanted() {
    const low = size.screen * 0.62;
    return Math.min(culture?.ends.last ?? Infinity, page.y + low + (size.rest - low) * clamp(1 - page.y / low));
  }

  function choose(index) {
    if (index === active) return;
    for (const list of [roles, rods]) { list[active]?.classList.remove('on'); list[index]?.classList.add('on'); }
    rods[active]?.removeAttribute('aria-current');
    rods[index]?.setAttribute('aria-current', 'step');
    active = index;
  }

  // The role being read, and its month on the ruler.
  function follow() {
    const line = page.y + size.screen * 0.62;
    let index = -1;
    stops.forEach((stop, i) => { if (line > stop.y - size.screen * 0.1) index = i; });
    choose(index);
    if (index < 0) index = 0;
    const [here, next] = [stops[index], stops[index + 1]];
    // While a role is read, time runs through its own months; between roles it moves on to the next.
    const then = next ? starts[index + 1] : span - 0.5;
    const over = Math.min(then, ends[index] - 0.1);
    const nextY = next ? next.y - size.screen * 0.1 : here.y + size.screen * 0.5;
    const part = clamp((line - here.y) / (nextY - here.y));
    const time = part < 0.75 ? starts[index] + (over - starts[index]) * (part / 0.75) : over + (then - over) * (part - 0.75) * 4;
    const at = clamp(time, 0, span - 0.01);
    const whole = start + Math.floor(at + 0.02);
    const text = `${MONTHS[whole % 12]} ${2000 + Math.floor(whole / 12)}`;
    if (month.textContent !== text) month.textContent = text;
    const share = ((at / span) * 100).toFixed(2);
    if (share !== shown) {
      shown = share;
      marker.style.transform = `translateX(${share}%)`;
      month.style.transform = `translateX(-${share}%)`;
    }
    ruler.classList.toggle('up', line > stops[0].y - stops[0].R - size.screen * 0.3 && page.y + size.screen * 0.7 < size.foot);
  }

  function grow() {
    culture.colonies.forEach((colony) => { colony.want = clamp((head - colony.y + size.screen * 0.13) / (size.screen * 0.24)); });
    // The last colony is where the loop comes to rest.
    const final = culture.colonies.at(-1);
    if (head > final.y - 2) final.want = 1;
  }

  function tick(now) {
    const step = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    const { loop, ends } = culture;
    const before = loop.x;
    // On arrival the loop draws the first zigzag by itself.
    const opening = clamp((now - begun) / 1900);
    const target = opening < 1 ? ends.first + (wanted() - ends.first) * opening : wanted();
    head += (target - head) * (1 - Math.exp(-(opening < 1 ? 14 : 8.5) * step));
    // Along steep parts it takes the page's height slowly, so it never jumps across.
    loop.y = head;
    loop.x = culture.at(head);
    const small = size.width < 700;
    // The handle points away from the words.
    const first = head < size.first;
    const lean = first ? (small ? -0.35 : -0.85) : loop.x > size.width / 2 ? -0.85 : -2.3;
    loop.lean += (lean - loop.lean) * (1 - Math.exp(-3.2 * step));
    loop.sway += (clamp((loop.x - before) * -0.02, -0.4, 0.4) - loop.sway) * (1 - Math.exp(-9 * step));
    loop.heat += ((opening < 0.25 ? 1 : 0) - loop.heat) * (1 - Math.exp(-1.6 * step));
    loop.lift = clamp(loop.lift + (head > ends.last - 3 ? step : -step) * 1.3);
    if (mouse.on) Object.assign(culture.pointer, { x: mouse.x, y: mouse.y + page.y, on: true });
    else culture.pointer.on = false;
    grow();
    follow();
    place();
    culture.draw(step, head);
    if (!touched && opening > 0.02) { touched = true; culture.ripple(loop.x, loop.y, 60); }
    frame = requestAnimationFrame(tick);
  }

  function still() {
    if (place() !== false) culture.draw(0, Infinity);
  }
  function run() {
    if (!culture) return;
    cancelAnimationFrame(frame);
    frame = 0;
    if (reduced.matches) { culture.draw(0, Infinity); return; }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  measure();
  follow();
  // While the page moves by itself, every frame does this instead.
  addEventListener('scroll', () => { page.y = scrollY; if (!frame) follow(); if (reduced.matches && culture) still(); }, { passive: true });

  const started = import('./colony.js').then(({ createCulture }) => {
    culture = createCulture(canvas);
    if (!culture) return;
    measure();
    begun = performance.now() + 250;
    if (cameBack || page.y > size.screen * 0.3) {
      // Arriving in the middle of the page: what was passed has already grown.
      begun = -1e6;
      touched = true;
      head = wanted();
      culture.loop.heat = 0;
      grow();
      culture.settle(head);
    } else head = culture.ends.first;
    culture.loop.lean = size.width < 700 ? -0.35 : -0.85;
    run();
  });

  let timer = 0;
  new ResizeObserver(() => {
    if (trail.clientWidth === size.width && trail.offsetHeight === size.height) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      measure();
      follow();
      if (culture) { grow(); culture.settle(head); if (reduced.matches) culture.draw(0, Infinity); }
    }, 120);
  }).observe(trail);
  reduced.addEventListener('change', run);

  addEventListener('pointermove', (e) => { mouse.on = e.pointerType === 'mouse'; mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.on = false; });
  dishes.forEach((dish) => dish.addEventListener('click', (e) => { if (!reduced.matches) culture?.scatter(e.clientX, e.clientY + page.y); }));
  const stir = (i, on) => { const colony = culture?.colonies[i]; if (colony) colony.stirred = on; };
  [words, rods].forEach((list) => list.forEach((el, i) => {
    el.addEventListener('pointerenter', ({ pointerType }) => { if (pointerType === 'mouse') stir(i, 1); });
    el.addEventListener('pointerleave', () => stir(i, 0));
  }));
  return started;
}
