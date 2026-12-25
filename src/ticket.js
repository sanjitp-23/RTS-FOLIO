// The two-part "ticket" button: a square icon tab joined to a label panel by a
// soft neck. On hover the tab tips away and the neck stretches. Both outlines
// come from the same commands, so CSS can move smoothly from one to the other.

const H = 90; // drawing height; equals 1em
const GAP = 12;
const R = 20; // corner radius
const K = R * 0.5523; // curve handle for a round corner

function outline(width, { tilt = 0, tab = 0, panel = 0, neck }) {
  const a = (tilt * Math.PI) / 180;
  const n = (v) => +v.toFixed(2);
  // Tab points turn around the middle of the tab's right edge.
  const T = (x, y) => {
    const dx = x - H;
    const dy = y - H / 2;
    return `${n(H + dx * Math.cos(a) - dy * Math.sin(a) + tab)} ${n(H / 2 + dx * Math.sin(a) + dy * Math.cos(a))}`;
  };
  const L = H + GAP;
  const P = (x, y) => `${n(x + panel)} ${n(y)}`;
  const mid = n(H + GAP / 2 + (tab + panel) / 2);
  const top = n(H / 2 - neck);
  const low = n(H / 2 + neck);
  const reach = 3 + (panel - tab) / 4;
  const E = L + width;
  return [
    `M${T(R, 0)}L${T(H - R, 0)}`,
    `C${T(H - R + K, 0)} ${T(H, R - K)} ${T(H, R)}`,
    `C${T(H, R + 5)} ${n(mid - reach)} ${top} ${mid} ${top}`,
    `C${n(mid + reach)} ${top} ${P(L, R + 5)} ${P(L, R)}`,
    `C${P(L, R - K)} ${P(L + R - K, 0)} ${P(L + R, 0)}`,
    `L${P(E - R, 0)}C${P(E - R + K, 0)} ${P(E, R - K)} ${P(E, R)}`,
    `L${P(E, H - R)}C${P(E, H - R + K)} ${P(E - R + K, H)} ${P(E - R, H)}`,
    `L${P(L + R, H)}C${P(L + R - K, H)} ${P(L, H - R + K)} ${P(L, H - R)}`,
    `C${P(L, H - R - 5)} ${n(mid + reach)} ${low} ${mid} ${low}`,
    `C${n(mid - reach)} ${low} ${T(H, H - R - 5)} ${T(H, H - R)}`,
    `C${T(H, H - R + K)} ${T(H - R + K, H)} ${T(H - R, H)}`,
    `L${T(R, H)}C${T(R - K, H)} ${T(0, H - R + K)} ${T(0, H - R)}`,
    `L${T(0, R)}C${T(0, R - K)} ${T(R - K, 0)} ${T(R, 0)}Z`,
  ].join('');
}

const icons = {
  mail: '<rect x="2.5" y="5" width="19" height="14" rx="2.8"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  file: '<path d="M13.5 2.5H7A2.5 2.5 0 0 0 4.5 5v14A2.5 2.5 0 0 0 7 21.5h10a2.5 2.5 0 0 0 2.5-2.5V8.5z"/><path d="M13.5 2.5v6h6M8.5 13h7M8.5 17h4.5"/>',
  globe: '<circle cx="12" cy="12" r="9.7"/><path d="M12 2.3c5.6 5.6 5.6 13.8 0 19.4-5.6-5.6-5.6-13.8 0-19.4M2.3 12h19.4"/>',
};

// size: width of the label panel, in button heights
// inside: true when the button is only the visible part of a larger link
export function ticket({ label, icon, href, size = 3, name = label, external, inside }) {
  const width = size * H;
  const rest = outline(width, { neck: 18.5 });
  const open = outline(width, { tilt: -6, tab: -9, panel: 10, neck: 13.5 });
  const link = href
    ? `href="${href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}`
    : 'role="link" aria-disabled="true" tabindex="0"';
  const tag = inside ? 'span' : 'a';
  const about = inside ? 'aria-hidden="true"' : `${link} aria-label="${name}"`;
  return `<${tag} class="ticket ticket-${icon}" ${about} style="--size:${size}em;--rest:path('${rest}');--stretched:path('${open}')">
    <svg class="ticket-shape" viewBox="0 0 ${H + GAP + width} ${H}" aria-hidden="true"><path d="${rest}"/></svg>
    <span class="ticket-tab" aria-hidden="true"><svg viewBox="0 0 24 24">${icons[icon]}</svg></span>
    <span class="ticket-panel" aria-hidden="true">
      <span class="ticket-label"><span>${label}</span><span>${label}</span></span>
      <svg viewBox="0 0 24 24"><path d="M5 19 19 5M7 5h12v12"/></svg>
    </span>
  </${tag}>`;
}
