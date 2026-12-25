const motion = matchMedia('(prefers-reduced-motion: no-preference)');

// One panel is open at a time. Heights are animated, and a click part-way
// through simply turns the movement around.
function setupPanels(box) {
  const panels = [...box.querySelectorAll('details')].map((el) => ({ el, text: el.querySelector('.panel-text'), open: el.open }));

  function move(panel, open) {
    if (panel.open === open) return;
    const { el, text } = panel;
    const from = el.open ? text.getBoundingClientRect().height : 0;
    const fade = el.open ? getComputedStyle(text).opacity : 0;
    panel.open = open;
    panel.running?.cancel();
    el.open = true;
    el.classList.toggle('closing', !open);
    const settle = () => {
      panel.running = undefined;
      el.open = open;
      el.classList.remove('closing');
    };
    if (!motion.matches) return settle();
    const to = open ? text.getBoundingClientRect().height : 0;
    panel.running = text.animate(
      { height: [`${from}px`, `${to}px`], opacity: [fade, open ? 1 : 0] },
      { duration: 430, easing: 'cubic-bezier(.27, .07, .2, 1)' },
    );
    panel.running.onfinish = settle;
  }

  for (const panel of panels) {
    panel.el.removeAttribute('name'); // the browser's own one-at-a-time rule would skip the animation
    panel.el.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault();
      const open = !panel.open;
      for (const other of panels) move(other, other === panel && open);
    });
  }

  if (!motion.matches || document.documentElement.classList.contains('returning')) return;
  box.classList.add('waiting');
  new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    box.classList.replace('waiting', 'shown');
  }).observe(box);
}

// The white line across the top shows how far down the page you are.
function setupReadingLine(line) {
  let queued = false;
  const draw = () => {
    queued = false;
    const length = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    line.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / length))})`;
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(draw);
  };
  addEventListener('scroll', queue, { passive: true });
  new ResizeObserver(queue).observe(document.body);
}

function setupGallery(gallery) {
  const watch = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting) continue;
      watch.unobserve(target);
      if (motion.matches && boundingClientRect.top >= innerHeight) {
        target.animate({ opacity: [0.2, 1] }, { duration: 400, easing: 'ease-out' });
      }
    }
  }, { rootMargin: '0px 0px 100px' });
  for (const figure of [...gallery.children].slice(1)) watch.observe(figure);
}

function setupViewer(page) {
  const viewer = page.querySelector('.viewer');
  const large = viewer.querySelector('img');
  const count = viewer.querySelector('span');
  const pictures = [...page.querySelectorAll('.project-picture img')];
  let current = 0;

  function show(n) {
    current = (n + pictures.length) % pictures.length;
    const { srcset, src, alt } = pictures[current];
    large.src = srcset.split(',').at(-1).trim().split(' ')[0] || src;
    large.alt = alt;
    count.textContent = `${current + 1} / ${pictures.length}`;
  }

  pictures.forEach((img, n) => img.closest('button').addEventListener('click', () => { show(n); viewer.showModal(); }));
  for (const button of viewer.querySelectorAll('[data-step]')) {
    button.hidden = pictures.length < 2;
    button.addEventListener('click', () => show(current + Number(button.dataset.step)));
  }
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  viewer.addEventListener('close', () => large.removeAttribute('src'));
}

// Browsers without page-to-page transitions: move the cover from where it was
// on the Works page. Others do this by themselves (see works.css).
function land(cover) {
  let flight;
  try {
    flight = JSON.parse(sessionStorage.getItem('flight'));
    sessionStorage.removeItem('flight');
  } catch {}
  if (!flight || flight.path !== location.pathname || Date.now() - flight.time > 8000 || !motion.matches) return;
  const box = cover.getBoundingClientRect();
  cover.style.transformOrigin = '0 0';
  cover.animate(
    [{ transform: `translate(${flight.left - box.left}px, ${flight.top - box.top}px) scale(${flight.width / box.width})` }, { transform: 'none' }],
    { duration: 760, easing: 'cubic-bezier(.2, .74, .15, 1)' },
  );
}

export function setupProject() {
  const page = document.querySelector('.project');
  if (!page) return;
  const cover = page.querySelector('.project-figure');
  land(cover.querySelector('img'));
  // Leaving a project is a plain fade; only arriving from Works moves the cover.
  addEventListener('pageswap', () => cover.classList.add('leaving'));
  addEventListener('pageshow', () => cover.classList.remove('leaving'));
  setupPanels(page.querySelector('.project-panels'));
  setupReadingLine(page.querySelector('.reading-line'));
  const gallery = page.querySelector('.project-gallery');
  if (gallery) setupGallery(gallery);
  setupViewer(page);
}
