export function setupSkills() {
  const list = document.querySelector('.skill-list');
  if (!list) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const strips = [...list.querySelectorAll('.skill')];
  const button = (strip) => strip.querySelector('button');
  const stacked = () => getComputedStyle(strips[0]).flexDirection === 'column-reverse';
  let current = strips.find((s) => s.hasAttribute('data-open'));

  function load(strip) {
    const img = strip.querySelector('img[data-srcset]');
    if (!img) return;
    img.srcset = img.dataset.srcset;
    img.removeAttribute('data-srcset');
  }
  function mark(strip, open) {
    strip.toggleAttribute('data-open', open);
    button(strip).setAttribute('aria-expanded', open);
    strip.querySelector('.skill-panel').inert = !open;
  }
  function open(strip) {
    if (strip === current) return;
    load(strip);
    mark(current, false);
    mark(strip, true);
    current = strip;
  }
  // On phones, bring the opened row fully into view once it has grown.
  function openAndFollow(strip) {
    open(strip);
    if (!stacked()) return;
    const follow = () => {
      const box = strip.getBoundingClientRect();
      if (strip !== current || (box.top >= 0 && box.bottom <= innerHeight)) return;
      strip.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
    };
    const growing = strip.getAnimations().find((a) => a.transitionProperty === 'flex-grow');
    if (growing) growing.finished.then(follow, () => {});
    else follow();
  }

  strips.forEach((strip, i) => {
    strip.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' && !e.buttons && strip !== current && !stacked()) open(strip);
    });
    button(strip).addEventListener('click', () => openAndFollow(strip));
    button(strip).addEventListener('focus', () => {
      if (button(strip).matches(':focus-visible')) openAndFollow(strip);
    });
    button(strip).addEventListener('keydown', (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: strips.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = strips.at(to % strips.length);
      openAndFollow(next);
      button(next).focus({ preventScroll: true });
    });
  });

  // Links such as skills/#skill-3 open that strip.
  const fromAddress = () => {
    const strip = strips.find((s) => `#${button(s).id}` === location.hash);
    if (strip) openAndFollow(strip);
  };
  addEventListener('hashchange', fromAddress);
  fromAddress();

  // Fetch the closed pictures once the page is quiet, so opening shows no blank panel.
  const rest = () => strips.forEach(load);
  if (document.readyState === 'complete') setTimeout(rest, 400);
  else addEventListener('load', () => setTimeout(rest, 400), { once: true });
}
