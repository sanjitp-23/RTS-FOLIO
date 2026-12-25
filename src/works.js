import { createSheets, boxOf, radiusFor, RATIO } from './sheets.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const smooth = (t) => t * t * (3 - 2 * t);

const OPENING = 1450; // ms for the spiral to unwind when the page opens
const EDGE = 1.65; // sheets farther than this from the front are out of sight

// Sizes for the three arrangements. works.css decides which one is in use.
function measure(stage, layout, edge) {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const plans = {
    wide: { card: Math.min(width * 0.49, height * 0.735), arc: 1.04, overlap: 0.075, centre: 0.45, pitch: 0.34, side: 0.84, lift: 0.065, top: 108, bottom: 32 },
    short: { card: Math.min(width * 0.39, height * 1.035), arc: 1.04, overlap: 0.075, centre: 0.475, pitch: 0.31, side: 0.67, lift: 0.065, top: 6, bottom: 6 },
    tall: { card: Math.min((width - 2 * edge) * 0.86, height * 0.985), arc: 1.28, overlap: 0.34, centre: 0.5, side: 0.78, lift: 0.025, top: 6, bottom: 6 },
  };
  const plan = plans[layout] ?? plans.wide;
  plan.pitch ??= clamp((0.53 * height) / plan.card - 0.29, 0.255, 0.58);
  return { ...plan, width, height, centre: height * plan.centre, radius: radiusFor(plan.arc), small: layout !== 'wide' };
}

// Where a sheet goes. offset 0 is the front picture, 1 the next, -1 the one before.
function poseOf(offset, view, { hover, sway, leanX, leanY, wound }) {
  const front = Math.exp(-5 * offset * offset);
  const lifted = front * hover;
  const back = (1 - front) * hover; // the others step back while the front one is lifted
  const past = clamp((Math.abs(offset) - 1) / (EDGE - 1), 0, 1);
  const rise = (view.pitch + 0.065 * back) * offset * (1 - 0.48 * wound) + 0.46 * wound;
  const half = RATIO / 2 + Math.abs(sway) * 0.031;
  const scale = (view.side + (1 - view.side) * front) * (1 - 0.5 * past * past) * (1 - 0.045 * Math.abs(sway) - 0.34 * wound + view.lift * lifted - 0.13 * back);
  // Never past the top or bottom margin.
  const size = Math.min(view.card * scale, (view.centre - view.top) / Math.max(0.01, half - rise), (view.height - view.centre - view.bottom) / Math.max(0.01, half + rise));
  return { turn: -offset * (view.arc - view.overlap + 0.105 * back), rise, size, sway, flat: lifted, leanX, leanY };
}

export function setupWorks() {
  const spiral = document.querySelector('.spiral');
  if (!spiral) return;
  const stage = spiral.querySelector('.stage');
  const status = spiral.querySelector('.spiral-status');
  const captions = [...spiral.querySelectorAll('.caption')];
  const notes = [...stage.querySelectorAll('.sheet-notes')];
  const cards = [...stage.querySelectorAll('.sheet')].map((link) => ({ link, image: link.querySelector('img'), offset: 0, shown: 0 }));
  const count = cards.length;
  const wrap = (n) => ((n % count) + count) % count;
  const nearest = (n, to) => wrap(n - to + count / 2) - count / 2; // shortest way round the loop

  // Coming from a project ("Works" link or Back button): start at that project.
  const here = new URL(location.href);
  const cameBack = document.documentElement.classList.contains('returning');
  const wanted = (cameBack && history.state?.project) || here.searchParams.get('project');
  const from = cards.findIndex(({ link }) => link.dataset.project === wanted);
  if (here.searchParams.has('project')) {
    here.searchParams.delete('project');
    history.replaceState({ ...history.state, project: from < 0 ? undefined : wanted }, '', here);
  }

  const weak = (navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;
  const saving = weak || navigator.connection?.saveData;
  let sheets;
  let drawing = true; // false once we know this device cannot draw the curved pictures
  stage.classList.add('drawn');
  function startDrawing() {
    const canvas = stage.querySelector('canvas');
    const changed = (able) => {
      drawing = able;
      stage.classList.toggle('drawn', able);
      resize();
    };
    sheets = createSheets(canvas, { light: weak, changed });
    if (!sheets) return changed(false);
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      drawing = false;
      stage.classList.remove('drawn');
    });
    canvas.addEventListener('webglcontextrestored', () => sheets.restore());
  }

  let view;
  let active = Math.max(0, from);
  let place = active; // where the spiral is now
  let target = active; // where it is heading
  let speed = 0;
  let opened = still.matches || cameBack || from >= 0 ? OPENING : 0;
  const now = { hover: 0, leanX: 0, leanY: 0 };
  const mouse = { hover: 0, leanX: 0, leanY: 0 };
  let menuOpen = false;
  let frame = 0;
  let last = 0;

  const asleep = () => menuOpen || document.hidden;
  const wake = () => {
    if (frame || asleep() || !view) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  };

  /* Pictures */

  function load(card, important) {
    const { image } = card;
    if (!image.dataset.srcset) return;
    image.sizes = saving ? '400px' : `${Math.ceil(view.card * 1.1)}px`;
    image.fetchPriority = important ? 'high' : 'low';
    image.srcset = image.dataset.srcset;
    delete image.dataset.srcset;
    image.decode()
      // Unpacks the picture in the background, so sending it to the graphics card is quick.
      .then(async () => { if (drawing) card.unpacked = await createImageBitmap(await (await fetch(image.currentSrc)).blob()); })
      .catch(() => {})
      .then(() => {
        card.arrived = true;
        if (drawing) sheets?.prepare(card);
        wake();
      });
  }
  function loadAround() {
    for (const [i, card] of cards.entries()) if (Math.abs(nearest(i, active)) <= 1) load(card, i === active);
  }

  /* Which project is in front */

  function show(index, direction = 0) {
    active = index;
    for (const [i, { link }] of cards.entries()) {
      const front = i === index;
      const distance = Math.abs(nearest(i, index));
      link.classList.toggle('front', front);
      link.tabIndex = front ? 0 : -1;
      link.toggleAttribute('inert', distance > 1);
      captions[i].inert = !front;
      captions[i].classList.toggle('on', front);
      notes[i].hidden = !front;
    }
    history.replaceState({ ...history.state, project: cards[index].link.dataset.project }, '');
    if (!direction) return;
    status.textContent = `${captions[index].querySelector('h2').textContent}, ${index + 1} of ${count}`;
    if (!still.matches) {
      captions[index].getAnimations().forEach((a) => a.cancel());
      captions[index].animate(
        [{ opacity: 0.05, transform: `translateY(${direction * 12}px)` }, { opacity: 1, transform: 'none' }],
        { duration: 370, easing: 'cubic-bezier(.19, 1, .28, 1)' },
      );
    }
    loadAround();
  }

  /* Movement */

  function paint() {
    const wound = (1 - opened / OPENING) ** 3;
    const sway = still.matches ? 0 : Math.tanh(speed * 0.24);
    const mood = { ...now, sway, wound };
    const seen = [];
    for (const [i, card] of cards.entries()) {
      card.offset = nearest(i, place - 1.35 * wound);
      card.distance = Math.abs(card.offset);
      card.link.hidden = card.distance >= EDGE;
      if (card.link.hidden) continue;
      card.pose = poseOf(card.offset, view, mood);
      const box = boxOf(card.pose, view);
      card.link.style.zIndex = Math.round(100 - card.distance * 25);
      card.link.style.transform = `translate(${box.left}px, ${box.top}px) scale(${box.width / view.card}, ${box.height / (view.card * RATIO)})`;
      if (i === active) {
        const note = notes[i];
        note.style.opacity = Math.max(0, 1 - card.distance * 5);
        note.style.transform = `translate(${box.left}px, ${box.top}px)`;
        note.style.width = `${box.width}px`;
        note.style.height = `${box.height}px`;
      }
      seen.push(card);
    }
    if (drawing) sheets?.draw(seen.sort((a, b) => b.distance - a.distance), view, now.hover);
  }

  function tick(time) {
    frame = 0;
    if (asleep()) return;
    const step = last ? Math.min(0.064, (time - last) / 1000) : 1 / 60;
    last = time;
    let busy = false;

    // The spiral waits, wound up, until the first picture has arrived.
    const ready = cards[active].arrived && (!drawing || sheets?.ready);
    if (ready && opened < OPENING) opened = Math.min(OPENING, opened + step * 1000);
    if (ready && opened < OPENING) busy = true;

    // A spring without overshoot; much tighter while a finger or mouse holds it.
    const pull = grip?.moving ? 38 : 10.6;
    const gap = place - target;
    const carry = speed + pull * gap;
    const fade = Math.exp(-pull * step);
    place = target + (gap + carry * step) * fade;
    speed = (speed - pull * carry * step) * fade;
    const settled = still.matches || (Math.abs(place - target) < 5e-4 && Math.abs(speed) < 5e-3);
    if (settled) {
      place = target;
      speed = 0;
    } else busy = true;

    const index = wrap(Math.round(place));
    if (index !== active) {
      const focused = document.activeElement === cards[active].link;
      show(index, Math.sign(nearest(index, active)));
      if (focused) cards[index].link.focus({ preventScroll: true });
    }

    for (const key of ['hover', 'leanX', 'leanY']) {
      const left = mouse[key] - now[key];
      if (still.matches || Math.abs(left) < 0.002) now[key] = mouse[key];
      else {
        now[key] += left * (1 - Math.exp(-(key === 'hover' && settled ? 8.5 : 16) * step));
        busy = true;
      }
    }
    for (const card of cards) {
      if (card.shown >= 1 || !card.arrived || !card.image.naturalWidth) continue;
      card.shown = still.matches ? 1 : Math.min(1, card.shown + step * 5);
      busy = true;
    }

    paint();
    if (busy) frame = requestAnimationFrame(tick);
  }

  function letGo() {
    if (!mouse.hover) return;
    mouse.hover = mouse.leanX = mouse.leanY = 0;
    wake();
  }
  function move(by) {
    clearTimeout(resting);
    resting = 0;
    letGo();
    target = Math.round(target) + by;
    wake();
  }

  /* Wheel and trackpad: one gesture moves one project, then it clicks into place. */

  let resting = 0;
  let began = 0;
  stage.parentElement.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey || !e.deltaY) return;
    e.preventDefault();
    if (grip || asleep()) return;
    letGo();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.height : 1);
    const amount = pixels / clamp(view.height * 0.37, 220, 380);
    if (!resting) began = Math.round(target);
    if (!still.matches) target = clamp(target + clamp(amount, -1.35, 1.35), place - 3.5, place + 3.5);
    else if (!resting) target += Math.sign(amount);
    clearTimeout(resting);
    resting = setTimeout(() => {
      resting = 0;
      const moved = target - began;
      target = began + (Math.abs(moved) > 0.105 ? Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved))) : 0);
      wake();
    }, 115);
    wake();
  }, { passive: false });

  /* Drag, on mouse and touch */

  let grip = null;
  let dragged = false;
  spiral.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button || asleep()) return;
    dragged = false;
    grip = { id: e.pointerId, start: e.clientY, y: e.clientY, time: e.timeStamp, pace: 0, from: place, stride: clamp(view.card * view.pitch, 126, 330), moving: false };
  });
  spiral.addEventListener('pointermove', (e) => {
    if (!grip) return hoverOver(e);
    if (e.pointerId !== grip.id) return;
    const pulled = grip.start - e.clientY;
    if (!grip.moving) {
      if (Math.abs(pulled) < 6) return;
      letGo();
      clearTimeout(resting);
      resting = 0;
      grip.moving = true;
      spiral.setPointerCapture(e.pointerId);
      spiral.classList.add('held');
    }
    grip.pace = (grip.pace + (grip.y - e.clientY) / Math.max(8, e.timeStamp - grip.time)) / 2;
    grip.y = e.clientY;
    grip.time = e.timeStamp;
    if (!still.matches) target = grip.from + pulled / grip.stride;
    wake();
  });
  function release(e, cancelled) {
    if (e.pointerId !== grip?.id) return;
    const { moving, start, y, time, pace, from: origin, stride } = grip;
    grip = null;
    if (!moving) return;
    spiral.classList.remove('held');
    dragged = true;
    const flick = cancelled || e.timeStamp - time > 90 ? 0 : clamp((pace * 58) / stride, -0.8, 0.8);
    const moved = (start - y) / stride + flick;
    target = Math.round(origin + moved);
    if (Math.abs(moved) > 0.2 && target === Math.round(origin)) target += Math.sign(moved);
    wake();
  }
  // A swipe never scrolls the page, so a quick tap straight after still counts as a tap.
  spiral.addEventListener('touchmove', (e) => { if (grip?.moving && e.touches.length === 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  spiral.addEventListener('pointerup', (e) => release(e));
  spiral.addEventListener('pointercancel', (e) => release(e, true));
  spiral.addEventListener('pointerleave', () => {
    if (!grip?.moving) grip = null;
    letGo();
  });

  /* Hover: the front picture flattens, comes forward and leans to the mouse. */

  function hoverOver(e) {
    if (e.pointerType !== 'mouse' || still.matches || Math.abs(speed) > 0.05 || !e.target.closest('.sheet.front')) return letGo();
    const area = stage.getBoundingClientRect();
    mouse.leanX = clamp((2 * (e.clientX - area.left - view.width / 2)) / view.card, -1, 1);
    mouse.leanY = clamp((2 * (e.clientY - area.top - view.centre)) / (view.card * RATIO), -1, 1);
    mouse.hover = 1;
    wake();
  }

  /* Clicks and keys */

  for (const [i, { link }] of cards.entries()) {
    link.addEventListener('click', (e) => {
      if (dragged && e.detail) {
        e.preventDefault();
        dragged = false;
        return;
      }
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      // A picture behind comes to the front first; the front one opens.
      if (i !== active || (e.detail && cards[i].distance > 0.12)) {
        e.preventDefault();
        move(nearest(i, Math.round(target)));
      }
    });
  }
  addEventListener('keydown', (e) => {
    if (asleep() || grip || e.ctrlKey || e.metaKey || e.altKey) return;
    const steps = { ArrowUp: -1, ArrowLeft: -1, PageUp: -1, ArrowDown: 1, ArrowRight: 1, PageDown: 1, Home: nearest(0, Math.round(target)), End: nearest(count - 1, Math.round(target)) };
    if (!Object.hasOwn(steps, e.key)) return;
    e.preventDefault();
    move(steps[e.key]);
  });

  /* Opening a project: the front picture itself grows into the next page. */

  const openingProject = (url) => url && new URL(url).pathname === new URL(cards[active].link.href).pathname;
  addEventListener('pageswap', (e) => {
    if (e.viewTransition && openingProject(e.activation?.entry?.url)) {
      cards[active].image.classList.add('flying');
      e.viewTransition.finished.finally(() => cards[active].image.classList.remove('flying'));
    }
  });
  spiral.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (e.defaultPrevented || !link || !openingProject(link.href) || 'CSSViewTransitionRule' in window) return;
    // Browsers without page-to-page transitions: leave the position for the next page.
    const { left, top, width } = cards[active].image.getBoundingClientRect();
    try { sessionStorage.setItem('flight', JSON.stringify({ left, top, width, path: new URL(link.href).pathname, time: Date.now() })); } catch {}
  });
  addEventListener('pageshow', () => cards.forEach(({ image }) => image.classList.remove('flying')));

  /* Size, sleep and lost graphics */

  function resize() {
    if (!stage.clientWidth || !stage.clientHeight) return;
    const style = getComputedStyle(spiral);
    view = measure(stage, style.getPropertyValue('--layout').trim(), parseFloat(getComputedStyle(captions[active]).right) || 20);
    stage.style.setProperty('--card', `${view.card}px`);
    if (drawing) sheets?.resize(view.width, view.height);
    loadAround();
    paint();
    wake();
  }
  const sleepOrWake = () => {
    if (!asleep()) return wake();
    cancelAnimationFrame(frame);
    frame = 0;
    letGo();
  };
  addEventListener('menuchange', ({ detail }) => {
    menuOpen = detail.open;
    sleepOrWake();
  });
  document.addEventListener('visibilitychange', sleepOrWake);
  still.addEventListener('change', () => {
    opened = OPENING;
    move(0);
  });

  show(active);
  resize();
  new ResizeObserver(resize).observe(stage);
  // The words appear first. Coming back from a project, the pictures are needed at once.
  if (opened) startDrawing();
  else setTimeout(startDrawing, 60);
  // Once the opening is over, fetch the rest so scrolling never waits.
  if (!saving) setTimeout(() => cards.forEach((card) => load(card)), 2500);
}
