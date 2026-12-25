// Achievements: lines draw themselves, titles roll over into italic, and a petri dish follows
// the award that is being read. A mouse chooses the award; otherwise scrolling does.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const lettersOf = (text) => {
  let n = 0;
  return text.split(' ').map((word) => {
    const el = Object.assign(document.createElement('span'), { className: 'word' });
    for (const letter of word) {
      const span = Object.assign(document.createElement('span'), { textContent: letter });
      span.style.setProperty('--n', n++);
      el.append(span);
    }
    return el;
  }).flatMap((el, i) => (i ? [' ', el] : [el]));
};

// The title as two layers of letters, upright and italic, that roll past each other.
export function layered(title, tag = 'span') {
  const text = title.textContent;
  const spoken = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: text });
  const layers = ['upright', 'slanted'].map((name) => {
    const el = Object.assign(document.createElement(tag), { className: name });
    el.setAttribute('aria-hidden', 'true');
    el.append(...lettersOf(text));
    return el;
  });
  title.replaceChildren(spoken, ...layers);
}

export function setupAwards() {
  const stage = document.querySelector('.award-stage');
  if (!stage) return;
  const heading = document.querySelector('.achievements .boxed-heading');
  const list = stage.querySelector('.award-list');
  const rows = [...stage.querySelectorAll('.award')];
  const glass = stage.querySelector('.dish');
  const canvas = glass.querySelector('canvas');
  for (const row of rows) layered(row.querySelector('h3'));

  // The entrance, once. Coming back with the Back button shows everything at once.
  if (!reduced.matches && !document.documentElement.classList.contains('returning')) {
    const watch = new IntersectionObserver((entries) => {
      let order = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        watch.unobserve(target);
        target.style.setProperty('--after', `${order++ * 110}ms`);
        target.classList.replace('waiting', 'shown');
        setTimeout(() => target.classList.remove('shown'), 2400);
      }
    }, { rootMargin: '0px 0px -6% 0px' });
    for (const el of [heading, ...rows, glass]) { el.classList.add('waiting'); watch.observe(el); }
  }

  let dish = null;
  let active = -1;
  let hovered = false;
  let frame = 0;
  let last = 0;
  let visible = false;
  let places = [];
  let room = 0;
  const at = { y: 0, vy: 0, to: 0, tiltX: 0, tiltY: 0, wantX: 0, wantY: 0 };

  function choose(index) {
    if (index === active) return;
    rows[active]?.classList.remove('on');
    rows[index].classList.add('on');
    active = index;
    at.to = places[index] ?? 0;
    dish?.show(index, reduced.matches);
    if (reduced.matches) settle();
  }
  // As the list passes, each award gets its turn, the last one included.
  function byScroll() {
    if (hovered) return;
    const { top, height } = list.getBoundingClientRect();
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    const start = innerHeight * (height < innerHeight ? 0.32 : 0.45);
    const end = Math.max(innerHeight * 0.6 - height, top - left + 2);
    const part = (start - top) / Math.max(1, start - end);
    choose(Math.max(0, Math.min(rows.length - 1, Math.floor(part * rows.length))));
  }
  function place() {
    glass.style.setProperty('--y', `${at.y.toFixed(2)}px`);
    glass.style.setProperty('--roll', `${((at.y / (glass.offsetWidth || 1)) * 115).toFixed(2)}deg`);
    glass.style.setProperty('--tilt', `${at.tiltX.toFixed(2)}deg`);
    glass.style.setProperty('--lean', `${at.tiltY.toFixed(2)}deg`);
  }
  function settle() {
    Object.assign(at, { y: at.to, vy: 0, tiltX: 0, tiltY: 0 });
    place();
    dish?.draw();
  }
  function measure() {
    const size = glass.offsetWidth;
    room = Math.max(0, list.offsetHeight - size);
    places = rows.map((row) => Math.max(0, Math.min(room, row.offsetTop + row.offsetHeight / 2 - size / 2)));
    at.to = places[Math.max(0, active)];
    dish?.resize(size * Math.min(2, devicePixelRatio || 1));
    if (!frame) settle();
  }
  function tick(now) {
    const step = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    at.vy += ((at.to - at.y) * 62 - at.vy * 12.5) * step;
    at.y += at.vy * step;
    const ease = 1 - Math.exp(-8 * step);
    at.tiltX += (at.wantX - at.tiltX) * ease;
    at.tiltY += (at.wantY - at.tiltY) * ease;
    place();
    dish.move(step);
    dish.draw();
    frame = requestAnimationFrame(tick);
  }
  function run() {
    const wanted = visible && dish && !reduced.matches;
    if (wanted && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    if (!wanted && frame) { cancelAnimationFrame(frame); frame = 0; settle(); }
  }

  measure();
  at.y = at.to;
  byScroll();
  settle();
  new ResizeObserver(() => { measure(); byScroll(); }).observe(list);
  addEventListener('scroll', byScroll, { passive: true });
  reduced.addEventListener('change', () => { dish?.show(active, true); run(); settle(); });

  // The dish is made when the list comes near.
  new IntersectionObserver(async (entries) => {
    visible = entries.at(-1).isIntersecting; // a quick jump can report twice; the last one counts
    if (visible && !dish) {
      const { createDish } = await import('./dish.js');
      dish ??= createDish(canvas, rows.map((row) => row.dataset.shape));
      if (!dish) return;
      measure();
      dish.show(active, reduced.matches);
      settle();
    }
    run();
  }, { rootMargin: '30% 0px' }).observe(stage);

  rows.forEach((row, i) => row.addEventListener('pointerenter', ({ pointerType }) => {
    hovered = pointerType === 'mouse';
    stage.classList.toggle('hovering', hovered);
    choose(i);
  }));
  stage.addEventListener('pointerleave', () => {
    hovered = false;
    stage.classList.remove('hovering');
    Object.assign(at, { wantX: 0, wantY: 0 });
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !dish) return;
    const box = glass.getBoundingClientRect();
    const [x, y] = [(e.clientX - box.left) / box.width * 2 - 1, (e.clientY - box.top) / box.height * 2 - 1];
    Object.assign(at, { wantX: Math.max(-1, Math.min(1, -y / 2)) * 13, wantY: Math.max(-1, Math.min(1, x / 2)) * 13 });
    dish.pointer(x, y, Math.hypot(x, y) < 1.2);
  });
  glass.addEventListener('pointerleave', () => dish?.pointer(0, 0, false));
  glass.addEventListener('click', (e) => {
    if (reduced.matches || !dish) return;
    const box = glass.getBoundingClientRect();
    dish.drop((e.clientX - box.left) / box.width * 2 - 1, (e.clientY - box.top) / box.height * 2 - 1);
  });
}
