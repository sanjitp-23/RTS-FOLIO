// The little dish beside the name in the header: its ring fills as the page is read, its
// bacteria turn with the scrolling, and on long pages the name steps aside for the words below.
export function setupMark() {
  const mark = document.querySelector('.wordmark');
  if (!mark) return;
  const folds = !document.documentElement.classList.contains('page-home');
  let queued = false;
  const update = () => {
    queued = false;
    const room = document.documentElement.scrollHeight - innerHeight;
    mark.style.setProperty('--read', room > 40 ? Math.max(0, Math.min(1, scrollY / room)).toFixed(4) : 0);
    mark.style.setProperty('--turn', `${(scrollY / 5).toFixed(1)}deg`);
    mark.classList.toggle('folded', folds && scrollY > 60);
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();
}
