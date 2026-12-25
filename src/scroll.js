import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

// Smooth scrolling for mouse and trackpad only; touch screens keep their own.
export function setupScroll() {
  const wanted = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let lenis;
  const update = () => {
    if (wanted.matches && !lenis) lenis = new Lenis({ lerp: 0.145, autoRaf: true, anchors: true });
    else if (!wanted.matches && lenis) {
      lenis.destroy();
      lenis = undefined;
    }
  };
  wanted.addEventListener('change', update);
  addEventListener('menuchange', ({ detail }) => (detail.open ? lenis?.stop() : lenis?.start()));
  update();
}
