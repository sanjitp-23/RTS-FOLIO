// Turning Earth by hand: it follows the pointer, keeps some momentum, then settles.
import { Quaternion, Vector3 } from 'three';

// scrolls(): whether the page scrolls. If it does, an upright swipe scrolls and a sideways one turns Earth.
export function createSpin(canvas, { grab, changed, still, scrolls }) {
  const shown = new Quaternion(); // what is drawn
  const wanted = new Quaternion(); // where the hand has put it
  const turn = new Quaternion();
  const axis = new Vector3();
  const flow = new Vector3(); // momentum, in radians per second
  let held = null;

  const spot = (e, loose) => {
    const box = canvas.getBoundingClientRect();
    return grab(e.clientX - box.left, e.clientY - box.top, loose);
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (held || e.button) return;
    const point = spot(e);
    if (!point) return;
    held = { id: e.pointerId, point, time: e.timeStamp, from: [e.clientX, e.clientY], turning: e.pointerType !== 'touch' || !scrolls() };
    flow.set(0, 0, 0);
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('held');
    changed();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== held?.id) {
      canvas.classList.toggle('over', Boolean(spot(e)));
      return;
    }
    const point = spot(e, true);
    if (!held.turning) {
      const [x, y] = held.from.map((n, i) => Math.abs([e.clientX, e.clientY][i] - n));
      if (Math.max(x, y) < 6 || y >= x) return;
      Object.assign(held, { point, time: e.timeStamp, turning: true });
      return;
    }
    turn.setFromUnitVectors(held.point, point);
    wanted.premultiply(turn).normalize();
    const angle = 2 * Math.acos(Math.min(1, Math.abs(turn.w)));
    const gap = Math.max(8, e.timeStamp - held.time) / 1000;
    axis.set(turn.x, turn.y, turn.z);
    if (axis.lengthSq() > 1e-12) axis.setLength(Math.min(1.25, angle / gap));
    flow.lerp(axis, 1 - Math.exp(-18 * gap));
    Object.assign(held, { point, time: e.timeStamp });
    changed();
  });
  const release = (e) => {
    if (e.pointerId !== held?.id) return;
    // Held still before letting go: no momentum.
    if (e.type === 'pointercancel' || e.timeStamp - held.time > 100) flow.set(0, 0, 0);
    held = null;
    canvas.classList.remove('held');
    changed();
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, release);
  // Turning Earth never scrolls, so a quick tap straight after still counts as a tap.
  canvas.addEventListener('touchmove', (e) => { if (held?.turning && e.touches.length === 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerleave', () => canvas.classList.remove('over'));

  return {
    turn: shown,
    nudge(x, y) {
      flow.set(0, 0, 0);
      wanted.premultiply(turn.setFromAxisAngle(axis.set(x, y, 0), 0.16)).normalize();
      changed();
    },
    reset() {
      flow.set(0, 0, 0);
      wanted.identity();
      changed();
    },
    // Returns true while something still moves.
    update(step) {
      if (still()) {
        flow.set(0, 0, 0);
        shown.copy(wanted);
        return false;
      }
      const speed = flow.length();
      if (!held && speed > 1e-3) {
        const fade = Math.exp(-6 * step);
        wanted.premultiply(turn.setFromAxisAngle(axis.copy(flow).divideScalar(speed), (speed * (1 - fade)) / 6)).normalize();
        flow.multiplyScalar(fade);
      }
      shown.slerp(wanted, 1 - Math.exp(-(held ? 30 : 16) * step));
      if (shown.angleTo(wanted) < 1e-5) shown.copy(wanted);
      return Boolean(held) || flow.length() > 1e-3 || !shown.equals(wanted);
    },
  };
}
