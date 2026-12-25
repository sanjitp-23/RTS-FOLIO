const mouse = matchMedia('(hover: hover) and (pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const within = (v, limit) => Math.max(-limit, Math.min(limit, v));

export function setupMenu() {
  const root = document.documentElement;
  const menu = document.querySelector('#menu');
  const button = menu.querySelector('.menu-button');
  const nav = menu.querySelector('.menu-links');
  const links = [...nav.querySelectorAll('a')];
  const behind = document.querySelectorAll('main, .wordmark, .boxed-heading, .back-link');
  let open = false;

  function release(link) {
    link.style.removeProperty('--pull-x');
    link.style.removeProperty('--pull-y');
  }

  function set(next, { focus = false } = {}) {
    open = next;
    root.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', open);
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.inert = !open;
    for (const el of behind) el.inert = open;
    if (open) {
      menu.setAttribute('role', 'dialog');
      menu.setAttribute('aria-modal', 'true');
      menu.setAttribute('aria-label', 'Main menu');
    } else {
      for (const name of ['role', 'aria-modal', 'aria-label']) menu.removeAttribute(name);
      links.forEach(release);
    }
    if (focus) button.focus({ preventScroll: true });
    // Later steps pause their animation while the menu is open.
    dispatchEvent(new CustomEvent('menuchange', { detail: { open } }));
  }

  button.addEventListener('click', () => set(!open));
  document.querySelector('.menu-shade').addEventListener('click', () => set(false, { focus: true }));

  addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      set(false, { focus: true });
    } else if (e.key === 'Tab') {
      // Keep Tab inside the open menu.
      const last = links.at(-1);
      if (e.shiftKey && document.activeElement === button) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); button.focus(); }
    }
  });

  for (const link of links) {
    link.addEventListener('click', (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const to = new URL(link.href);
      if (to.pathname !== location.pathname) return;
      // Same page: close, and either jump to the section or stay put.
      if (!to.hash) { e.preventDefault(); scrollTo({ top: 0 }); }
      set(false, { focus: !to.hash });
    });
    link.addEventListener('pointermove', (e) => {
      if (!open || e.pointerType !== 'mouse' || !mouse.matches || reduced.matches) return;
      const box = link.getBoundingClientRect();
      link.style.setProperty('--pull-x', `${within((e.clientX - box.x - box.width / 2) * 0.08, 8)}px`);
      link.style.setProperty('--pull-y', `${within((e.clientY - box.y - box.height / 2) * 0.12, 4)}px`);
    });
    link.addEventListener('pointerleave', () => release(link));
  }

  // Coming back with the browser's Back button should not show an open menu.
  addEventListener('pageshow', (e) => { if (e.persisted && open) set(false); });
}
