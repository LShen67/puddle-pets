// Puddle Pets: the places. Soft hills, one in front of the other, each with light on its edge. What matters stands in front of them.
// The pictures are 1600 wide and 900 high and always fill the screen; on a phone only the middle 400 or so are seen.

import { ball, blend, haze, lit, mix, pole, sheen, slab, tintOf } from './light.js';
import { ell, path, line, svg } from './props.js';

const SHADE = 'rgba(43,35,80,.13)';
const EDGE = '';
/** A hill, a street or a beach from this edge down to the bottom: light along the edge, deeper below. */
const sheet = (edge, colour, deep = 0.34) => path(`${edge} V900 H0 Z`, slab(mix(colour, '#FFFFFF', 0.04), deep)) + line(edge, mix(colour, '#FFFDE8', 0.5), 7, 'opacity=".55"');
const tree = (x, y, s, a = '#5FAE4E', b = '#3F8B42') => `<g transform="translate(${x} ${y}) scale(${s})">${ell(6, 2, 34, 7, haze('treefoot', '#1E3A1E', 0.35))}${path('M-10 2 Q-5 -20 -7 -64 H8 Q6 -20 12 2 Z', '#9A6A42')}${path('M-46 -80 Q-58 -112 -28 -122 Q-16 -150 14 -138 Q46 -138 46 -106 Q62 -82 38 -66 Q12 -50 -16 -58 Q-40 -58 -46 -80 Z', a)}${[[-22, -92, 26, 22], [20, -98, 27, 24], [-2, -120, 25, 20]].map(([p, q, w, h]) => ell(p, q, w, h, a)).join('')}${line('M-28 -76 q10 9 22 3 M10 -76 q12 8 24 -2', b, 4, 'opacity=".4"')}</g>`;
const fir = (x, y, s, a = '#3F8F57') => `<g transform="translate(${x} ${y}) scale(${s})">${ell(2, 0, 34, 6, haze('treefoot', '#1E3A1E', 0.35))}${path('M-7 2 V-20 H7 V2 Z', '#9A6A42')}${['M0 -74 Q30 -36 56 -14 Q28 -4 0 -6 Q-28 -4 -56 -14 Q-30 -36 0 -74 Z', 'M0 -116 Q24 -78 46 -56 Q24 -46 0 -48 Q-24 -46 -46 -56 Q-24 -78 0 -116 Z', 'M0 -152 Q18 -118 34 -98 Q18 -90 0 -91 Q-18 -90 -34 -98 Q-18 -118 0 -152 Z'].map((d) => path(d, a)).join('')}</g>`;
const tuft = (x, y, s = 1, c = '#4E9E43') => `<g transform="translate(${x} ${y}) scale(${s})">${line('M0 0 Q-2 -16 -12 -24 M2 0 Q2 -20 2 -30 M4 0 Q7 -15 17 -22', c, 6)}</g>`;
const daisy = (x, y, s = 1, c = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})">${line('M0 2 Q-2 -12 0 -22', '#3F8F43', 3.6)}${path('M0 -4 q9 -8 14 -4 q-4 9 -14 7 Z', '#62BD58')}${[0, 60, 120, 180, 240, 300].map((a) => ell(0, -31.5, 4.8, 7.4, c, `transform="rotate(${a} 0 -24)"`)).join('')}${ell(0, -24, 5, 5, '#FFC933')}</g>`;
const FLUFF = [[-66, 2, 38, 27], [72, 6, 36, 25], [-26, -20, 40, 34], [26, -18, 44, 36], [0, 8, 70, 24]];
const cloud = (x, y, s, cls = '') => `<g class="cloud ${cls}"><g transform="translate(${x} ${y}) scale(${s})">${FLUFF.map(([a, b, w, h]) => ell(a, b, w, h, blend('cloud', [[0, '#FFFFFF'], [0.55, '#FFFFFF'], [1, '#CFE4F4']], 'cx=".42" cy=".25" r=".85"') || '#FFFFFF')).join('')}</g></g>`;
const sun = (x, y, r) => `${ell(x, y, r * 3.4, r * 3.4, haze('sunglow', '#FFF2B0', 0.75))}<g class="sun" style="transform-origin:${x}px ${y}px">${Array.from({ length: 12 }, (_, i) => path(`M${x - r * 0.17} ${y - r * 1.2} Q${x} ${y - r * 1.34} ${x + r * 0.17} ${y - r * 1.2} L${x + r * 0.03} ${y - r * (i % 2 ? 1.5 : 1.68)} Q${x} ${y - r * 1.76} ${x - r * 0.03} ${y - r * (i % 2 ? 1.5 : 1.68)} Z`, '#FFC83A', `class="flat" transform="rotate(${i * 30} ${x} ${y})" stroke="#FFC83A" stroke-width="7" stroke-linejoin="round"`)).join('')}</g>${ell(x, y, r, r, blend('sun', [[0, '#FFF6C8'], [0.5, '#FFD957'], [1, '#FBB02A']], 'cx=".4" cy=".35" r=".75"') || '#FFD966')}`;
const place = (inside, where = 'xMidYMid') => `<svg class="place" viewBox="0 0 1600 900" preserveAspectRatio="${where} slice" aria-hidden="true">${lit(inside)}</svg>`;
const stars = (n, h) => { let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return Array.from({ length: n }, () => ell((r() * 1600).toFixed(0), (r() * h).toFixed(0), (1.6 + r() * 2.6).toFixed(1), (1.6 + r() * 2.6).toFixed(1), '#FFF3C4', `class="flat twinkle" style="animation-delay:-${(r() * 4).toFixed(1)}s"`)).join(''); };

// ---- at home: the pet's own little house. name: what the sign says ----
export function home(night = false, name = '', house0 = true) {
  const g = night ? ['#4C5E93', '#40578A', '#374F7E', '#2F4672'] : ['#B9DF93', '#97CF74', '#7CC15C', '#68B24B'];
  const t = night ? ['#35527C', '#2B4569'] : ['#5FAE4E', '#4A963F'];
  const house = night ? ['#8E86B8', '#5A4E90', '#4A3F7C', '#FFD966'] : ['#FFE7C2', '#3E9BD6', '#2F83BA', '#7A4A3A'];
  return place(
    (night ? stars(70, 420) + `<g transform="translate(1010 40)">${path('M62 10 Q28 14 24 50 Q26 86 64 90 Q84 90 92 74 Q62 78 54 52 Q50 26 62 10 Z', '#FFE89A', 'transform="scale(1.5) rotate(-8)"')}</g>` : sun(640, 150, 46) + cloud(930, 130, 0.72, 'slow') + cloud(300, 190, 1.1) + cloud(1370, 150, 1.2, 'slow'))
    + sheet('M0 470 Q190 380 430 440 Q640 360 840 430 Q1040 380 1230 440 Q1420 390 1600 450', g[0])
    + tree(628, 458, 0.62, ...t) + tree(975, 452, 0.56, ...t) + fir(230, 470, 0.8, t[1]) + fir(300, 476, 0.62, t[1]) + fir(1330, 470, 0.8, t[1]) + fir(1410, 480, 0.66, t[1])
    + sheet('M0 540 Q300 470 620 512 Q900 480 1180 520 Q1400 480 1600 530', g[1])
    + tree(120, 620, 1.5, ...t) + tree(1480, 620, 1.55, ...t)
    + [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [200 + i * 46, 1060 + i * 46]).map((x) => path(`M${x} 640 V560 L${x + 13} 546 L${x + 26} 560 V640 Z`, night ? '#9C96C4' : '#FFF6E3', EDGE)).join('') + path('M190 578 H560 V592 H190 Z M1050 578 H1420 V592 H1050 Z M190 612 H560 V626 H190 Z M1050 612 H1420 V626 H1050 Z', night ? '#8E86B8' : '#F1E3C6')
    // the house: round walls, a roof of tiles, a round door, and warm windows at night
    + (house0 ? '' : '<g display="none">') + ell(806, 642, 200, 20, haze('housefoot', '#1E3A1E', 0.5))
    + path('M880 300 H920 V380 H880 Z', slab(night ? '#6E62A0' : '#E8745A')) + path('M872 288 Q900 280 928 288 V304 H872 Z', night ? '#5A4E90' : '#C9402F')
    + path('M652 404 H948 V632 Q948 642 938 642 H662 Q652 642 652 632 Z', slab(house[0], 0.24)) + path('M652 404 H948 V446 Q800 462 652 446 Z', '#3A1E4A', 'opacity=".16"')
    + path('M800 250 Q806 250 812 255 L982 402 Q990 422 968 422 H632 Q610 422 618 402 L788 255 Q794 250 800 250 Z', slab(house[1], 0.4))
    + [[330, 7], [366, 9], [402, 11]].map(([y, n], r) => { const w = (y - 250) * 1.16; return line(Array.from({ length: n }, (_, i) => `M${(800 - w + (i * 2 * w) / n).toFixed(0)} ${y} q${(w / n).toFixed(1)} 15 ${((2 * w) / n).toFixed(1)} 0`).join(' '), mix(house[1], tintOf(house[1]), 0.5), 3.5, `opacity="${0.35 + r * 0.05}"`); }).join('') + line('M790 262 L640 394', mix(house[1], '#FFFFFF', 0.6), 5, 'opacity=".5"')
    + Array.from({ length: 7 }, (_, i) => ell(646 + i * 51, 418, 27, 16, i % 2 ? house[2] : house[1])).join('')
    + path('M720 642 V528 Q720 450 800 450 Q880 450 880 528 V642 Z', night ? '#FFE08A' : '#FFD28E') + path('M734 642 V530 Q734 464 800 464 Q866 464 866 530 V642 Z', slab(night ? '#FFC65C' : house[3], 0.45)) + (night ? ell(800, 560, 90, 110, haze('doorlight', '#FFE9A0', 0.6)) : line('M778 468 V640 M822 468 V640', '#4A2418', 3, 'opacity=".35"') + ell(848, 560, 5, 5, '#FFC933'))
    + [676, 924].map((x) => ell(x, 522, 27, 27, '#C98A5A', 'opacity=".35"') + ell(x, 520, 26, 26, '#FFFDF6') + ell(x, 520, 19.5, 19.5, blend(night ? 'lamp' : 'pane', night ? [[0, '#FFF6C8'], [1, '#FFC23A']] : [[0, '#DDF4FD'], [1, '#7DBFE0']], 'cx=".35" cy=".3" r=".9"') || '#9CCFE6') + line(`M${x - 19} 520 h38 M${x} 501 v38`, '#FFFDF6', 4)).join('')
    + (name ? path('M708 332 H892 Q904 332 904 344 V376 Q904 388 892 388 H708 Q696 388 696 376 V344 Q696 332 708 332 Z', '#3A1E4A', 'opacity=".28" transform="translate(0 6)"') + path('M708 330 H892 Q904 330 904 342 V374 Q904 386 892 386 H708 Q696 386 696 374 V342 Q696 330 708 330 Z', slab(night ? '#8A6F9A' : '#FFF6E3', 0.16)) + [708, 892].map((x) => ell(x, 358, 3.6, 3.6, night ? '#5A4A6A' : '#D9A867')).join('') + `<text x="800" y="371" text-anchor="middle" font-family="Playpen, sans-serif" font-weight="800" font-size="36" ${name.length > 8 ? 'textLength="170" lengthAdjust="spacingAndGlyphs"' : ''} fill="#2B2350">${name.replace(/[<>&"]/g, '')}</text>` : '') + (house0 ? '' : '</g>')
    + sheet('M0 650 Q400 610 800 632 Q1200 610 1600 650', g[2])
    + sheet('M0 800 Q300 742 700 786 Q1100 752 1600 810', g[3])
    + (night ? '' : daisy(630, 742, 1.1) + daisy(985, 726, 0.9, '#FFD3DF') + daisy(450, 760, 1.2, '#FFD3DF') + daisy(1180, 754, 1.2) + daisy(240, 742, 1) + daisy(1420, 752, 1.1, '#FFD3DF') + tuft(700, 800, 1) + tuft(910, 786, 0.9) + tuft(330, 800, 1.2) + tuft(1300, 800, 1.2)), 'xMidYMax');
}

// ---- where the sums happen ----
const meadow = () => place(
  cloud(700, 86, 0.6) + cloud(930, 60, 0.5, 'slow') + cloud(260, 90, 0.9, 'slow') + cloud(1390, 84, 0.95)
  + ['#F2604B', '#F9A33F', '#FFD84F', '#7CC95D', '#4BA7DE', '#8A78C9'].map((c, i) => `<circle cx="800" cy="330" r="${250 - i * 17}" fill="none" stroke="${c}" stroke-width="18" opacity=".6"/>`).join('') + `<circle cx="800" cy="330" r="246" fill="none" stroke="#fff" stroke-width="5" opacity=".4"/>`
  + sheet('M0 250 Q260 160 520 214 Q760 160 980 210 Q1260 150 1600 236', '#B9DF93') + tree(610, 226, 0.42) + tree(654, 232, 0.34) + tree(972, 222, 0.42) + fir(240, 226, 0.5) + fir(300, 230, 0.4) + fir(1330, 218, 0.5)
  + sheet('M0 300 Q330 236 700 272 Q1100 232 1600 290', '#93CD70')
  + sheet('M0 560 Q420 500 800 528 Q1200 500 1600 556', '#7CC15C')
  + daisy(612, 612, 1) + daisy(990, 590, 1, '#FFD3DF') + daisy(430, 640, 1.2) + daisy(1210, 640, 1.2, '#FFD3DF') + tuft(660, 870, 1.2) + tuft(950, 880, 1.2) + tuft(260, 760, 1.3) + tuft(1400, 740, 1.3), 'xMidYMin');
const orchard = () => place(
  sun(980, 110, 40) + cloud(640, 110, 0.6, 'slow') + cloud(1340, 130, 1) + cloud(230, 120, 1, 'slow')
  + sheet('M0 430 Q300 350 640 400 Q960 340 1260 400 Q1440 370 1600 410', '#C5E39A') + [240, 330, 420, 600, 1000, 1090, 1180, 1290].map((x, i) => tree(x, 430 + (i % 2) * 10, 0.5 + (i % 3) * 0.06) ).join('')
  + sheet('M0 490 Q420 430 800 470 Q1180 430 1600 480', '#9AD078') + sheet('M0 700 Q420 650 800 672 Q1200 650 1600 700', '#7CC15C')
  + tuft(640, 740, 1.1) + tuft(960, 760, 1.1) + daisy(600, 860, 1.1) + daisy(1000, 850, 1.1, '#FFD3DF') + daisy(300, 790, 1.3) + daisy(1310, 800, 1.3), 'xMidYMid');
function street() {
  const look = [['#F7B7A3', '#C9604A', '#3E9BD6'], ['#FFE3A8', '#B5793E', '#F2604B'], ['#B9DDE8', '#5A7FA6', '#FFC933'], ['#F6C9D6', '#A8607C', '#62BD68'], ['#D6E8B8', '#6E8F58', '#F2604B'], ['#FFD9B8', '#B8663F', '#8A78C9'], ['#CFC9EA', '#6A5E9A', '#F58A33'], ['#FBE9CB', '#9A6A42', '#3E9BD6']];
  const house = (i) => { const x = i * 200, [w, r, d] = look[i % look.length], top = 96 + (i % 3) * 18; return path(`M${x} 290 V${top} L${x + 100} ${top - 62} L${x + 200} ${top} V290 Z`, w, EDGE) + path(`M${x - 6} ${top + 6} L${x + 100} ${top - 70} L${x + 206} ${top + 6} L${x + 200} ${top + 14} L${x + 100} ${top - 50} L${x} ${top + 14} Z`, r) + [[30, 24], [126, 24]].map(([a, b]) => path(`M${x + a} ${top + b} h44 v46 h-44 Z`, '#FFFDF6') + path(`M${x + a + 5} ${top + b + 5} h34 v36 h-34 Z`, '#9CCFE6') + line(`M${x + a + 22} ${top + b + 5} v36`, '#FFFDF6', 4)).join('') + path(`M${x + 34} 290 v-62 q0 -16 20 -16 q20 0 20 16 v62 Z`, d) + ell(x + 66, 256, 3, 3, '#FFF3C4') + path(`M${x + 112} 216 h60 v46 h-60 Z`, '#FFFDF6') + path(`M${x + 117} 221 h50 v36 h-50 Z`, '#9CCFE6') + path(`M${x + 108} 262 h68 v10 h-68 Z`, r); };
  return place(cloud(660, 46, 0.5) + cloud(960, 36, 0.5, 'slow') + cloud(300, 40, 0.7) + cloud(1300, 44, 0.7, 'slow') + `<g transform="scale(.78)">${Array.from({ length: 11 }, (_, i) => house(i)).join('')}</g>`
    + sheet('M0 224 H1600', '#F0E2C8', 0.16) + line('M0 290 H1600 M0 360 H1600', '#DCCBAB', 4) + [90, 270, 450, 630, 810, 990, 1170, 1350, 1530].map((x) => line(`M${x} 228 L${x - 44} 424`, '#DCCBAB', 4)).join('')
    + sheet('M0 432 H1600', '#CBB894') + sheet('M0 450 H1600', '#747A9C', 0.5) + Array.from({ length: 12 }, (_, i) => path(`M${i * 150 + 10} 800 h84 l-8 16 h-84 Z`, '#FFF3DC')).join(''), 'xMidYMin');
}
const space = () => place(stars(110, 900)
  + `<g transform="translate(985 150)">${ell(0, 0, 44, 44, '#F2A25C', EDGE)}${path('M-42 -8 Q0 8 42 -12 L43 4 Q0 22 -43 8 Z', '#D97F3A')}${line('M-74 18 Q0 50 76 -22', '#FFE3A8', 9)}</g>`
  + `<g transform="translate(618 110)">${ell(0, 0, 30, 30, '#7FC8E0', EDGE)}${ell(-8, -6, 8, 6, '#5FAFCB')}${ell(9, 9, 6, 5, '#5FAFCB')}</g>`
  + `<g transform="translate(260 240)">${ell(0, 0, 80, 80, '#8A78C9', EDGE)}${ell(-24, -20, 17, 14, '#7464B4')}${ell(26, 20, 22, 18, '#7464B4')}</g>` + `<g transform="translate(1370 330)">${ell(0, 0, 62, 62, '#F2708C', EDGE)}${ell(18, -16, 13, 11, '#D95676')}${ell(-18, 16, 16, 13, '#D95676')}</g>`
  + sheet('M0 760 Q380 690 800 722 Q1220 690 1600 752', '#B8B2DA') + [[640, 800, 40], [930, 786, 30], [800, 856, 50], [330, 810, 60], [1250, 820, 64]].map(([x, y, r]) => ell(x, y, r, r * 0.4, '#9C95C6') + ell(x, y + 3, r * 0.82, r * 0.3, '#8A82B8')).join(''), 'xMidYMax');
export const PLACE = { puddle: meadow, apples: orchard, bus: street, rocket: space };

/** The cover: the meadow, without anything to count. */
export const cover = meadow;

// ---- where the counted things go: always ten places, five and five ----
// slots: the middle of each place, as a part of the width and the height; upright: the height on a phone, for a width of 1
const RIM = 'M28 250 Q2 104 146 72 Q330 14 520 42 Q742 4 884 68 Q1014 116 978 268 Q1000 414 836 432 Q640 474 470 448 Q250 476 124 426 Q8 388 28 250 Z';
const MUD = 'M60 250 Q38 128 166 100 Q340 46 520 70 Q730 36 862 94 Q976 138 944 264 Q964 390 822 404 Q632 442 470 416 Q262 442 142 396 Q42 364 60 250 Z';
const five = (from, step) => [0, 1, 2, 3, 4].map((i) => from + i * step);
export const GOAL = {
  puddle: {
    w: 1000, h: 470, upright: 0.64, slots: [...five(0.155, 0.1725).map((x) => [x, 0.36]), ...five(0.155, 0.1725).map((x) => [x, 0.78])],
    draw: () => svg(1000, 470, ell(500, 262, 512, 226, haze('puddlefoot', '#16351A', 0.5)) + path(RIM, slab('#7A4D30', 0.4)) + line('M40 200 Q60 108 170 82 Q330 30 520 54 Q740 18 870 78', '#C08A5E', 7, 'opacity=".6"') + path(MUD, blend('pool', [[0, '#BE8A60'], [0.5, '#96653F'], [1, '#75492A']], 'cx=".4" cy=".22" r=".95"') || '#96653F')
      + path('M190 166 Q300 104 440 124 Q368 170 190 166 Z M590 354 Q746 386 866 314 Q790 300 590 354 Z', '#D9A77C', 'opacity=".55"') + sheen(300, 140, 120, 18, -6, 0.6) + sheen(742, 342, 110, 15, -6, 0.5) + line('M240 148 q66 -26 130 -18 M700 354 q56 0 98 -20', '#FFF0DC', 8, 'opacity=".75"')
      + [[330, 250], [640, 210], [520, 350]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="34" ry="11" fill="none" stroke="#C4946A" stroke-width="5" opacity=".5"/>`).join('')
      + [[96, 120, 15], [880, 412, 18], [922, 380, 11], [60, 350, 13], [470, 458, 12]].map(([x, y, r]) => ell(x, y + r * 0.5, r * 1.5, r * 0.9, '#2B1A10', 'opacity=".25"') + ell(x, y, r * 1.35, r, '#9A9DB4')).join('') + tuft(40, 210, 1.5) + tuft(960, 200, 1.5) + tuft(300, 462, 1.3)),
  },
  apples: {
    w: 1000, h: 470, upright: 0.56, slots: [...five(0.16, 0.17).map((x) => [x, 0.33]), ...five(0.16, 0.17).map((x) => [x, 0.67])],
    draw: () => svg(1000, 470, ell(500, 446, 500, 34, haze('cratefoot', '#16351A', 0.6)) + path('M32 20 H968 Q990 20 988 42 L972 424 Q970 448 946 448 H54 Q30 448 28 424 L12 42 Q10 20 32 20 Z', slab('#DDA45E', 0.36)) + line('M36 27 H964', '#FFE9C2', 6, 'opacity=".8"')
      + path('M62 56 H938 L926 412 H74 Z', slab('#A96D30', 0.3)) + path('M62 56 H938 L937 84 Q500 110 63 84 Z', '#3A1E0A', 'opacity=".3"') + line('M80 146 q200 14 420 0 t420 4 M84 318 q220 -14 420 2 t412 -4', '#7B4D20', 4, 'opacity=".35"')
      + [0.33, 0.67].map((y) => five(0.16, 0.17).map((x) => ell(x * 1000, y * 470 + 10, 75, 68, '#D9A05B', 'opacity=".55"') + ell(x * 1000, y * 470 + 7, 73, 66, blend('hole', [[0, '#8A5A28'], [0.6, '#6B421A'], [1, '#45280C']], 'cx=".5" cy=".85" r=".95"') || '#7B4D20')).join('')).join('') + path('M26 226 H974 L973 250 H27 Z', slab('#DDA45E', 0.4)) + line('M30 229 H970', '#FFE9C2', 3, 'opacity=".7"')
      + line('M120 34 q90 10 190 0 M560 36 q120 -8 240 2 M90 432 q160 -8 300 0 M600 430 q130 8 260 0', '#A8703C', 3, 'opacity=".5"') + [[52, 40], [948, 40], [66, 428], [934, 428]].map(([x, y]) => ell(x, y, 8, 8, '#B9BCCB')).join('')),
  },
  bus: {
    w: 1000, h: 640, slots: [...five(0.142, 0.172).map((x) => [x, 0.245]), ...five(0.142, 0.172).map((x) => [x, 0.625])], sign: [0.5, 0.028],
    draw: () => svg(1000, 640, ell(500, 630, 520, 26, haze('busfoot', '#151233', 0.75)) + path('M396 -44 H604 Q616 -44 616 -32 V40 H384 V-32 Q384 -44 396 -44 Z', slab('#3A2F63', 0.5)) + line('M398 -38 H602', '#8A7FC0', 4, 'opacity=".7"')
      + path('M70 14 H900 Q966 14 972 84 L986 520 Q988 572 940 572 H62 Q20 572 20 530 V64 Q20 14 70 14 Z', slab('#EC4438', 0.44)) + path('M70 14 H900 Q966 14 972 84 L973 104 Q950 44 894 42 H78 Q36 42 20 88 V64 Q20 14 70 14 Z', '#FF9A8A', 'opacity=".55"') + line('M84 24 H884', '#FFE0DA', 6, 'opacity=".8"')
      + path('M20 282 H979 L980 318 H20 Z', slab('#FFF3DC', 0.25)) + path('M20 520 H986 Q988 572 940 572 H62 Q20 572 20 530 Z', slab('#B92A30', 0.4))
      + [72, 322].map((y) => five(0.142, 0.172).map((x) => path(`M${x * 1000 - 72} ${y + 18} q0 -20 20 -20 h104 q20 0 20 20 v144 q0 20 -20 20 h-104 q-20 0 -20 -20 Z`, '#8E1F24', 'opacity=".35"') + path(`M${x * 1000 - 70} ${y + 18} q0 -18 18 -18 h104 q18 0 18 18 v140 q0 18 -18 18 h-104 q-18 0 -18 -18 Z`, slab('#FFF8EA', 0.14)) + path(`M${x * 1000 - 61} ${y + 22} q0 -13 13 -13 h96 q13 0 13 13 v132 q0 13 -13 13 h-96 q-13 0 -13 -13 Z`, blend('glass', [[0, '#DDF4FD'], [0.5, '#9AD3EC'], [1, '#5FA9CF']], 'cx=".3" cy=".15" r="1.1"') || '#8FCDE6') + path(`M${x * 1000 - 46} ${y + 9} h34 l-40 92 v-70 q0 -22 6 -22 Z M${x * 1000 + 6} ${y + 9} h12 l-60 142 v-26 Z`, '#fff', 'opacity=".3"')).join('')).join('')
      + ell(962, 470, 44, 44, haze('lamplight', '#FFF0A0', 0.7)) + ell(964, 470, 14, 22, '#FFE89A') + ell(28, 470, 9, 20, '#8E1F1A') + line('M60 498 H200 M340 498 H640', '#FFB9AE', 4, 'opacity=".5"')
      + [230, 770].map((x) => path(`M${x - 96} 572 Q${x - 92} 474 ${x} 474 Q${x + 92} 474 ${x + 96} 572 Z`, '#6E1620') + `<g class="wheel" style="transform-origin:${x}px 566px">${ell(x, 566, 70, 70, '#3A3358')}${ell(x, 566, 57, 57, '#1E1838')}${ell(x, 566, 40, 40, '#D9DCEA')}${ell(x, 566, 29, 29, '#AEB2C8')}${ell(x, 566, 13, 13, '#6C7190')}${[0, 72, 144, 216, 288].map((a) => ell(x, 542, 4.6, 4.6, '#6C7190', `transform="rotate(${a} ${x} 566)"`)).join('')}</g>`).join('')),
  },
  rocket: {
    w: 430, h: 1000, slots: [0, 1, 2, 3, 4].flatMap((i) => [[0.345, 0.3 + i * 0.113], [0.655, 0.3 + i * 0.113]]), window: [0.5, 0.168, 0.25],
    draw: () => svg(430, 1000, path('M96 610 Q16 690 14 850 Q60 800 116 800 Z', slab('#E8503E', 0.5)) + path('M334 610 Q414 690 416 850 Q370 800 314 800 Z', slab('#C9402F', 0.5)) + line('M88 640 Q32 720 24 820', '#FFC0B4', 6, 'opacity=".6"') + path('M146 838 H284 L304 888 H126 Z', pole('#6A7096'))
      + path('M215 8 Q368 170 356 480 Q352 690 312 842 H118 Q78 690 74 480 Q62 170 215 8 Z', pole('#FBF0E0', '#7A6AA8')) + path('M215 8 Q278 74 314 168 Q215 126 116 168 Q152 74 215 8 Z', pole('#F2604B')) + path('M116 168 Q215 126 314 168 L317 178 Q215 138 113 178 Z', '#FFC933') + path('M118 842 Q104 788 94 736 Q215 764 336 736 Q326 788 312 842 Z', pole('#3E9BD6')) + line('M95 740 Q215 768 335 740', '#BFE3F7', 5, 'opacity=".8"') + path('M198 742 H232 V882 Q215 904 198 882 Z', pole('#E8503E'))
      + path('M128 240 Q104 480 132 720 Q116 480 142 236 Z', '#fff', 'opacity=".8"')
      + [0, 1, 2, 3, 4].map((i) => [148.4, 281.6].map((x) => ell(x, 302 + i * 113, 57, 54, '#8A82A8', 'opacity=".5"') + ell(x, 300 + i * 113, 55, 52, '#DDE0EE') + ell(x, 300 + i * 113, 46, 43, blend('port', [[0, '#6A5CA8'], [0.6, '#433774'], [1, '#2A2150']], 'cx=".5" cy=".85" r=".95"') || '#4A3F7C')).join('')).join('') + ell(215, 170, 64, 62, '#7A2A3A', 'opacity=".35"') + ell(215, 168, 62, 60, '#DDE0EE') + ell(215, 168, 53, 51, blend('glass', [[0, '#DDF4FD'], [0.5, '#9AD3EC'], [1, '#5FA9CF']], 'cx=".3" cy=".15" r="1.1"') || '#8FCDE6')),
  },
};
/** The tree the apples grow on. It fills whatever room there is. */
const LEAVES = [[190, 190, 180, 150], [400, 130, 190, 140], [640, 120, 190, 140], [830, 200, 170, 150], [150, 370, 150, 130], [860, 370, 150, 140], [330, 450, 180, 140], [560, 480, 200, 130], [740, 440, 180, 140], [500, 300, 330, 220]];
export const canopy = () => `<svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">${path('M70 330 Q-20 210 110 150 Q130 20 300 52 Q420 -30 540 42 Q720 -20 790 84 Q960 90 940 240 Q1030 380 890 440 Q860 570 690 530 Q560 620 430 540 Q280 600 200 500 Q40 500 70 330 Z', '#4E9E47')}${LEAVES.map(([x, y, w, h], i) => ell(x, y, w, h, i === 9 ? haze('leafheart', '#5FB054', 1) : ball('#5FB054', '#1F6A4A'))).join('')}${[[200, 120], [450, 70], [700, 80], [860, 180], [130, 330], [350, 400], [620, 440], [500, 210]].map(([x, y]) => line(`M${x} ${y} q34 -26 68 -4 M${x + 40} ${y + 34} q30 -22 58 -2`, '#BFE8A0', 7, 'opacity=".4"')).join('')}</svg>`;
export const trunk = () => svg(200, 400, path('M70 0 H130 L140 300 Q150 372 196 396 H4 Q50 372 60 300 Z', pole('#A87248')) + line('M88 60 Q84 130 90 200 M112 130 Q118 210 110 280 M78 300 Q70 350 46 380', '#6B4124', 6, 'opacity=".5"') + ell(104, 96, 11, 15, '#6B4124', 'opacity=".6"'), 'trunk');
export const flame = () => svg(200, 300, ell(100, 110, 130, 150, haze('fireglow', '#FFB23A', 0.6)) + path('M100 296 Q20 190 34 60 Q40 6 100 4 Q160 6 166 60 Q180 190 100 296 Z', blend('fire', [[0, '#FFD84A'], [0.5, '#FF9A2E'], [1, '#EE4A26']], 'cx=".5" cy=".15" r=".95"') || '#F58A33') + path('M100 226 Q52 150 62 60 Q70 22 100 22 Q130 22 138 60 Q148 150 100 226 Z', '#FFF0A8'), 'flame');
