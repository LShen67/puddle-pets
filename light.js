// Puddle Pets: light and shade, the same for animals, things and places. Every colour becomes round: lit from the upper left,
// deeper on the other side, and a little lighter again at the very edge, where the light comes back from the ground. The shade
// is never grey, but a darker neighbour of the colour itself. The blends are kept once for the whole page, and the pictures
// only point to them: so many pictures stay quick.

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (list) => `#${list.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a, b, t) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((v, i) => v + (y[i] - v) * t)); };

const made = new Set();
let shelf = null;
function keep(id, tag, where, stops) {
  if (typeof document === 'undefined') return '';
  if (!shelf || !shelf.isConnected) {
    made.clear();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
    shelf = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    svg.append(shelf); document.body.append(svg);
  }
  if (!made.has(id)) { made.add(id); shelf.insertAdjacentHTML('beforeend', `<${tag} id="${id}" ${where}>${stops.map(([at, colour, see = 1]) => `<stop offset="${at}" stop-color="${colour}"${see < 1 ? ` stop-opacity="${see}"` : ''}/>`).join('')}</${tag}>`); }
  return `url(#${id})`;
}
export const blend = (id, stops, where = 'cx=".36" cy=".24" r=".95"') => keep(id, 'radialGradient', where, stops);

/** What the shade of a colour leans to: yellow to orange, green to sea, red to berry; and darker. */
export function tintOf(c) {
  const [r, g, b] = rgb(c).map((v) => v / 255);
  const top = Math.max(r, g, b); const low = Math.min(r, g, b); const d = top - low;
  let h = !d ? 250 : top === r ? 60 * (((g - b) / d + 6) % 6) : top === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  h += h < 12 || h > 300 ? -24 : h < 75 ? -20 : h < 175 ? 34 : 18;
  const l = (top + low) / 2; const s = Math.min(0.85, (d ? d / (1 - Math.abs(2 * l - 1)) : 0.1) * 0.9 + 0.08); const m = Math.max(0.16, l * 0.5);
  const f = (n) => { const k = (n + h / 30 + 24) % 12; return (m - s * Math.min(m, 1 - m) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; };
  return hex([f(0), f(8), f(4)]);
}
/** A round thing of this colour */
export const ball = (c, tint = tintOf(c)) => blend(`b${c.slice(1)}${tint.slice(1)}`, [[0, mix(c, '#FFFBF0', 0.46)], [0.34, mix(c, '#FFF3D8', 0.14)], [0.66, c], [0.93, mix(c, tint, 0.42)], [1, mix(c, tint, 0.3)]]) || c;
/** Something flat that stands or lies: lighter above, deeper below. deep: how much */
export const slab = (c, deep = 0.3, tint = tintOf(c)) => keep(`f${c.slice(1)}${Math.round(deep * 100)}`, 'linearGradient', 'x1="0" y1="0" x2="0" y2="1"', [[0, mix(c, '#FFFBF0', 0.2)], [0.35, c], [1, mix(c, tint, deep)]]) || c;
/** Something round that stands upright, like a rocket or a stick */
export const pole = (c, tint = tintOf(c)) => keep(`p${c.slice(1)}`, 'linearGradient', 'x1="0" y1="0" x2="1" y2="0"', [[0, mix(c, tint, 0.18)], [0.28, mix(c, '#FFFFFF', 0.4)], [0.5, c], [1, mix(c, tint, 0.42)]]) || c;
/** A tummy or a muzzle: soft fur, without an edge */
export const soft = (c, tint) => blend(`s${c.slice(1)}`, [[0, mix(c, '#FFFFFF', 0.6)], [0.6, c], [0.86, mix(c, tint, 0.1)], [1, mix(c, tint, 0.14), 0]], 'cx=".47" cy=".42" r=".56"') || c;
/** A colour that fades away to all sides */
export const haze = (id, colour, most) => blend(id, [[0, colour, most], [0.45, colour, most * 0.72], [1, colour, 0]], 'cx=".5" cy=".5" r=".5"') || 'none';
/** The soft light on something smooth */
export const sheen = (x, y, w, h, turn = -24, most = 0.5) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${haze(`sheen${most * 100}`, '#FFFFFF', most)}" transform="rotate(${turn} ${x} ${y})"/>`;

/** Makes every plain colour in a picture round. What is white, see-through, dark as ink, or has class="flat" stays as it is. */
export const lit = (s) => s.replace(/fill="(#[0-9A-Fa-f]{6})"([^>]*)/g, (all, c, rest) => (/opacity=|class="flat"/.test(rest) || /^#(ffffff|2b2350)$/i.test(c) ? all : `fill="${ball(c)}"${rest}`));
