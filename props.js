// Puddle Pets: everything that is not an animal. Food, toys, things for the garden, coins and the pictures on the buttons.

const INK = '#2B2350';
export const ell = (cx, cy, rx, ry, fill, more = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
export const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d, colour, width, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const svg = (w, h, inside, cls = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
const EDGE = 'stroke="#fff" stroke-opacity=".38" stroke-width="2.4"';

// ---- an apple, a star and a coin: these are counted ----
const APPLE = {
  red: ['#EC4B3F', '#C93428', '#FF8A7A'],
  green: ['#8CCB3F', '#67A52B', '#C6EC86'],
};
export const apple = (colour = 'red') => { const [a, b, c] = APPLE[colour]; return svg(100, 108, line('M51 26 Q50 12 58 5', '#7A4A2C', 6) + path('M56 17 Q70 0 90 9 Q82 28 56 17 Z', '#5DAA4A') + path('M50 28 Q36 17 21 25 Q4 36 8 62 Q14 92 34 101 Q43 104 50 99 Q57 104 66 101 Q86 92 92 62 Q96 36 79 25 Q64 17 50 28 Z', a, EDGE) + path('M70 99 Q88 88 92 62 Q95 40 83 29 Q90 70 52 98 Q60 104 70 99 Z', b, 'opacity=".55"') + line('M20 56 Q19 41 30 36', c, 7), 'apple'); };
const STAR = { yellow: ['#FFD23F', '#F0A91B', '#FFEFA8'], pink: ['#FF8FB0', '#E8608A', '#FFD3DF'] };
export const star = (colour = 'yellow') => { const [a, b, c] = STAR[colour]; return svg(100, 100, path('M50 8 Q54 8 56 13 L64 33 L85 35 Q94 37 88 44 L72 58 L77 80 Q78 90 69 86 L50 75 L31 86 Q22 90 23 80 L28 58 L12 44 Q6 37 15 35 L36 33 L44 13 Q46 8 50 8 Z', a, `stroke="${b}" stroke-width="5" stroke-linejoin="round"`) + line('M36 40 L42 39', c, 6) + ell(41, 52, 3.6, 4.6, INK) + ell(59, 52, 3.6, 4.6, INK) + line('M44 61 q6 6 12 0', INK, 3) + ell(33, 60, 4, 2.6, '#F2604B', 'opacity=".45"') + ell(67, 60, 4, 2.6, '#F2604B', 'opacity=".45"'), 'star'); };
export const paw = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})">${path('M0 2 Q13 2 17 14 Q19 25 8 25 Q0 22 -8 25 Q-19 25 -17 14 Q-13 2 0 2 Z', fill)}${ell(-18, -2, 5.6, 7.4, fill, 'transform="rotate(-24 -18 -2)"')}${ell(-7, -11, 5.8, 8, fill, 'transform="rotate(-8 -7 -11)"')}${ell(7, -11, 5.8, 8, fill, 'transform="rotate(8 7 -11)"')}${ell(18, -2, 5.6, 7.4, fill, 'transform="rotate(24 18 -2)"')}</g>`;
export const coin = () => svg(100, 100, ell(50, 53, 45, 45, '#D88B12') + ell(50, 49, 45, 45, '#FFC933') + ell(50, 49, 35, 35, '#FFD966', 'stroke="#EBA51E" stroke-width="3"') + paw(50, 46, 1.02, '#D88B12') + line('M22 32 Q30 18 45 15', '#FFF3C4', 6), 'coin');

// ---- the shop ----
const FOOD = {
  apple: () => apple('red'),
  carrot: () => svg(100, 108, path('M46 30 Q26 6 34 2 Q46 4 50 24 Q48 2 58 0 Q66 4 56 26 Q70 8 78 14 Q78 26 58 34 Z', '#5DAA4A') + path('M28 38 Q50 20 74 40 Q78 56 54 102 Q50 108 46 102 Q22 58 28 38 Z', '#F58A33', EDGE) + line('M36 50 h14 M68 58 h-13 M42 72 h11', '#D96A18', 4.5)),
  lolly: () => svg(100, 108, path('M44 76 H56 V102 Q50 108 44 102 Z', '#E8C48E') + path('M24 36 Q24 4 50 4 Q76 4 76 36 V74 Q76 80 70 80 H30 Q24 80 24 74 Z', '#F2604B', EDGE) + path('M24 34 H76 V56 H24 Z', '#FFCB3D') + path('M24 56 H76 V74 Q76 80 70 80 H30 Q24 80 24 74 Z', '#62BD68') + line('M36 20 V64', '#fff', 6, 'opacity=".45"')),
  cake: () => svg(100, 108, path('M12 60 H88 V94 Q88 102 80 102 H20 Q12 102 12 94 Z', '#F8D9A8', EDGE) + path('M12 74 H88 V84 H12 Z', '#F2708C') + path('M8 52 Q8 40 20 40 H80 Q92 40 92 52 V60 Q86 70 80 60 Q74 74 66 60 Q58 70 50 60 Q42 76 34 60 Q26 70 20 60 Q12 68 8 60 Z', '#FF9DB2') + path('M46 16 H54 V40 H46 Z', '#3E9BD6') + line('M46 24 L54 20 M46 34 L54 30', '#fff', 3) + path('M50 -2 Q60 8 50 14 Q40 8 50 -2 Z', '#FFB52E') + ell(26, 48, 3, 3, '#3E9BD6') + ell(72, 49, 3, 3, '#FFCB3D') + ell(62, 46, 2.6, 2.6, '#fff')),
};
const TOYS = {
  ball: () => svg(100, 108, ell(50, 56, 44, 44, '#F2604B') + path('M50 12 Q20 30 24 90 Q36 100 50 100 Q46 54 50 12 Z', '#FFCB3D') + path('M50 12 Q84 26 88 78 Q76 96 50 100 Q66 54 50 12 Z', '#3E9BD6') + ell(51, 15, 8, 5, '#fff') + line('M20 42 Q24 28 34 22', '#fff', 6, 'opacity=".55"')),
  teddy: () => svg(100, 108, ell(28, 22, 13, 13, '#B27B53') + ell(72, 22, 13, 13, '#B27B53') + ell(28, 22, 7, 7, '#F0CFA6') + ell(72, 22, 7, 7, '#F0CFA6') + ell(22, 72, 12, 15, '#B27B53', 'transform="rotate(30 22 72)"') + ell(78, 72, 12, 15, '#B27B53', 'transform="rotate(-30 78 72)"') + ell(50, 78, 28, 26, '#B27B53', EDGE) + ell(50, 82, 16, 15, '#F0CFA6') + ell(30, 98, 13, 9, '#8A5638') + ell(70, 98, 13, 9, '#8A5638') + ell(50, 38, 32, 28, '#B27B53', EDGE) + ell(50, 48, 14, 10, '#F0CFA6') + ell(50, 43, 5, 3.6, INK) + ell(38, 36, 3.6, 4.4, INK) + ell(62, 36, 3.6, 4.4, INK) + path('M50 66 Q34 56 34 66 Q34 76 50 66 Q66 76 66 66 Q66 56 50 66 Z', '#F2604B')),
  drum: () => svg(100, 108, line('M20 6 L44 34 M82 4 L60 32', '#C98F58', 6) + ell(20, 6, 6, 6, '#F8D9A8') + ell(82, 4, 6, 6, '#F8D9A8') + path('M10 42 H90 V86 Q90 102 50 102 Q10 102 10 86 Z', '#3E9BD6', EDGE) + line('M12 48 L28 92 L44 52 L60 94 L74 52 L88 88', '#FFF3DC', 4) + path('M8 78 Q50 96 92 78 V88 Q50 106 8 88 Z', '#F2604B') + ell(50, 42, 42, 14, '#F2604B') + ell(50, 39, 36, 10.5, '#FFF3DC')),
  kite: () => svg(100, 108, line('M50 70 Q60 84 48 92 Q40 100 52 107', '#8A7BB5', 3) + path('M50 2 L88 34 L50 78 L14 34 Z', '#F2604B', 'stroke="#F2604B" stroke-width="5" stroke-linejoin="round"') + path('M50 2 L88 34 H50 Z', '#FFCB3D') + path('M14 34 H50 V78 Z', '#3E9BD6') + line('M50 4 V76 M16 34 H86', '#fff', 2.6, 'opacity=".7"') + path('M50 92 l-11 -6 v11 Z M50 92 l10 -6 v11 Z', '#62BD68')),
};
const GARDEN = {
  flowers: () => svg(100, 108, line('M24 104 Q22 74 26 52 M50 104 V36 M76 104 Q78 78 73 56', '#4E9E52', 6) + path('M24 88 Q8 84 8 70 Q22 70 25 86 Z M50 76 Q66 72 68 58 Q52 58 50 74 Z M76 92 Q90 90 94 78 Q80 76 76 90 Z', '#62BD68') + [[26, 44, '#F2604B'], [50, 24, '#FFCB3D'], [73, 48, '#B58BE0']].map(([x, y, c]) => [0, 60, 120, 180, 240, 300].map((a) => ell(x, y - 11, 7, 10, c, `transform="rotate(${a} ${x} ${y})"`)).join('') + ell(x, y, 7, 7, c === '#FFCB3D' ? '#F58A33' : '#FFE89A')).join('')),
  pinwheel: () => svg(100, 108, line('M50 44 V106', '#C98F58', 7) + `<g class="spin" style="transform-origin:50px 42px">${[['#F2604B', 0], ['#FFCB3D', 90], ['#3E9BD6', 180], ['#62BD68', 270]].map(([c, a]) => `<g transform="rotate(${a} 50 42)">${path('M50 42 L50 4 Q52 1 56 4 L82 24 Q84 28 78 28 Z', c)}${path('M50 42 L50 4 L64 32 Z', 'rgba(43,35,80,.14)')}</g>`).join('')}</g>` + ell(50, 42, 6, 6, '#FFF3DC')),
  tent: () => svg(100, 108, line('M50 16 L42 2 M50 16 L58 2', '#C98F58', 5) + path('M50 10 L94 98 Q94 102 88 102 H12 Q6 102 6 98 Z', '#F58A33', EDGE) + path('M50 10 L62 34 H38 Z M25 62 H75 L84 80 H16 Z', '#FFE3A8') + path('M50 40 Q56 74 70 102 H30 Q44 74 50 40 Z', '#7A3F5C') + path('M50 40 Q50 80 30 102 H24 Q44 78 50 40 Z', '#F2604B')),
  slide: () => svg(100, 108, line('M22 20 V102 M40 20 V102', '#3E9BD6', 6) + line('M22 40 H40 M22 58 H40 M22 76 H40 M22 92 H40', '#2877AE', 5) + path('M36 22 Q52 26 62 58 Q72 88 96 90 V102 Q62 102 50 66 Q44 38 34 36 Z', '#FFCB3D', EDGE) + line('M18 20 Q18 8 31 8 Q44 8 44 20', '#F2604B', 6)),
};
const WEAR = {
  partyhat: () => svg(100, 108, path('M14 92 Q50 106 86 92 L54 10 Q50 4 46 10 Z', '#3E9BD6', EDGE) + path('M23 70 Q50 81 77 70 L70 52 Q50 60 30 52 Z', '#FFCB3D') + path('M37 34 Q50 39 63 34 L58 21 Q50 25 42 21 Z', '#FFCB3D') + ell(50, 9, 11, 11, '#F2604B')),
  crown: () => svg(100, 108, path('M12 88 Q50 102 88 88 L94 36 Q94 28 86 32 L68 52 L54 18 Q50 12 46 18 L32 52 L14 32 Q6 28 6 36 Z', '#FFC933', EDGE) + path('M12 88 Q50 102 88 88 L89.6 75 Q50 89 10.4 75 Z', '#E89E17') + ell(50, 66, 7, 8.4, '#F2604B') + ell(27, 64, 5.4, 6, '#3E9BD6') + ell(73, 64, 5.4, 6, '#62BD68')),
  bow: () => svg(100, 108, path('M50 56 Q8 16 4 52 Q4 92 50 56 Z M50 56 Q92 16 96 52 Q96 92 50 56 Z', '#F2604B', EDGE) + line('M38 50 Q20 36 15 50 M62 50 Q80 36 85 50', '#C9402F', 4.5) + ell(50, 56, 11, 12, '#C9402F')),
  glasses: () => svg(100, 108, path('M4 38 H46 Q48 74 25 74 Q3 74 4 38 Z M54 38 H96 Q97 74 75 74 Q52 74 54 38 Z', '#3A2F63', 'stroke="#F2604B" stroke-width="7" stroke-linejoin="round"') + line('M45 42 Q50 36 55 42', '#F2604B', 7) + line('M15 60 l13 -14 M66 60 l13 -14', '#fff', 5, 'opacity=".55"')),
  scarf: () => svg(100, 108, path('M14 24 Q50 48 86 24 Q96 42 84 50 Q50 70 16 50 Q4 42 14 24 Z', '#3E9BD6', EDGE) + path('M58 50 L80 44 L90 96 Q76 104 64 100 Z', '#3E9BD6', EDGE) + path('M30 40 l12 4 l-2 17 l-13 -5 Z M56 43 l12 -3 l3 15 l-12 4 Z M64 72 l21 -5 l2 11 l-21 5 Z', '#FFCB3D')),
  wellies: () => svg(100, 108, path('M14 16 H42 V76 Q43 98 30 98 H10 Q-1 98 2 84 Q5 76 14 74 Z M62 16 H90 V76 Q91 98 78 98 H58 Q47 98 50 84 Q53 76 62 74 Z', '#FFC933', `${EDGE} transform="translate(5 0)"`) + path('M12 12 H44 Q46 18 44 24 H12 Q10 18 12 12 Z M60 12 H92 Q94 18 92 24 H60 Q58 18 60 12 Z M2 88 Q22 94 42 88 Q40 98 30 98 H10 Q2 98 2 88 Z M50 88 Q70 94 90 88 Q88 98 78 98 H58 Q50 98 50 88 Z', '#E29A10', 'transform="translate(5 0)"')),
};
export const PICTURE = { ...FOOD, ...TOYS, ...GARDEN, ...WEAR };
export const picture = (id) => PICTURE[id]();

// ---- pictures on buttons and signs ----
export const ICON = {
  play: svg(100, 100, path('M34 20 Q34 12 41 16 L82 44 Q88 49 82 55 L41 84 Q34 88 34 80 Z', '#fff', 'stroke="#fff" stroke-width="5" stroke-linejoin="round"')),
  home: svg(100, 100, path('M50 12 Q53 12 55 14 L90 46 Q94 52 87 53 H81 V82 Q81 88 75 88 H25 Q19 88 19 82 V53 H13 Q6 52 10 46 L45 14 Q47 12 50 12 Z', '#fff') + path('M41 88 V66 Q41 57 50 57 Q59 57 59 66 V88 Z', 'var(--face, #3E9BD6)')),
  basket: svg(100, 100, line('M26 46 Q26 12 50 12 Q74 12 74 46', '#fff', 8) + path('M12 42 H88 Q93 42 92 48 L84 82 Q83 88 76 88 H24 Q17 88 16 82 L8 48 Q7 42 12 42 Z', '#fff') + line('M32 54 L35 76 M50 54 V76 M68 54 L65 76', 'var(--face, #F58A33)', 6)),
  back: svg(100, 100, line('M58 22 L30 50 L58 78 M32 50 H78', '#fff', 14)),
  lock: svg(100, 100, line('M32 46 V34 Q32 16 50 16 Q68 16 68 34 V46', 'currentColor', 9) + path('M24 44 H76 Q82 44 82 50 V80 Q82 88 74 88 H26 Q18 88 18 80 V50 Q18 44 24 44 Z', 'currentColor') + ell(50, 63, 7, 7, '#fff') + path('M47 64 H53 V76 H47 Z', '#fff')),
  sound: svg(100, 100, path('M16 38 H32 L52 20 Q58 16 58 24 V76 Q58 84 52 80 L32 62 H16 Q11 62 11 56 V44 Q11 38 16 38 Z', 'currentColor') + line('M70 36 Q80 50 70 64 M82 26 Q98 50 82 74', 'currentColor', 7)),
  hand: svg(100, 120, path('M40 62 V16 Q40 6 49 6 Q58 6 58 16 V46 L74 50 Q88 54 88 68 V84 Q88 112 60 114 Q42 114 34 98 L16 70 Q12 60 20 56 Q28 53 34 62 L40 70 Z', '#FFE0C2', 'stroke="#2B2350" stroke-width="5" stroke-linejoin="round"') + line('M58 48 V62 M68 50 V64 M78 54 V66', '#2B2350', 4)),
  moon: svg(100, 100, path('M62 10 Q28 14 24 50 Q26 86 64 90 Q84 90 92 74 Q62 78 54 52 Q50 26 62 10 Z', '#FFE89A')),
  more: svg(100, 100, line('M42 24 L68 50 L42 76', '#fff', 15)),
  tick: svg(100, 100, line('M22 54 L42 74 L80 30', '#fff', 16)),
};

/** The piggy bank, from the front, with a slot for the coins. */
export const bank = () => svg(200, 176, path('M46 26 Q30 2 50 4 Q70 8 78 26 Z M154 26 Q170 2 150 4 Q130 8 122 26 Z', '#E87E97') + path('M50 148 h26 v20 q0 6 -7 6 h-12 q-7 0 -7 -6 Z M124 148 h26 v20 q0 6 -7 6 h-12 q-7 0 -7 -6 Z', '#D9687F') + ell(100, 92, 84, 72, '#F595A9', EDGE) + path('M70 30 Q100 20 130 30 Q128 38 120 37 Q100 32 80 37 Q72 38 70 30 Z', '#8E3A54') + ell(70, 80, 7, 9, INK) + ell(130, 80, 7, 9, INK) + ell(68, 77, 2.6, 3, '#fff') + ell(128, 77, 2.6, 3, '#fff') + ell(100, 104, 26, 18, '#E87E97') + ell(91, 104, 4.4, 6.4, '#A8435F') + ell(109, 104, 4.4, 6.4, '#A8435F') + ell(48, 104, 11, 7, '#F0607F', 'opacity=".5"') + ell(152, 104, 11, 7, '#F0607F', 'opacity=".5"') + line('M88 130 q12 9 24 0', INK, 4.5), 'bank');
export const basket = () => svg(200, 110, path('M10 18 H190 Q198 18 196 27 L180 94 Q177 106 164 106 H36 Q23 106 20 94 L4 27 Q2 18 10 18 Z', '#D9A05B', EDGE) + line('M34 34 L42 90 M62 34 L66 92 M90 34 V94 M118 34 V94 M140 34 L136 92 M168 34 L160 90', '#B97E3C', 6) + line('M16 50 H184 M22 74 H178', '#C98F4A', 5) + path('M2 12 Q2 4 12 4 H188 Q198 4 198 12 V20 Q198 28 188 28 H12 Q2 28 2 20 Z', '#E8B876', EDGE), 'basket');
export const splash = (colour = '#8A5A3C') => svg(100, 100, path('M48 17 Q60 11 66 22 Q71 32 81 30 Q94 31 91 43 Q86 53 90 61 Q94 74 81 77 Q70 77 66 85 Q59 96 48 88 Q40 81 30 84 Q16 86 15 73 Q17 62 11 55 Q4 43 15 36 Q26 33 28 25 Q33 12 48 17 Z', colour) + ell(85, 13, 6, 5, colour) + ell(8, 21, 5, 5.5, colour) + ell(94, 92, 4.5, 4, colour) + ell(12, 95, 4, 4, colour) + path('M33 35 Q42 27 52 31 Q44 35 33 35 Z', '#fff', 'opacity=".16"'));
export const heart = (colour = '#F2604B') => svg(100, 100, path('M50 90 Q8 62 8 34 Q10 10 32 12 Q46 14 50 30 Q54 14 68 12 Q90 10 92 34 Q92 62 50 90 Z', colour, EDGE) + line('M22 36 Q22 26 32 24', '#fff', 6, 'opacity=".6"'));
export const soap = () => svg(120, 100, path('M10 46 Q10 30 26 30 H94 Q110 30 110 46 V74 Q110 90 94 90 H26 Q10 90 10 74 Z', '#F48FB0', EDGE) + [[26, 52, 7], [52, 70, 9], [80, 50, 8], [94, 74, 6], [66, 44, 5], [34, 76, 5]].map(([x, y, r]) => ell(x, y, r, r * 0.9, '#D96A90')).join('') + ell(30, 22, 14, 14, '#DFF5FF', 'opacity=".9"') + ell(52, 16, 18, 18, '#EDFAFF', 'opacity=".95"') + ell(78, 24, 13, 13, '#DFF5FF', 'opacity=".9"') + line('M44 12 q4 -7 11 -6', '#fff', 4));
