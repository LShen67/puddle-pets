// Puddle Pets: all the animals, drawn here. Everybody has the same build; ears, faces, tails and colours make the difference.
// The moods are classes on the picture or around it: glad (laughs), shut (sleeps).

const INK = '#2B2350';
const ell = (cx, cy, rx, ry, fill, more = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, colour, width, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const flip = (x) => `<g transform="translate(200 0) scale(-1 1)">${x}</g>`;
const both = (x) => x + flip(x);

// ---- light and shade ----
// Every colour becomes round: lit from the upper left, deeper on the other side, and a little lighter again at the very edge,
// where the light comes back from the ground. The shade is never grey, but a darker neighbour of the colour itself.
// The blends are kept once for the whole page; the pictures only point to them, so many animals stay quick.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => { const [x, y] = [rgb(a), rgb(b)]; return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
const made = new Set();
let shelf = null;
function blend(id, stops, kind = 'cx=".36" cy=".24" r=".95"') {
  if (typeof document === 'undefined') return '';
  if (!shelf || !shelf.isConnected) {
    made.clear();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
    shelf = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    svg.append(shelf); document.body.append(svg);
  }
  if (!made.has(id)) { made.add(id); shelf.insertAdjacentHTML('beforeend', `<radialGradient id="${id}" ${kind}>${stops.map(([at, colour, see = 1]) => `<stop offset="${at}" stop-color="${colour}"${see < 1 ? ` stop-opacity="${see}"` : ''}/>`).join('')}</radialGradient>`); }
  return `url(#${id})`;
}
/** A round thing of this colour. tint: what its shade leans to */
const ball = (c, tint) => blend(`b${c.slice(1)}${tint.slice(1)}`, [[0, mix(c, '#FFFBF0', 0.46)], [0.34, mix(c, '#FFF3D8', 0.14)], [0.66, c], [0.93, mix(c, tint, 0.42)], [1, mix(c, tint, 0.3)]]) || c;
/** A tummy or a muzzle: soft fur, without an edge */
const soft = (c, tint) => blend(`s${c.slice(1)}`, [[0, mix(c, '#FFFFFF', 0.6)], [0.6, c], [0.86, mix(c, tint, 0.1)], [1, mix(c, tint, 0.14), 0]], 'cx=".47" cy=".42" r=".56"') || c;
const haze = (id, colour, most) => blend(id, [[0, colour, most], [0.45, colour, most * 0.72], [1, colour, 0]], 'cx=".5" cy=".5" r=".5"') || 'none';
const sheen = (x, y, w, h, turn = -24, most = 0.5) => ell(x, y, w, h, haze(`sheen${most * 100}`, '#FFFFFF', most), `transform="rotate(${turn} ${x} ${y})"`);

// ---- what each animal has of its own ----
// fur, dark (ears, feet), light (tummy, muzzle), tint (the shade); glow: the light in the eyes; ears behind the head, face on
// it; hat: where the top of the head is. Colours that are named here are made round by themselves (see animal).
const nose = (d, c = '#3A2A3F') => path(d, c);
/** A plate of the stegosaurus: a kite with round corners, lighter inside. x, y: the middle of its foot; it leans by turn */
const kite = (w, h) => `M${-w * 0.3} 4 Q${-w * 0.6} ${-h * 0.34} ${-w * 0.48} ${-h * 0.46} Q${-w * 0.2} ${-h * 0.7} ${-w * 0.07} ${-h * 0.96} Q0 ${-h * 1.05} ${w * 0.07} ${-h * 0.96} Q${w * 0.2} ${-h * 0.7} ${w * 0.48} ${-h * 0.46} Q${w * 0.6} ${-h * 0.34} ${w * 0.3} 4 Z`;
const plate = (x, y, w, h, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">${path(kite(w, h), '#F0803A')}${path(kite(w * 0.62, h * 0.72), '#FFC46B', 'opacity=".75"')}</g>`;
const KINDS = {
  piglet: {
    fur: '#F8A9B8', dark: '#E97F98', light: '#FFDCE0', tint: '#B23A78', cheek: '#F0577C', glow: '#9A4B6B', hat: 32,
    ears: both(path('M50 64 Q22 24 40 11 Q50 4 64 16 Q82 27 90 44 Z', '#F8A9B8') + path('M55 56 Q36 30 46 21 Q54 17 64 27 Q74 35 79 44 Z', '#E97F98')),
    marks: path('M116 46 Q128 36 143 46 Q154 58 144 66 Q128 72 118 62 Q110 54 116 46 Z', '#C9707C', 'opacity=".42"') + ell(57, 60, 6.5, 5, '#C9707C', 'opacity=".36"'),
    spot: path('M121 190 q7 -6 14 0 q5 7 -3 10 q-10 2 -12 -3 q-2 -4 1 -7 Z', '#C9707C', 'opacity=".34"'),
    face: ell(100, 109, 27, 18, '#B23A78', 'opacity=".2"') + ell(100, 105, 27, 18.5, '#F2849B') + sheen(92, 95, 15, 6, -8, 0.6) + both(ell(91, 106, 4.6, 6.6, '#9C2F55') + ell(91.6, 108, 3, 4, '#C24E74', 'opacity=".7"')),
    mouth: 129, tail: line('M146 186 q20 -4 16 -18 q-5 -12 -14 -4 q-6 9 6 12 q16 2 22 -14', '#E97F98', 7.5) + line('M150 182 q13 -5 9 -15 q-3 -6 -8 -2', '#FFD3DA', 2, 'opacity=".7"'),
  },
  puppy: {
    fur: '#E5AA64', dark: '#86503A', light: '#FFF2DE', tint: '#8A3B1C', cheek: '#F0764F', glow: '#9A5A34', hat: 30,
    front: both(path('M54 44 Q14 38 11 90 Q11 128 32 127 Q54 120 63 64 Z', '#8A3B1C', 'opacity=".2" transform="translate(3 4)"') + path('M54 43 Q14 37 11 89 Q11 127 32 126 Q53 119 62 62 Z', '#86503A') + path('M46 56 Q24 58 22 92 Q23 114 33 112 Q46 102 51 66 Z', '#A8694C', 'opacity=".75"') + line('M30 118 q5 1 9 -6', '#5E3325', 2, 'opacity=".5"')),
    marks: path('M100 27 Q114 50 110 90 L90 90 Q86 50 100 27 Z', '#FFF2DE') + path('M112 62 Q140 54 149 80 Q150 104 130 108 Q112 104 111 84 Z', '#86503A', 'opacity=".55"') + line('M95 36 l2 8 M104 35 l-1 8', '#E9D3B2', 2, 'opacity=".8"'),
    face: ell(100, 115, 36, 24, '#8A3B1C', 'opacity=".16"') + path('M100 90 Q134 90 136 112 Q134 134 112 135 Q104 135 100 130 Q96 135 88 135 Q66 134 64 112 Q66 90 100 90 Z', '#FFF2DE') + nose('M84 97 Q100 88 116 97 Q115 112 100 114 Q85 112 84 97 Z') + sheen(94, 97, 9, 4, -8, 0.85) + line('M100 114 v7', INK, 3) + both(ell(79, 117, 1.5, 1.5, '#C9A27C') + ell(74, 112, 1.5, 1.5, '#C9A27C') + ell(82, 111, 1.5, 1.5, '#C9A27C')),
    mouth: 122, tongue: true, tail: line('M142 190 Q172 184 170 152', '#86503A', 16) + line('M170.5 157 Q171 151 169 146', '#FFF6E8', 14) + line('M166 155 Q166.5 150 165.6 147', '#fff', 3, 'opacity=".8"'),
  },
  kitten: {
    fur: '#F8A551', dark: '#D87426', light: '#FFF2DE', tint: '#B03A10', cheek: '#F2603E', glow: '#5F8F4A', hat: 32,
    ears: both(path('M40 78 L36 18 Q38 6 50 13 L92 40 Z', '#F8A551') + path('M49 60 L46 30 Q48 23 56 28 L78 43 Z', '#F4AFA6') + line('M50 56 q4 -9 2 -18 M58 52 q5 -6 3 -14', '#FFF2DE', 2.6, 'opacity=".9"')),
    marks: path('M96 28 Q100 25 104 28 L102 55 Q100 59 98 55 Z M82 32 Q86 28 89 31 L91 50 Q90 53 88 51 Z M118 32 Q114 28 111 31 L109 50 Q110 53 112 51 Z', '#D87426') + both(path('M33 84 Q44 84 53 90 Q44 93 32 91 Z M34 101 Q44 99 53 102 Q45 108 36 109 Z', '#D87426')),
    face: both(ell(87, 114, 18, 13, '#B03A10', 'opacity=".13"')) + both(ell(87, 111, 18, 13.5, '#FFF2DE')) + path('M90 99 Q100 94 110 99 Q108 108 100 110 Q92 108 90 99 Z', '#E8607A') + sheen(96, 99, 5, 2.4, -6, 0.9) + both(ell(78, 112, 1.3, 1.3, '#D9B48C') + ell(81, 117, 1.3, 1.3, '#D9B48C') + line('M66 108 Q50 104 30 102 M66 114 Q50 114 33 119', '#FFFFFF', 2.2, 'opacity=".95"')),
    mouth: 115, cat: true, tail: line('M144 196 Q182 190 176 150 Q172 128 158 138', '#F8A551', 16) + line('M176 170 l-3 1 M177 154 l-3 0', '#D87426', 13, 'stroke-linecap="butt"') + line('M166 133 Q162 133 158 138', '#FFF6E8', 15) + line('M163 129 Q159 130 156 134', '#fff', 3, 'opacity=".8"'),
  },
  bunny: {
    fur: '#BBAFDC', dark: '#9686C6', light: '#F8F3FE', tint: '#53309A', cheek: '#F06C98', glow: '#7A4FA8', hat: 34,
    ears: path('M80 46 Q46 20 51 -22 Q60 -43 79 -22 Q95 8 98 40 Z', '#BBAFDC') + path('M81 34 Q58 12 61 -17 Q66 -28 76 -14 Q86 8 90 33 Z', '#F5B3CC') + path('M104 40 Q110 2 142 -13 Q178 -20 188 10 Q190 32 172 27 Q156 5 141 19 Q131 31 125 48 Z', '#BBAFDC') + path('M150 -1 Q172 -4 180 14 Q181 21 174 20 Q162 2 150 -1 Z', '#F5B3CC'),
    marks: path('M88 40 Q94 32 97 42 Q100 30 104 42 Q108 33 112 41 Q110 53 100 54 Q90 53 88 40 Z', '#F8F3FE'),
    face: both(ell(86, 115, 18, 14, '#53309A', 'opacity=".12"')) + both(ell(86, 112, 18, 14.5, '#F8F3FE')) + path('M90 98 Q100 93 110 98 Q108 107 100 109 Q92 107 90 98 Z', '#F07FA4') + sheen(96, 98, 5, 2.4, -6, 0.9) + both(ell(77, 113, 1.3, 1.3, '#BBAFDC') + ell(80, 118, 1.3, 1.3, '#BBAFDC') + line('M66 109 Q52 105 36 104 M66 115 Q52 116 38 121', '#FFFFFF', 2.1, 'opacity=".95"')),
    mouth: 115, teeth: true, tail: [[146, 190, 15], [156, 184, 11], [157, 195, 11], [149, 200, 10]].map(([x, y, r]) => ell(x, y, r, r, '#F8F3FE')).join(''),
  },
  dino: {
    fur: '#74C766', dark: '#3F9A52', light: '#E9F6BE', tint: '#0B6A62', cheek: '#F5A04A', glow: '#3E8A4C', hat: 30, plates: true,
    ears: path('M78 40 Q72 16 78 6 Q92 10 98 32 Z M96 34 Q96 8 106 -6 Q122 8 122 36 Z M118 42 Q126 20 141 15 Q150 28 146 52 Z', '#F79A3C'),
    marks: [[58, 54, 7.5, 6], [71, 43, 5, 4], [66, 66, 3.4, 2.8], [146, 62, 6.4, 5], [139, 74, 3.4, 2.8]].map(([x, y, a, b]) => ell(x, y, a, b, '#3F9A52', 'opacity=".5"')).join(''),
    face: ell(100, 117, 47, 25, '#0B6A62', 'opacity=".14"') + ell(100, 113, 47, 25.5, '#A9E08C') + both(ell(86, 101, 4.2, 5.2, '#2C7A46') + ell(85, 99.6, 1.3, 1.5, '#E9F6BE', 'opacity=".8"')),
    mouth: 115, wide: true, tail: path('M150 176 L163 156 Q170 166 169 184 Z M168 184 L186 170 Q189 184 182 199 Z', '#F79A3C') + path('M130 166 Q184 168 196 208 Q198 216 188 215 Q156 216 124 208 Z', '#74C766'),
  },
  dragon: {
    fur: '#EA4238', dark: '#B92A30', light: '#FFF7E6', tint: '#7A0B3E', cheek: '#FF8E7C', glow: '#E8912A', hat: 30, iris: true, claws: true, fangs: true, plates: true,
    back: both(path('M70 172 Q36 120 16 30 Q-6 50 -14 88 Q2 88 6 104 Q-8 120 -9 146 Q8 139 18 150 Q16 170 25 186 Q44 174 70 186 Z', '#EFC7B6') + path('M12 25 Q17 20 20 27 Q40 110 72 166 L62 176 Q26 112 12 25 Z', '#EA4238') + path('M66 170 Q34 142 4 100 Q34 128 70 162 Z M66 178 Q42 166 15 149 Q42 157 70 172 Z', '#D0705C', 'opacity=".75"')),
    horn: path('M84 40 Q91 14 102 -8 Q111 14 116 40 Z', '#FFF4DC') + line('M88.5 27 Q101 33 112.5 24 M92.5 13 Q102 18 108.5 11 M96.5 2 Q102 5 106 1', '#D8BE97', 2.6),
    ears: both(path('M40 72 Q18 36 28 2 Q62 12 86 42 Z', '#EA4238') + path('M46 58 Q31 36 36 16 Q56 25 71 42 Z', '#EFC7B6')),
    marks: [[126, 42], [138, 52], [127, 55], [140, 65], [115, 45]].map(([x, y]) => line(`M${x - 5} ${y} q5 6 10 0`, '#8E1733', 2.4, 'opacity=".5"')).join('') + both(line('M37 92 q5 5 9 0 M40 101 q5 5 9 0', '#8E1733', 2.2, 'opacity=".35"')),
    face: ell(100, 119, 42, 23, '#7A0B3E', 'opacity=".2"') + ell(100, 115, 42, 23.5, '#F56A5C') + sheen(88, 100, 20, 6, -8, 0.4) + both(ell(86, 105, 4.4, 5.4, '#7D1524') + ell(85, 103.6, 1.4, 1.5, '#FFD0C4', 'opacity=".8"')),
    mouth: 118, wide: true, tail: line('M138 196 Q176 214 184 192', '#EA4238', 13) + path('M170 193 Q178 186 189 168 Q198 184 200 198 Q186 192 170 193 Z', '#B92A30'),
  },
  stego: {
    fur: '#3FB8B0', dark: '#1F8288', light: '#FFF1C9', tint: '#15427E', cheek: '#FF9A7A', glow: '#2F7F7A', hat: 30, plates: true,
    ears: plate(36, 78, 30, 34, -76) + plate(164, 78, 30, 34, 76) + plate(47, 52, 36, 42, -50) + plate(153, 52, 36, 42, 50) + plate(70, 36, 38, 42, -24) + plate(130, 36, 38, 42, 24),
    horn: plate(100, 36, 42, 36, 0),
    marks: [[55, 60, 8, 6.4], [68, 47, 5, 4], [145, 60, 8, 6.4], [132, 47, 5, 4], [100, 45, 6.4, 4.6], [86, 40, 3.4, 2.6], [114, 40, 3.4, 2.6]].map(([x, y, a, b]) => ell(x, y, a, b, '#1F8288', 'opacity=".42"')).join(''),
    spot: [[62, 158, 5, 4], [138, 158, 5, 4]].map(([x, y, a, b]) => ell(x, y, a, b, '#1F8288', 'opacity=".4"')).join(''),
    face: ell(100, 118, 42, 24, '#15427E', 'opacity=".16"') + ell(100, 114, 42, 24, '#8EDBCB') + sheen(88, 99, 20, 5.5, -8, 0.45) + both(ell(88, 104, 3.8, 4.8, '#135A66') + ell(87, 102.7, 1.2, 1.4, '#FFF1C9', 'opacity=".8"')),
    mouth: 117, wide: true, tail: plate(150, 180, 22, 26, 22) + plate(167, 176, 18, 22, 32) + path('M178 178 Q178 164 184 154 Q190 166 189 180 Z M190 184 Q194 170 204 163 Q206 178 200 190 Z', '#FFF4DC') + path('M128 168 Q152 184 180 172 Q196 168 203 178 Q208 190 194 201 Q164 222 124 210 Z', '#3FB8B0') + path('M192 192 Q206 186 215 190 Q208 200 194 202 Z', '#FFF4DC') + ell(160, 196, 5, 4, '#1F8288', 'opacity=".4"') + ell(176, 190, 3.6, 3, '#1F8288', 'opacity=".4"'),
  },
  duckling: {
    fur: '#FFD043', dark: '#F5AC1B', light: '#FFF0AE', tint: '#D9580C', cheek: '#F97B45', glow: '#8A5A2A', hat: 32,
    ears: path('M96 38 Q78 26 84 8 Q94 14 98 28 Q96 10 110 2 Q112 16 105 28 Q112 16 125 17 Q120 32 106 40 Z', '#FFD043'),
    marks: '',
    face: path('M70 107 Q84 94 100 97 Q116 94 130 107 Q120 125 100 125 Q80 125 70 107 Z', '#B2440A', 'opacity=".22"') + path('M70 104 Q84 90 100 93 Q116 90 130 104 Q119 121 100 121 Q81 121 70 104 Z', '#F4802A') + line('M75 105 Q100 113 125 105', '#B94F0C', 3) + sheen(90, 97, 13, 3.6, -8, 0.75) + both(ell(93, 99.5, 2, 1.6, '#B94F0C')),
    beak: true, wings: true, feet: '#F4802A', tail: path('M138 200 Q166 210 184 190 Q176 190 174 184 Q184 182 185 172 Q162 170 136 184 Z', '#F5AC1B'),
  },
  frog: {
    fur: '#5FC06A', dark: '#2F8C50', light: '#EAF7BF', tint: '#06605E', cheek: '#FF8FA0', glow: '#3E8A4C', hat: 48, eyes: [[66, 46], [134, 46]], plates: false,
    ears: both(ell(66, 49, 28, 27, '#5FC06A') + ell(66, 47, 20, 20, '#FDFEF8')),
    marks: [[100, 60, 6.5, 4.2], [84, 68, 4.2, 3], [117, 69, 4.2, 3], [132, 82, 3.4, 2.6], [66, 83, 3.4, 2.6]].map(([x, y, a, b]) => ell(x, y, a, b, '#2F8C50', 'opacity=".42"')).join(''),
    face: both(ell(94, 87, 2.6, 3.4, '#1F6B40')) + ell(100, 120, 44, 13, haze('frogchin', '#EAF7BF', 0.55)),
    mouth: 100, grin: true, flat: true, tail: '',
  },
  lamb: {
    fur: '#FBDCC2', dark: '#D9A583', light: '#FFFCF4', tint: '#B5654A', cheek: '#F5818F', glow: '#8A5A4A', hat: 24, body: '#FFFAEE', bodytint: '#C9A07C', hand: '#F3CBAE',
    ears: both(path('M50 76 Q8 66 9 90 Q24 108 56 94 Z', '#FBDCC2') + path('M44 82 Q19 78 19 89 Q31 98 49 90 Z', '#F4AFA9')),
    marks: [[50, 58, 19], [150, 58, 19], [66, 39, 22], [134, 39, 22], [83, 48, 16], [117, 48, 16], [100, 29, 25]].map(([x, y, r]) => ell(x, y, r, r * 0.95, '#FFFAEE')).join('') + line('M58 42 q7 -8 13 1 q2 7 -5 7 M92 28 q8 -9 15 0 q2 8 -6 8 M128 42 q8 -7 13 2 q1 6 -5 6 M44 60 q5 -5 9 1 M146 60 q5 -5 9 1', '#E2CBAA', 2.8),
    face: path('M88 99 Q100 93 112 99 Q109 110 100 112 Q91 110 88 99 Z', '#CE7F78') + sheen(95, 99, 5.5, 2.4, -6, 0.8) + line('M100 112 v5', INK, 2.6),
    mouth: 116, wool: true, tail: [[148, 186, 14], [158, 190, 10], [152, 196, 10]].map(([x, y, r]) => ell(x, y, r, r, '#FFFAEE')).join(''),
  },
  bear: {
    fur: '#B67A4E', dark: '#7E4B30', light: '#F8DAB0', tint: '#5A1F1A', cheek: '#F2734E', glow: '#8A4F30', hat: 30,
    ears: both(ell(49, 42, 24, 23, '#B67A4E') + ell(51, 45, 14, 13, '#F8DAB0')),
    marks: path('M92 31 Q96 22 99 31 Q103 20 106 31 Q112 25 110 34 Q100 40 92 31 Z', '#B67A4E') + line('M94 33 q2 4 5 3 M104 33 q0 4 4 3', '#7E4B30', 2, 'opacity=".5"'),
    face: ell(100, 115, 32, 23, '#5A1F1A', 'opacity=".16"') + ell(100, 111, 32, 23.5, '#F8DAB0') + nose('M85 97 Q100 88 115 97 Q114 110 100 112 Q86 110 85 97 Z') + sheen(94, 96.5, 8.5, 3.8, -8, 0.85) + line('M100 112 v7', INK, 3),
    mouth: 120, tail: ell(147, 190, 13, 13, '#7E4B30'),
  },
  mouse: {
    fur: '#A5B9D4', dark: '#7488AE', light: '#F2F6FC', tint: '#2E4394', cheek: '#F06C90', glow: '#55699A', hat: 34,
    ears: both(ell(39, 42, 37, 36, '#A5B9D4') + ell(41, 45, 26, 25, '#F7B2C6')),
    marks: path('M93 31 Q97 22 100 31 Q104 21 107 31 Q100 37 93 31 Z', '#A5B9D4'),
    face: ell(100, 117, 27, 17, '#2E4394', 'opacity=".14"') + ell(100, 114, 27, 17.5, '#F2F6FC') + ell(100, 102, 9, 7.4, '#EC6280') + sheen(97, 99, 4, 2.4, -10, 0.95) + both(line('M72 110 Q56 105 40 104 M72 116 Q56 117 42 122', '#FFFFFF', 2.1, 'opacity=".95"')),
    mouth: 116, teeth: true, tail: line('M142 200 Q176 206 174 180 Q170 162 186 158', '#EE8AA4', 7.5),
  },
};
export const ANIMALS = Object.keys(KINDS);
/** How high the middle of the head reaches, ears and horns as well: the smaller, the higher. (The feet are at 218) */
export const TOP = { dragon: -8, stego: -7, piglet: 4, puppy: 27, kitten: 6, bunny: -43, dino: -6, duckling: 2 };

// ---- eyes and mouths: all moods are in the picture, and the style sheet shows one of them ----
function eyes(k, covered) {
  const at = k.eyes || [[74, 84], [126, 84]];
  const big = k.eyes ? 1.16 : 1;
  const [w, h] = k.iris ? [8, 11] : [10.6 * big, 12.8 * big];
  const dark = blend(`eye${k.glow.slice(1)}`, [[0, mix(k.glow, '#FFD9A0', 0.25)], [0.3, mix(k.glow, '#2B1B3F', 0.45)], [0.62, '#2A1D3E'], [1, '#150E28']], 'cx=".5" cy=".98" r=".95"') || INK;
  const gold = k.iris ? blend('gold', [[0, '#FFF08A'], [0.45, '#FFD22E'], [0.82, '#F7A81B'], [1, '#B8620F']], 'cx=".45" cy=".62" r=".62"') || '#FFD02E' : '';
  const open = at.map(([x, y]) => `<g class="blink" style="transform-origin:${x}px ${y}px">${k.iris ? (covered ? '' : ell(x, y + 1.6, 18.6, 18.6, k.tint, 'opacity=".32"') + ell(x, y, 17, 17, gold)) : ell(x, y + 1.4, w + 1.6, h + 1.2, k.eyes ? '#5B7A4A' : k.tint, 'opacity=".22"')}${ell(x, y, w, h, dark)}${ell(x - w * 0.32, y - h * 0.36, w * 0.4, h * 0.36, '#fff')}${ell(x + w * 0.36, y + h * 0.36, w * 0.19, h * 0.16, '#fff', 'opacity=".9"')}</g>`).join('');
  const lid = k.eyes ? at.map(([x, y]) => ell(x, y - 0.5, 20.6, 20.6, k.fur)).join('') : '';
  const shut = lid + at.map(([x, y]) => line(`M${x - 11} ${y} q11 10 22 0`, INK, 4.6)).join('');
  const glad = lid + at.map(([x, y]) => line(`M${x - 11} ${y + 5} q11 -15 22 0`, INK, 5.2)).join('');
  const brow = k.eyes ? '' : line(`M${at[0][0] - 9} ${at[0][1] - 20} q7 -6 15 -3 M${at[1][0] - 6} ${at[1][1] - 23} q8 -3 15 3`, mix(k.dark, k.tint, 0.3), 3.4, 'opacity=".55"');
  return `${brow}<g class="e-open">${open}</g><g class="e-shut">${shut}</g><g class="e-glad">${glad}</g>`;
}
function mouths(k) {
  const inside = blend('mouth', [[0, '#B03A5A'], [1, '#5C1538']], 'cx=".5" cy=".9" r=".9"') || '#7C2745';
  if (k.beak) {   // a beak opens by itself
    return `<g class="m-open">${path('M76 108 Q100 116 124 108 Q117 136 100 136 Q83 136 76 108 Z', '#B94F0C') + ell(100, 126, 12, 6.5, '#F8899A')}${path('M70 104 Q84 88 100 91 Q116 88 130 104 Q115 113 100 112 Q85 113 70 104 Z', '#F4802A')}${sheen(90, 96, 13, 3.4, -8, 0.75)}</g>`;
  }
  const y = k.mouth;
  const w = k.grin ? 46 : k.wide ? 27 : 12;
  const d = k.grin ? 24 : k.wide ? 13 : 7;
  let smile = k.cat || k.teeth ? line(`M100 ${y - 4} v4 q-7 9 -16 3 M100 ${y} q7 9 16 3`, INK, 3.2) : line(`M${100 - w} ${y} Q100 ${y + d * 1.7} ${100 + w} ${y}`, INK, 3.8);
  if (k.wide || k.grin) smile += line(`M${100 - w - 3} ${y - 2} q3 1 4 5 M${100 + w + 3} ${y - 2} q-3 1 -4 5`, INK, 2.8);
  if (k.teeth) smile = path(`M94 ${y + 3} h12 v8 q0 3 -3 3 h-6 q-3 0 -3 -3 Z`, '#fff', 'stroke="#CFC7DC" stroke-width="1.2"') + line(`M100 ${y + 4} v9`, '#CFC7DC', 1.2) + smile;
  const fangs = (at) => (k.fangs ? both(path(`M${at} ${y + 2} L${at + 4} ${y + 13} L${at + 9} ${y + 4} Z`, '#FFFDF4')) : '');
  smile = fangs(81) + smile;
  if (k.tongue) smile = path(`M92 ${y + 5} q0 17 9 17 q9 0 8 -17 Z`, '#F8899A') + line(`M100.5 ${y + 8} v8`, '#D95F78', 1.8) + smile;
  const o = Math.max(w * 0.86, 15);
  const open = path(`M${100 - o} ${y - 2} Q100 ${y + 4} ${100 + o} ${y - 2} Q${100 + o * 0.9} ${y + 23} 100 ${y + 24} Q${100 - o * 0.9} ${y + 23} ${100 - o} ${y - 2} Z`, inside) + ell(100, y + 16.5, o * 0.58, 6.4, '#F8899A') + sheen(97, y + 14.5, o * 0.3, 2.4, -6, 0.5) + fangs(81);
  return `<g class="m-smile">${smile}</g><g class="m-open">${open}</g>`;
}

// ---- things to wear. They come from the shop ----
const WEAR = {
  partyhat: (k) => `<g transform="translate(100 ${k.hat + 7})">${path('M-27 0 Q0 9 27 0 L3 -56 Q0 -61 -3 -56 Z', '#3E9BD6') + path('M-20.5 -14 Q0 -6 21 -14 L15.6 -26.5 Q0 -20 -15 -26.5 Z', '#FFCB3D') + path('M-9 -40 Q0 -36 9.5 -40 L5.4 -50 Q0 -47 -5 -50 Z', '#FFCB3D') + path('M-20 -2 L-4 -52 L-1 -55 L-7 1 Z', '#fff', 'opacity=".22"') + ell(0, -60, 9.5, 9.5, '#F2604B')}</g>`,
  crown: (k) => `<g transform="translate(100 ${k.hat + 8})">${path('M-36 0 Q0 11 36 0 L40 -35 Q40 -40 35 -37 L21 -23 L3 -46 Q0 -50 -3 -46 L-21 -23 L-35 -37 Q-40 -40 -40 -35 Z', '#FFC933') + path('M-36 0 Q0 11 36 0 L37 -8 Q0 3 -37 -8 Z', '#E89E17') + line('M-37 -33 L-35 -12 M-2 -44 L-16 -20', '#FFF3B8', 2.6, 'opacity=".8"') + ell(0, -12, 6.4, 7.4, '#F2604B') + ell(-23, -14, 5, 5.6, '#3E9BD6') + ell(23, -14, 5, 5.6, '#62BD68') + [[-1.8, -15], [-24.4, -16], [21.6, -16]].map(([x, y]) => ell(x, y, 1.7, 2, '#fff', 'opacity=".85"')).join('') + [[-38, -37], [0, -48], [38, -37]].map(([x, y]) => ell(x, y, 4.4, 4.4, '#FFC933')).join('')}</g>`,
  bow: (k) => `<g transform="translate(${k.eyes ? 100 : 144} ${k.eyes ? k.hat + 14 : k.hat + 10}) rotate(${k.eyes ? 0 : 20}) scale(${k.eyes ? 0.72 : 1})">${path('M0 0 Q-32 -25 -35 -4 Q-35 21 0 0 Z', '#F2604B') + path('M0 0 Q32 -25 35 -4 Q35 21 0 0 Z', '#F2604B') + path('M-7 -2 Q-22 -12 -26 -4 M7 -2 Q22 -12 26 -4', 'none', 'stroke="#B23226" stroke-width="3" stroke-linecap="round" opacity=".7"') + ell(0, 0, 8.5, 9, '#D9483A')}</g>`,
  glasses: (k) => { const [[x, y], [x2]] = k.eyes || [[74, 84], [126, 84]]; return `<g>${path(`M${x - 22} ${y - 13} H${x + 21} Q${x + 22} ${y + 18} ${x} ${y + 18} Q${x - 21} ${y + 18} ${x - 22} ${y - 13} Z M${x2 - 21} ${y - 13} H${x2 + 22} Q${x2 + 21} ${y + 18} ${x2} ${y + 18} Q${x2 - 22} ${y + 18} ${x2 - 21} ${y - 13} Z`, '#2E2456', 'stroke="#F2604B" stroke-width="5.5" stroke-linejoin="round"') + line(`M${x + 21} ${y - 9} Q100 ${y - 16} ${x2 - 21} ${y - 9}`, '#F2604B', 5.5) + line(`M${x - 12} ${y + 3} l10 -11 M${x - 4} ${y + 5} l6 -7 M${x2 - 11} ${y + 3} l10 -11 M${x2 - 3} ${y + 5} l6 -7`, '#fff', 3.4, 'opacity=".5"')}</g>`; },
};
const NECK = {
  scarf: () => path('M119 152 L135 148 L143 184 Q132 190 124 187 Z', '#3E9BD6') + path('M58 133 Q100 153 142 133 Q148 146 139 153 Q100 169 61 153 Q52 146 58 133 Z', '#3E9BD6') + path('M76 145 l10 3 l-2 13 l-10 -3 Z M99 149 h10 v13 h-10 Z M126 166 l14 -3 l2 8 l-14 4 Z', '#FFCB3D') + line('M62 139 Q100 156 138 139', '#BFE3F7', 2, 'opacity=".7"') + line('M126 186 l1 5 M132 187 l1 5 M138 185 l1 5', '#3E9BD6', 2.6),
};
const boots = (colour = '#FFC933', dark = '#E29A10') => both(path('M62 180 H95 V207 Q96 222 80 222 H62 Q46 222 48 210 Q51 203 62 201 Z', colour) + path('M59 176 H98 Q100 181 98 187 H59 Q57 181 59 176 Z', dark) + path('M48 214 Q72 219 95 214 Q94 222 80 222 H62 Q48 222 48 214 Z', dark) + line('M67 191 v8 M58 207 q3 -3 7 -3.4', '#fff', 3.2, 'opacity=".55"'));
const CLOTH = ['#3E9BD6', '#FFCB3D', '#FFC933', '#F2604B', '#E89E17', '#62BD68', '#D9483A', '#E29A10', '#C9402F', '#2877AE'];

/** Makes every named colour round: all that is filled with it, and thick lines such as tails. */
function round(s, colours, tint) {
  for (const c of colours) if (c) s = s.replaceAll(`fill="${c}"`, `fill="${ball(c, tint)}"`).replace(new RegExp(`stroke="${c}" stroke-width="(7\\.5|1[2-9])"`, 'g'), `stroke="${ball(c, tint)}" stroke-width="$1"`);
  return s;
}

/**
 * One animal. wear: { hat, neck, feet } ids from the shop; rain: a colour pair for its boots in the puddle.
 * crop: 'all' or 'head' (for the bus window and the round button).
 */
export function animal(kind, { wear = {}, rain = null, crop = 'all', cls = '' } = {}) {
  const k = KINDS[kind];
  const body = k.body || k.fur;
  const shade = (x, more) => path(x, k.tint, more);
  const torso = 'M66 136 Q100 120 134 136 Q151 166 148 195 Q145 217 100 217 Q55 217 52 195 Q49 166 66 136 Z';
  const wool = k.wool ? [[66, 150, 17], [134, 150, 17], [60, 174, 18], [140, 174, 18], [66, 199, 17], [134, 199, 17], [100, 205, 19], [84, 166, 20], [116, 166, 20], [100, 186, 22], [84, 196, 16], [116, 196, 16]].map(([x, y, r]) => ell(x, y, r, r, body)).join('') + line('M88 172 q6 -7 11 1 M112 186 q6 -7 11 1 M78 192 q6 -6 10 1 M100 200 q6 -6 11 0', '#E2CBAA', 2.6) : '';
  const arm = 'M62 141 C49 147 38 164 37 183 C36 195 43 201 51 200 C59 199 62 193 63 184 C64 174 67 166 71 158 C73 150 69 142 62 141 Z';
  const limb = k.wings
    ? (s) => `<g class="arm ${s}">${shade('M70 146 Q36 154 38 186 Q40 198 50 194 Q66 190 76 168 Z', 'opacity=".2" transform="translate(2.5 3)"')}${path('M70 146 Q34 154 37 186 Q40 198 49 192 Q52 200 59 191 Q72 184 76 168 Z', k.dark)}${line('M47 190 Q46 180 50 172 M57 189 Q58 180 62 174', k.tint, 2.2, 'opacity=".35"')}</g>`
    : (s) => `<g class="arm ${s}">${shade(arm, 'opacity=".22" transform="translate(3 3.4)"')}${path(arm, body)}${k.hand ? ell(50, 190, 12, 10.5, k.hand) : ''}${k.claws ? path('M40 189 L42 203 L47.5 194 L51 205 L55.5 194 L60 202 L61.5 188 Z', '#FFFDF4') : line('M46.5 193 q-.4 3.4 .6 5.6 M53 193.4 q0 3.4 .4 5.4', k.tint, 1.9, 'opacity=".4"')}</g>`;
  const wet = wear.feet === 'wellies' || rain;
  const feet = wet ? '' : both(ell(76, 212, 22, 11.5, k.feet || k.dark) + (k.feet ? line('M64 211 l-4 6 M74 213 v7 M84 212 l3 6', k.tint, 2, 'opacity=".35"') : line('M66 214 q.6 4 1.2 6 M76 215 v6.4 M86 214 q-.4 4 -1 6', k.tint, 2, 'opacity=".45"')));
  const skull = k.flat ? ell(100, 93, 75, 47, k.fur) : path('M100 27 C141 27 167 52 167 87 C167 121 140 143 100 143 C60 143 33 121 33 87 C33 52 59 27 100 27 Z', k.fur);
  const drop = ell(100, k.flat ? 140 : 145, 47, 15, haze(`drop${kind}`, mix(k.tint, '#1E1440', 0.25), 0.5));
  const tummy = k.wool ? '' : ell(100, 184, 34, 31, soft(k.light, k.tint)) + (k.plates ? line('M79 172 Q100 180 121 172 M75 185 Q100 194 125 185 M80 198 Q100 206 120 198', mix(k.light, k.tint, 0.3), 2.4, 'opacity=".55"') : '');
  const blush = both(ell(k.flat ? 45 : 51, k.flat ? 101 : 107, 15, 10.5, haze(`cheek${k.cheek.slice(1)}`, k.cheek, 0.72)));
  const hat = wear.hat && WEAR[wear.hat] ? `<g class="hat">${WEAR[wear.hat](k)}</g>` : '';
  const neck = wear.neck && NECK[wear.neck] ? NECK[wear.neck](k) : '';
  const view = crop === 'head' ? '18 -22 164 164' : '0 -44 200 270';
  const dressed = (s) => round(s, CLOTH, '#5A1F4A');
  const own = (s) => round(s, [k.fur, k.dark, k.light, k.hand, k.feet, '#F79A3C', '#F4AFA6', '#F5B3CC', '#F7B2C6', '#F4AFA9', '#EFC7B6', '#F2849B', '#F56A5C', '#A9E08C', '#E8607A', '#F07FA4', '#EC6280', '#CE7F78', '#3A2A3F', '#FFF4DC', '#F0803A', '#FFC46B', '#8EDBCB', '#F8899A', '#EE8AA4'], k.tint);
  const fleece = (s) => (k.body ? round(s, [k.body], k.bodytint) : s);
  const back = crop === 'all' && k.back ? `<g class="back">${k.back}</g>` : '';
  const horn = ['partyhat', 'crown'].includes(wear.hat) ? '' : k.horn || '';
  return `<svg class="animal ${kind} ${crop === 'head' ? 'bust' : ''} ${cls}" viewBox="${view}" aria-hidden="true" style="--d:-${(Math.random() * 5).toFixed(1)}s">${crop === 'all' ? ell(100, 218, 68, 9.5, haze('floor', '#2B2350', 0.42), 'class="floor"') : ''}<g class="whole">`
    + `${fleece(own(`${back}<g class="tail">${k.tail}</g><g class="trunk">${feet}${path(torso, body)}${wool}${tummy}${k.spot || ''}`))}${wet ? round(boots(...(rain || [])), [...CLOTH, ...(rain || [])], '#5A1F4A') : ''}${fleece(own(`${limb('left')}<g transform="translate(200 0) scale(-1 1)">${limb('right')}</g></g>`))}${drop}<g class="neck">${dressed(neck)}</g>`
    + `<g class="head">${fleece(own(`${k.ears || ''}${horn}${skull}${k.marks}${sheen(k.flat ? 66 : 73, k.flat ? 68 : 51, k.wool ? 0.1 : 31, k.wool ? 0.1 : 15)}${blush}${k.front || ''}${k.face}${eyes(k, wear.hat === 'glasses')}${mouths(k)}`))}${dressed(hat)}</g></g></svg>`;
}
export const WEARABLE = { hat: Object.keys(WEAR), neck: Object.keys(NECK), feet: ['wellies'] };
