// The receiver lifts off the telephone and the curly cord is redrawn on every
// frame, so its free end stays attached and it stretches.
const COILS = 38;
const PER_COIL = 12;
const HINGE = { x: 1040, y: 392 };
const PLUG = { x: 592, y: 495 }; // where the cord meets the receiver at rest

const receiverAt = (lift) => new DOMMatrix().translate(HINGE.x - 12 * lift, HINGE.y - 375 * lift).rotate(-9 * lift).translate(-HINGE.x, -HINGE.y);

// Turns the cord's centre line into a coil.
function coil(line) {
  const length = line.getTotalLength();
  const count = COILS * PER_COIL;
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const here = line.getPointAtLength(t * length);
    const next = line.getPointAtLength(Math.min(length, t * length + 1));
    const back = line.getPointAtLength(Math.max(0, t * length - 1));
    const angle = Math.atan2(next.y - back.y, next.x - back.x);
    const radius = 17 * Math.min(1, t * 22, (1 - t) * 22);
    const turn = t * COILS * Math.PI * 2;
    const along = radius * 0.68 * Math.sin(turn);
    const across = radius * Math.cos(turn);
    return {
      x: here.x + along * Math.cos(angle) - across * Math.sin(angle),
      y: here.y + along * Math.sin(angle) + across * Math.cos(angle),
      pull: (1 - t) ** 2, // the end at the receiver moves most, the other not at all
    };
  });
}

export function setupContact() {
  const phone = document.querySelector('.phone');
  if (!phone) return;
  const cord = phone.querySelector('#cord');
  const lifted = phone.querySelector('.phone-lifted');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const points = coil(cord);
  let frame = 0;
  let inView = false;

  function draw(lift) {
    const m = receiverAt(lift);
    lifted.setAttribute('transform', m.toString());
    const end = m.transformPoint(PLUG);
    const dx = end.x - points[0].x;
    const dy = end.y - points[0].y;
    cord.setAttribute('d', `M${points.map((p) => `${(p.x + dx * p.pull).toFixed(1)} ${(p.y + dy * p.pull).toFixed(1)}`).join('L')}`);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function pickUp() {
    if (!inView || frame || reduced.matches || document.readyState !== 'complete') return;
    const began = performance.now();
    const step = () => {
      const t = Math.min(1, (performance.now() - began) / 980);
      draw(t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  if (document.documentElement.classList.contains('returning')) return draw(1);
  draw(reduced.matches ? 1 : 0);
  addEventListener('load', pickUp, { once: true });
  new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.3;
      if (entry.isIntersecting) pickUp();
      else {
        stop();
        if (!reduced.matches) draw(0); // hang up while out of view
      }
    },
    { threshold: [0, 0.3] },
  ).observe(phone);
  reduced.addEventListener('change', () => {
    stop();
    draw(1);
  });
}
