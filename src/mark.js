// The little dish beside the name in the header: its ring fills as the page is read, its
// bacteria turn with the scrolling, and on long pages the name steps aside for the words below.
export function setupMark() {
  const mark = document.querySelector('.wordmark');
  if (!mark) return;
  const ring = mark.querySelector('.mark-read');
  const cells = mark.querySelector('.mark-cells');
  const folds = !document.documentElement.classList.contains('page-home');
  let queued = false;
  let room = 0;
  let y = 0;
  const update = () => {
    queued = false;
    const read = room > 40 ? Math.max(0, Math.min(1, y / room)) : 0;
    ring.style.strokeDasharray = `${read.toFixed(3)} 2`;
    cells.style.rotate = `${(y / 5).toFixed(1)}deg`;
    mark.classList.toggle('folded', folds && y > 60);
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  // The page is measured only when it changes, never in the middle of a scroll.
  const measure = () => { room = document.documentElement.scrollHeight - innerHeight; y = scrollY; ask(); };
  addEventListener('scroll', () => { y = scrollY; ask(); }, { passive: true });
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);
  measure();
  update();
}
