// Lets the browser paint and answer taps between two pieces of heavy work.
export const pause = () => globalThis.scheduler?.yield?.() ?? new Promise((go) => setTimeout(go));

// Waits for the next picture on screen; on a busy computer or in a hidden tab, not for long.
export const nextFrame = () => new Promise((go) => {
  const late = setTimeout(go, 32);
  requestAnimationFrame(() => { clearTimeout(late); setTimeout(go); });
});

// For long loops: lets a picture through whenever the work has gone on for most of one.
// Where pictures come slowly it works longer in between, so loading does not drag on.
let since = 0;
let turn = 11;
export async function breathe() {
  const now = performance.now();
  if (now - since < turn) return;
  await nextFrame();
  since = performance.now();
  turn = Math.max(11, Math.min(100, (since - now - 17) * 5));
}
