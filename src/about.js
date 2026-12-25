const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Wraps each letter or word in a span numbered in order, for the staggered entrance.
function split(el, pattern, from = 0) {
  let n = from;
  for (const node of [...el.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const parts = node.data.match(pattern) ?? [];
    node.replaceWith(
      ...parts.map((part) => {
        if (!part.trim()) return part;
        const span = document.createElement('span');
        span.textContent = part;
        span.style.setProperty('--n', n++);
        return span;
      }),
    );
  }
  return n;
}

// The portrait starts hidden under a coarse grid of black cells. They light up
// and vanish from top to bottom.
function revealInPixels(picture) {
  const columns = 14;
  const rows = Math.round((columns * picture.offsetHeight) / picture.offsetWidth);
  if (!rows || !Number.isFinite(rows)) return;
  const canvas = Object.assign(document.createElement('canvas'), { width: columns, height: rows });
  const paint = canvas.getContext('2d');
  if (!paint) return;
  canvas.setAttribute('aria-hidden', 'true');
  const cells = Array.from({ length: columns * rows }, (_, i) => ({
    x: i % columns,
    y: Math.floor(i / columns),
    late: Math.random() * 2.8,
    glow: 0.4 + Math.random() * 0.6,
  }));
  const began = performance.now();
  // If the browser stops drawing (a hidden tab), never leave the photo covered.
  const failsafe = setTimeout(() => canvas.remove(), 1800);

  (function draw() {
    const progress = (performance.now() - began) / 1250;
    if (progress >= 1 || reduced.matches) {
      clearTimeout(failsafe);
      canvas.remove();
      return;
    }
    paint.clearRect(0, 0, columns, rows);
    const front = progress * (rows + 6);
    for (const { x, y, late, glow } of cells) {
      const age = front - y - late; // below 0 covered, 0 to 3 lit, above 3 gone
      if (age >= 3) continue;
      if (age < 2) {
        paint.globalAlpha = 1;
        paint.fillStyle = '#050505';
        paint.fillRect(x, y, 1, 1);
      }
      if (age > 0) {
        paint.globalAlpha = Math.min(1, age, 3 - age) * glow;
        paint.fillStyle = '#f1f3ed';
        paint.fillRect(x, y, 1, 1);
      }
    }
    requestAnimationFrame(draw);
  })();
  picture.append(canvas);
}

function setupTypewriter(machine) {
  const caption = machine.querySelector('figcaption');
  const text = [...caption.children].map((line) => line.textContent).join('\n');
  const keys = [...machine.querySelectorAll('[data-key]')];
  const spaceBar = machine.querySelector('[data-space]');
  const ink = Object.assign(document.createElement('span'), { className: 'typed' });
  const bar = Object.assign(document.createElement('span'), { className: 'typebar' });
  ink.setAttribute('aria-hidden', 'true');
  bar.setAttribute('aria-hidden', 'true');
  caption.before(ink);
  machine.append(bar);
  let timer = 0;
  let at = 0;

  function reset() {
    clearTimeout(timer);
    timer = 0;
    at = 0;
    ink.textContent = '';
  }
  function type() {
    const letter = text[at++];
    ink.textContent = text.slice(0, at);
    const key = /\s/.test(letter) ? spaceBar : keys[letter.toLowerCase().charCodeAt(0) % keys.length];
    key.animate(
      [{ transform: 'none' }, { transform: 'translateY(9px)', filter: 'brightness(.7)', offset: 0.35 }, { transform: 'none' }],
      { duration: 130, easing: 'ease-out' },
    );
    if (letter.trim()) bar.animate([{ transform: 'scaleY(.1)' }, { transform: 'scaleY(1)', offset: 0.4 }, { transform: 'scaleY(.1)' }], 130);
    if (at === text.length) return;
    // Uneven, like a person: a long pause at line ends, a short one at spaces.
    timer = setTimeout(type, letter === '\n' ? 840 : letter === ' ' || letter === ',' ? 190 : 72 + (at % 4) * 18);
  }

  const watch = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) reset();
      else if (entry.intersectionRatio >= 0.45 && !timer) timer = setTimeout(type, 320);
    },
    { threshold: [0, 0.45] },
  );
  const start = () => {
    reset();
    if (reduced.matches) {
      watch.disconnect();
      ink.textContent = text;
    } else watch.observe(machine);
  };
  reduced.addEventListener('change', start);
  start();
}

export function setupAbout() {
  const page = document.querySelector('.about');
  if (!page) return;
  const picture = page.querySelector('.portrait-picture');
  const photo = picture.querySelector('img');
  // Coming back with the Back button shows the finished page.
  if (document.documentElement.classList.contains('returning') || reduced.matches) return;

  setupTypewriter(page.querySelector('.typewriter'));
  let n = 0;
  for (const line of page.querySelectorAll('.name-line')) n = split(line, /./gu, n);
  for (const p of page.querySelectorAll('.about-text p')) split(p, /\s+|\S+/g);

  const show = (el) => {
    if (el === picture && photo.naturalWidth) revealInPixels(picture);
    el.classList.replace('waiting', 'shown');
  };
  const watch = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      watch.unobserve(target);
      if (target !== picture || photo.complete) show(target);
      else for (const event of ['load', 'error']) photo.addEventListener(event, () => show(target), { once: true });
    }
  });
  const parts = '.about-name, .about-text p, .typewriter, .portrait-picture';
  for (const el of document.querySelectorAll(parts)) {
    el.classList.add('waiting');
    watch.observe(el);
  }
}
