// Puddle Pets: the animals, cut out of paper. All of them stand in the same pose, so every hat fits everybody.
// Everything is drawn here; no pictures are downloaded.

const INK = '#2B2350';
const ell = (cx, cy, rx, ry, fill, more = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, colour, width, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const flip = (x) => `<g transform="translate(200 0) scale(-1 1)">${x}</g>`;
const both = (x) => x + flip(x);
const SHADE = 'rgba(43,35,80,.15)';            // the shadow one sheet of paper throws on the next
const EDGE = 'stroke="#fff" stroke-opacity=".38" stroke-width="3"';        // and its cut edge, which catches the light

// ---- what each animal has of its own ----
// fur, dark (ears, spots), light (tummy, muzzle); ears behind the head, face on it; hat: where the top of the head is
const KINDS = {
  piglet: {
    fur: '#F7AFBB', dark: '#EC8BA0', light: '#FCD3D8', cheek: '#F0708C', hat: 32,
    ears: both(path('M52 62 Q26 18 46 12 Q78 14 88 42 Z', '#F7AFBB') + path('M55 54 Q40 26 50 21 Q70 24 78 41 Z', '#EC8BA0')),
    marks: ell(131, 54, 18, 13, '#C77F78', 'opacity=".62" transform="rotate(32 131 54)"') + ell(58, 62, 7, 5.5, '#C77F78', 'opacity=".5"'), spot: ell(128, 194, 9, 7, '#C77F78', 'opacity=".5"'),
    face: ell(100, 105, 25, 17.5, '#EC8BA0') + ell(100, 103.5, 25, 17, '#F595A9') + ell(91, 104, 4.2, 6, '#B34F6C') + ell(109, 104, 4.2, 6, '#B34F6C'),
    mouth: 126, tail: line('M146 186 q20 -4 16 -18 q-5 -12 -14 -4 q-6 9 6 12 q16 2 22 -14', '#EC8BA0', 7),
  },
  puppy: {
    fur: '#E2AA69', dark: '#8A563A', light: '#FFF0DA', cheek: '#F08A6B', hat: 30,
    front: both(path('M50 46 Q12 44 14 96 Q16 128 36 122 Q56 112 60 62 Z', '#8A563A') + path('M44 58 Q24 62 25 94 Q28 112 37 108 Q48 98 50 66 Z', '#A56B4A')),
    marks: path('M100 29 Q112 52 108 84 L92 84 Q88 52 100 29 Z', '#FFF0DA') + ell(127, 82, 21, 24, '#8A563A', 'opacity=".5"'),
    face: ell(100, 110, 34, 24, '#FFF0DA') + path('M86 96 Q100 89 114 96 Q112 109 100 110 Q88 109 86 96 Z', INK) + ell(95, 97.5, 4, 2, '#fff', 'opacity=".55"') + line('M100 110 v6', INK, 3),
    mouth: 118, tongue: true, tail: line('M142 190 Q172 184 170 152', '#8A563A', 15) + line('M170 156 Q171 150 169 146', '#FFF0DA', 13),
  },
  kitten: {
    fur: '#F6A95B', dark: '#DB7C2C', light: '#FFF0DA', cheek: '#F27C5E', hat: 32,
    ears: both(path('M42 74 L40 18 Q43 9 52 16 L90 40 Z', '#F6A95B') + path('M50 58 L49 30 Q51 25 56 29 L76 43 Z', '#F8C0B8')),
    marks: line('M100 31 v20 M86 34 l3 15 M114 34 l-3 15', '#DB7C2C', 7) + both(line('M37 92 l17 2 M39 106 l16 -2', '#DB7C2C', 6)),
    face: ell(88, 110, 16, 12, '#FFF0DA') + ell(112, 110, 16, 12, '#FFF0DA') + path('M92 99 Q100 95 108 99 Q106 107 100 108 Q94 107 92 99 Z', '#E8647C') + both(line('M62 106 L32 101 M62 113 L34 117', '#FFF8EE', 2.6)),
    mouth: 113, cat: true, tail: line('M144 196 Q182 190 176 150 Q172 128 158 138', '#F6A95B', 15) + line('M166 133 Q162 133 158 138', '#DB7C2C', 15),
  },
  bunny: {
    fur: '#BDB4D8', dark: '#9C91C2', light: '#F4EFFB', cheek: '#EE86A6', hat: 34,
    ears: path('M82 44 Q50 20 54 -22 Q62 -40 78 -20 Q92 8 96 38 Z', '#BDB4D8') + path('M81 32 Q62 12 64 -16 Q68 -24 76 -12 Q84 8 88 32 Z', '#F2B6CB') + path('M106 38 Q112 2 142 -12 Q176 -18 186 10 Q188 30 172 26 Q156 4 140 18 Q130 30 124 46 Z', '#BDB4D8') + path('M150 0 Q172 -2 179 14 Q180 20 174 19 Q162 2 150 0 Z', '#F2B6CB'),
    marks: ell(100, 44, 13, 9, '#F4EFFB', 'opacity=".8"'),
    face: ell(88, 110, 16, 13, '#F4EFFB') + ell(112, 110, 16, 13, '#F4EFFB') + path('M92 98 Q100 94 108 98 Q106 106 100 107 Q94 106 92 98 Z', '#EE86A6') + both(line('M64 104 L38 101 M64 111 L40 115', '#FFFFFF', 2.4)),
    mouth: 113, teeth: true, tail: ell(148, 190, 17, 16, '#F4EFFB'),
  },
  dino: {
    fur: '#7DC46B', dark: '#4E9E52', light: '#DDF0B2', cheek: '#F39A4A', hat: 30,
    ears: path('M84 36 L76 6 L100 20 Z M102 34 L104 -4 L128 24 Z M120 42 L140 14 L148 46 Z', '#F39A4A', 'stroke="#F39A4A" stroke-width="6" stroke-linejoin="round"'),
    marks: ell(60, 56, 7, 6, '#4E9E52', 'opacity=".55"') + ell(72, 46, 5, 4, '#4E9E52', 'opacity=".55"') + ell(144, 64, 6, 5, '#4E9E52', 'opacity=".55"'),
    face: ell(100, 112, 46, 25, '#A5D98A') + ell(86, 99, 4, 5, '#3C7F45') + ell(114, 99, 4, 5, '#3C7F45'),
    mouth: 113, wide: true, tail: path('M132 168 Q182 170 190 210 Q160 216 126 206 Z', '#7DC46B') + path('M156 172 L170 158 L172 180 Z M172 184 L188 176 L184 198 Z', '#F39A4A', 'stroke="#F39A4A" stroke-width="4" stroke-linejoin="round"'),
  },
  duckling: {
    fur: '#FFD34F', dark: '#F2AE22', light: '#FFE89A', cheek: '#F58B5A', hat: 32,
    ears: line('M100 36 Q96 16 106 8 M94 36 Q84 22 88 14 M107 36 Q112 24 120 20', '#F2AE22', 7),
    marks: '',
    face: path('M72 104 Q84 92 100 95 Q116 92 128 104 Q118 120 100 120 Q82 120 72 104 Z', '#F2822E') + line('M76 105 Q100 112 124 105', '#C95F14', 3.4) + ell(93, 100, 2, 1.6, '#C95F14') + ell(107, 100, 2, 1.6, '#C95F14'),
    beak: true, wings: true, feet: '#F2822E', tail: path('M140 200 Q176 204 182 178 Q160 174 138 184 Z', '#F2AE22'),
  },
  dragon: {
    fur: '#E8453C', dark: '#BF2F2C', light: '#FFFAF0', cheek: '#FFA596', hat: 30, iris: '#FFD02E', claws: true, fangs: true,
    back: both(path('M70 172 Q36 120 16 30 Q-6 50 -14 88 Q2 88 6 104 Q-8 120 -9 146 Q8 139 18 150 Q16 170 25 186 Q44 174 70 186 Z', '#EAC8BA', EDGE) + line('M64 168 Q34 118 18 44 M62 172 Q34 142 8 106 M62 178 Q42 164 20 152', '#D39F89', 3.8)),
    horn: path('M86 38 Q92 16 101 -4 Q110 16 114 38 Z', '#FFFDF6', 'stroke="#D8CDBB" stroke-width="2" stroke-linejoin="round"') + line('M89.5 26 Q101 32 111.5 23 M93.5 13 Q102 17.5 107.5 10', '#CFC2AD', 2.8),
    ears: both(path('M42 70 Q20 36 30 4 Q62 14 84 42 Z', '#E8453C', EDGE) + path('M46 56 Q32 36 37 17 Q56 26 70 42 Z', '#EAC8BA')),
    marks: ell(131, 50, 13, 9, '#BF2F2C', 'opacity=".5" transform="rotate(34 131 50)"') + ell(118, 41, 5.5, 4, '#BF2F2C', 'opacity=".5"'),
    face: ell(100, 114, 40, 23, '#F2665A') + ell(87, 104, 4, 5, '#8E1F22') + ell(113, 104, 4, 5, '#8E1F22'),
    mouth: 116, wide: true, tail: line('M138 196 Q176 214 184 192', '#E8453C', 12) + path('M172 192 L188 170 L198 196 Z', '#BF2F2C', 'stroke="#BF2F2C" stroke-width="4" stroke-linejoin="round"'),
  },
  frog: {
    fur: '#62BD68', dark: '#3E9650', light: '#DFF3B4', cheek: '#F48FA0', hat: 48, eyes: [[66, 46], [134, 46]],
    ears: both(ell(66, 48, 27, 26, '#62BD68') + ell(66, 46, 19, 19, '#FFFFFF')),
    marks: ell(100, 62, 6, 4, '#3E9650', 'opacity=".5"') + ell(84, 70, 4, 3, '#3E9650', 'opacity=".5"') + ell(117, 71, 4, 3, '#3E9650', 'opacity=".5"'),
    face: ell(94, 89, 2.4, 3, '#2F7A40') + ell(106, 89, 2.4, 3, '#2F7A40'),
    mouth: 100, grin: true, flat: true, tail: '',
  },
  lamb: {
    fur: '#F8DCC4', dark: '#E3B694', light: '#FFF9EE', cheek: '#F2909C', hat: 24, body: '#FFF9EE', hand: '#F8DCC4',
    ears: both(path('M48 76 Q8 70 12 92 Q28 106 54 92 Z', '#F8DCC4') + path('M44 82 Q20 80 21 90 Q32 96 48 89 Z', '#F2B9B4')),
    marks: [[54, 54, 21], [72, 36, 22], [100, 28, 24], [128, 36, 22], [146, 54, 21], [88, 46, 16], [112, 46, 16]].map(([x, y, r]) => ell(x, y, r, r * 0.94, '#FFF9EE')).join('') + line('M62 40 q7 -7 12 2 M94 26 q8 -7 12 2 M128 42 q8 -6 11 3', '#E8D9C4', 3),
    face: path('M91 100 Q100 96 109 100 Q106 109 100 110 Q94 109 91 100 Z', '#C98372'),
    mouth: 112, wool: true, tail: ell(148, 186, 16, 14, '#FFF9EE'),
  },
  bear: {
    fur: '#B27B53', dark: '#8A5638', light: '#F0CFA6', cheek: '#EE8267', hat: 30,
    ears: both(ell(50, 42, 22, 21, '#B27B53') + ell(50, 43, 12, 11, '#F0CFA6')),
    marks: '',
    face: ell(100, 109, 30, 22, '#F0CFA6') + path('M87 97 Q100 90 113 97 Q111 108 100 109 Q89 108 87 97 Z', INK) + ell(96, 98, 4, 2, '#fff', 'opacity=".5"') + line('M100 109 v6', INK, 3),
    mouth: 117, tail: ell(146, 190, 12, 12, '#8A5638'),
  },
  mouse: {
    fur: '#A9BBD2', dark: '#7F94B2', light: '#EEF3FA', cheek: '#EE8AA4', hat: 34,
    ears: both(ell(40, 42, 35, 34, '#A9BBD2') + ell(41, 43, 24, 23, '#F3B3C6')),
    marks: '',
    face: ell(100, 112, 24, 16, '#EEF3FA') + ell(100, 101, 8, 6.5, '#E8647C') + ell(97.5, 99, 2.4, 1.6, '#fff', 'opacity=".7"') + both(line('M70 108 L42 104 M70 114 L44 119', '#FFFFFF', 2.4)),
    mouth: 114, teeth: true, tail: line('M142 200 Q176 206 174 180 Q170 162 186 158', '#EE8AA4', 7),
  },
};
export const ANIMALS = Object.keys(KINDS);

// ---- eyes and mouths: all moods are in the picture, and the style sheet shows one of them ----
function eyes(k) {
  const at = k.eyes || [[75, 84], [125, 84]];
  const big = k.eyes ? 1.15 : 1;
  const open = at.map(([x, y]) => `<g class="blink" style="transform-origin:${x}px ${y}px">${k.iris ? ell(x, y + 1, 18, 18, k.dark, 'opacity=".45"') + ell(x, y, 16.5, 16.5, k.iris) : ''}${ell(x, y, 8 * big, 10 * big, INK)}${ell(x - 2.6, y - 3.8, 3.3, 3.5, '#fff')}${ell(x + 2.8, y + 3.6, 1.6, 1.7, '#fff', 'opacity=".75"')}</g>`).join('');
  const lid = k.eyes ? at.map(([x, y]) => ell(x, y, 19, 19, k.fur)).join('') : '';
  const shut = lid + at.map(([x, y]) => line(`M${x - 10} ${y - 1} q10 9 20 0`, INK, 4.6)).join('');
  const glad = lid + at.map(([x, y]) => line(`M${x - 10} ${y + 4} q10 -13 20 0`, INK, 5)).join('');
  return `<g class="e-open">${open}</g><g class="e-shut">${shut}</g><g class="e-glad">${glad}</g>`;
}
function mouths(k) {
  if (k.beak) {   // a beak opens by itself
    return `<g class="m-open">${path('M78 108 Q100 114 122 108 Q116 132 100 132 Q84 132 78 108 Z', '#C95F14') + ell(100, 124, 11, 5.5, '#F4828F')}${path('M72 104 Q84 90 100 93 Q116 90 128 104 Q114 111 100 110 Q86 111 72 104 Z', '#F2822E')}</g>`;
  }
  const y = k.mouth;
  const w = k.grin ? 46 : k.wide ? 26 : 12;
  const d = k.grin ? 24 : k.wide ? 13 : 7;
  let smile = k.cat || k.teeth ? line(`M100 ${y - 4} v4 q-7 9 -15 3 M100 ${y} q7 9 15 3`, INK, 3.4) : line(`M${100 - w} ${y} Q100 ${y + d * 1.7} ${100 + w} ${y}`, INK, 4);
  if (k.teeth) smile = path(`M94.5 ${y + 3} h11 v7.5 q0 2.5 -2.5 2.5 h-6 q-2.5 0 -2.5 -2.5 Z`, '#fff', 'stroke="#CFC7DC" stroke-width="1.2"') + line(`M100 ${y + 4} v8`, '#CFC7DC', 1.2) + smile;
  const fangs = (at) => (k.fangs ? both(path(`M${at} ${y + 2} L${at + 4} ${y + 12} L${at + 9} ${y + 4} Z`, '#fff')) : '');
  smile = fangs(82) + smile;
  if (k.tongue) smile = path(`M93 ${y + 5} q0 15 8 15 q8 0 7 -15 Z`, '#F4828F') + smile;
  const o = Math.max(w * 0.86, 14);
  const open = path(`M${100 - o} ${y - 2} Q100 ${y + 4} ${100 + o} ${y - 2} Q${100 + o * 0.9} ${y + 22} 100 ${y + 23} Q${100 - o * 0.9} ${y + 22} ${100 - o} ${y - 2} Z`, '#7C2745') + ell(100, y + 15.5, o * 0.55, 6, '#F4828F') + fangs(82);
  return `<g class="m-smile">${smile}</g><g class="m-open">${open}</g>`;
}

// ---- things to wear. They come from the shop ----
const WEAR = {
  partyhat: (k) => `<g transform="translate(100 ${k.hat + 7})">${path('M-27 0 Q0 9 27 0 L3 -56 Q0 -61 -3 -56 Z', '#3E9BD6') + path('M-20.5 -14 Q0 -6 21 -14 L15.6 -26.5 Q0 -20 -15 -26.5 Z', '#FFCB3D') + path('M-9 -40 Q0 -36 9.5 -40 L5.4 -50 Q0 -47 -5 -50 Z', '#FFCB3D') + ell(0, -60, 9, 9, '#F2604B')}</g>`,
  crown: (k) => `<g transform="translate(100 ${k.hat + 8})">${path('M-36 0 Q0 11 36 0 L40 -35 Q40 -40 35 -37 L21 -23 L3 -46 Q0 -50 -3 -46 L-21 -23 L-35 -37 Q-40 -40 -40 -35 Z', '#FFC933', 'stroke="#FFC933" stroke-width="3" stroke-linejoin="round"') + path('M-36 0 Q0 11 36 0 L37 -8 Q0 3 -37 -8 Z', '#E89E17') + ell(0, -12, 6, 7, '#F2604B') + ell(-23, -14, 4.6, 5.2, '#3E9BD6') + ell(23, -14, 4.6, 5.2, '#62BD68')}</g>`,
  bow: (k) => `<g transform="translate(${k.eyes ? 100 : 144} ${k.eyes ? k.hat + 14 : k.hat + 10}) rotate(${k.eyes ? 0 : 20}) scale(${k.eyes ? 0.72 : 1})">${path('M0 0 Q-32 -25 -35 -4 Q-35 21 0 0 Z M0 0 Q32 -25 35 -4 Q35 21 0 0 Z', '#F2604B') + path('M-7 -2 Q-22 -12 -26 -4 M7 -2 Q22 -12 26 -4', 'none', 'stroke="#C9402F" stroke-width="3.4" stroke-linecap="round"') + ell(0, 0, 8.5, 9, '#C9402F')}</g>`,
  glasses: (k) => { const [[x, y], [x2]] = k.eyes || [[75, 84], [125, 84]]; return `<g>${path(`M${x - 21} ${y - 12} H${x + 20} Q${x + 21} ${y + 17} ${x} ${y + 17} Q${x - 20} ${y + 17} ${x - 21} ${y - 12} Z M${x2 - 20} ${y - 12} H${x2 + 21} Q${x2 + 20} ${y + 17} ${x2} ${y + 17} Q${x2 - 21} ${y + 17} ${x2 - 20} ${y - 12} Z`, '#3A2F63', 'stroke="#F2604B" stroke-width="5.5" stroke-linejoin="round"') + line(`M${x + 20} ${y - 8} Q100 ${y - 15} ${x2 - 20} ${y - 8}`, '#F2604B', 5.5) + line(`M${x - 11} ${y + 3} l9 -10 M${x2 - 10} ${y + 3} l9 -10`, '#fff', 4, 'opacity=".55"')}</g>`; },
};
const NECK = {
  scarf: () => path('M58 133 Q100 153 142 133 Q147 146 139 152 Q100 168 61 152 Q53 146 58 133 Z', '#3E9BD6') + path('M119 152 L135 148 L143 184 Q132 190 124 187 Z', '#3E9BD6') + path('M76 145 l10 3 l-2 13 l-10 -3 Z M99 149 h10 v13 h-10 Z M126 166 l14 -3 l2 8 l-14 4 Z', '#FFCB3D'),
};
const boots = (colour = '#FFC933', dark = '#E29A10') => both(path('M62 180 H95 V207 Q96 222 80 222 H62 Q46 222 48 210 Q51 203 62 201 Z', colour, EDGE) + path('M59 176 H98 Q100 181 98 187 H59 Q57 181 59 176 Z', dark) + path('M48 214 Q72 219 95 214 Q94 222 80 222 H62 Q48 222 48 214 Z', dark));

/**
 * One animal. wear: { hat, neck, feet } ids from the shop; boots: a colour pair for the puddle; tag: nothing else.
 * crop: 'all' or 'head' (for the bus window and the round button).
 */
export function animal(kind, { wear = {}, rain = null, crop = 'all', cls = '' } = {}) {
  const k = KINDS[kind];
  const body = k.body || k.fur;
  const torso = 'M64 138 Q100 118 136 138 Q150 168 146 196 Q142 216 100 216 Q58 216 54 196 Q50 168 64 138 Z';
  const wool = k.wool ? [[66, 152, 17], [60, 176, 18], [70, 200, 17], [100, 206, 18], [130, 200, 17], [140, 176, 18], [134, 152, 17], [100, 140, 20]].map(([x, y, r]) => ell(x, y, r, r, body)).join('') : '';
  const limb = k.wings
    ? (s) => `<g class="arm ${s}">${path('M66 148 Q38 158 42 190 Q62 192 72 170 Z', k.dark)}</g>`
    : (s) => `<g class="arm ${s}">${line('M68 152 Q53 162 53 184', SHADE, 21)}${line('M66 150 Q50 160 50 181', body, 20)}${k.hand ? ell(50, 185, 10, 9, k.hand) : ''}${k.claws ? path('M41 184 L43 197 L48 189 L51 199 L55 189 L59 196 L60 183 Z', '#fff') : ''}${line('M58 149 Q42 160 41 178', '#fff', 3, 'opacity=".3"')}</g>`;
  const wet = wear.feet === 'wellies' || rain;
  const feet = wet ? '' : both(ell(77, 212, 20, 10.5, k.feet || (k.wool ? k.dark : k.dark)));
  const head = k.flat ? ell(100, 93, 74, 46, k.fur, EDGE) : ell(100, 85, 66, 57, k.fur, k.wool ? '' : EDGE);
  const drop = k.flat ? ell(100, 99, 73, 45, SHADE) : ell(100, 92, 64, 55, SHADE);
  const hat = wear.hat && WEAR[wear.hat] ? `<g class="hat">${WEAR[wear.hat](k)}</g>` : '';
  const neck = wear.neck && NECK[wear.neck] ? NECK[wear.neck](k) : '';
  const view = crop === 'head' ? '18 -22 164 164' : '0 -44 200 270';
  return `<svg class="animal ${kind} ${crop === 'head' ? 'bust' : ''} ${cls}" viewBox="${view}" aria-hidden="true" style="--d:-${(Math.random() * 5).toFixed(1)}s">${crop === 'all' ? ell(100, 218, 58, 7, 'rgba(43,35,80,.16)', 'class="floor"') : ''}<g class="whole">${crop === 'all' && k.back ? `<g class="back">${k.back}</g>` : ''}<g class="tail">${k.tail}</g><g class="trunk">${feet}${path(torso, body, k.wool ? '' : EDGE)}${wool}${k.wool ? '' : ell(100, 184, 30, 27, k.light)}${k.spot || ''}${wet ? boots(...(rain || [])) : ''}${limb('left')}<g transform="translate(200 0) scale(-1 1)">${limb('right')}</g></g>${drop}<g class="neck">${neck}</g><g class="head">${k.ears || ''}${['partyhat', 'crown'].includes(wear.hat) ? '' : k.horn || ''}${head}${k.marks}${both(ell(k.flat ? 46 : 51, k.flat ? 100 : 104, 11, 7.5, k.cheek, 'opacity=".5"'))}${k.front || ''}${k.face}${eyes(k)}${mouths(k)}${hat}</g></g></svg>`;
}
export const WEARABLE = { hat: Object.keys(WEAR), neck: Object.keys(NECK), feet: ['wellies'] };
