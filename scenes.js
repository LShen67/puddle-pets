// Puddle Pets: the places. Layers of paper, one in front of the other, each throwing a little shadow on the one behind.
// The pictures are 1600 wide and 900 high and always fill the screen; on a phone only the middle 400 or so are seen.

import { ell, path, line, svg } from './props.js';

const SHADE = 'rgba(43,35,80,.13)';
const EDGE = 'stroke="#fff" stroke-opacity=".3" stroke-width="3"';
/** A sheet of paper from this edge down to the bottom, with its shadow above. */
const sheet = (edge, colour) => path(`${edge} V900 H0 Z`, SHADE, 'transform="translate(0 -9)"') + path(`${edge} V900 H0 Z`, colour, EDGE);
const tree = (x, y, s, a = '#5FAE4E', b = '#4A963F') => `<g transform="translate(${x} ${y}) scale(${s})">${path('M-9 0 L-6 -60 H6 L9 0 Z', '#9A6A42')}${ell(4, -88, 50, 46, SHADE)}${path('M-46 -80 Q-58 -112 -28 -122 Q-16 -150 14 -138 Q46 -138 46 -106 Q62 -82 38 -66 Q12 -50 -16 -58 Q-40 -58 -46 -80 Z', a, EDGE)}${path('M-20 -100 q8 -10 18 -4 M8 -116 q9 -8 17 -1 M4 -82 q9 -8 18 -2', 'none', `stroke="${b}" stroke-width="5" stroke-linecap="round"`)}</g>`;
const fir = (x, y, s, a = '#3F8F57') => `<g transform="translate(${x} ${y}) scale(${s})">${path('M-7 0 V-20 H7 V0 Z', '#9A6A42')}${path('M0 -150 L34 -96 H18 L46 -54 H24 L54 -14 H-54 L-24 -54 H-46 L-18 -96 H-34 Z', a, `${EDGE} stroke-linejoin="round"`)}</g>`;
const tuft = (x, y, s = 1, c = '#4E9E43') => `<g transform="translate(${x} ${y}) scale(${s})">${line('M0 0 Q-2 -16 -12 -24 M2 0 Q2 -20 2 -30 M4 0 Q7 -15 17 -22', c, 6)}</g>`;
const daisy = (x, y, s = 1, c = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})">${line('M0 0 V-22', '#4E9E43', 4)}${[0, 72, 144, 216, 288].map((a) => ell(0, -31, 5, 7, c, `transform="rotate(${a} 0 -24)"`)).join('')}${ell(0, -24, 5, 5, '#FFC933')}</g>`;
const cloud = (x, y, s, cls = '') => `<g class="cloud ${cls}"><g transform="translate(${x} ${y}) scale(${s})">${path('M-84 28 Q-112 24 -104 -2 Q-98 -24 -70 -20 Q-62 -54 -22 -50 Q6 -74 38 -46 Q74 -50 76 -16 Q108 -12 104 12 Q100 30 76 28 Z', SHADE, 'transform="translate(3 8)"')}${path('M-84 28 Q-112 24 -104 -2 Q-98 -24 -70 -20 Q-62 -54 -22 -50 Q6 -74 38 -46 Q74 -50 76 -16 Q108 -12 104 12 Q100 30 76 28 Z', '#FFFDF6')}</g></g>`;
const sun = (x, y, r) => `<g class="sun" style="transform-origin:${x}px ${y}px">${Array.from({ length: 12 }, (_, i) => path(`M${x - r * 0.16} ${y - r * 1.2} L${x} ${y - r * 1.62} L${x + r * 0.16} ${y - r * 1.2} Z`, '#FFC933', `transform="rotate(${i * 30} ${x} ${y})" stroke="#FFC933" stroke-width="6" stroke-linejoin="round"`)).join('')}</g>${ell(x, y, r, r, '#FFD966', EDGE)}`;
const place = (inside, where = 'xMidYMid') => `<svg class="place" viewBox="0 0 1600 900" preserveAspectRatio="${where} slice" aria-hidden="true">${inside}</svg>`;
const stars = (n, h) => { let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return Array.from({ length: n }, () => ell((r() * 1600).toFixed(0), (r() * h).toFixed(0), (1.6 + r() * 2.6).toFixed(1), (1.6 + r() * 2.6).toFixed(1), '#FFF3C4', `class="twinkle" style="animation-delay:-${(r() * 4).toFixed(1)}s"`)).join(''); };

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
    // the house
    + (house0 ? '' : '<g display="none">') + path('M652 420 H948 V640 H652 Z', SHADE, 'transform="translate(10 8)"') + path('M652 400 H948 V640 H652 Z', house[0], EDGE)
    + path('M878 296 H916 V372 H878 Z', night ? '#6E62A0' : '#E8745A') + path('M870 286 H924 V302 H870 Z', night ? '#5A4E90' : '#C9402F')
    + path('M800 262 L980 410 Q984 424 970 424 H630 Q616 424 620 410 Z', SHADE, 'transform="translate(0 12)"') + path('M800 254 L984 404 Q988 420 972 420 H628 Q612 420 616 404 Z', house[1], `${EDGE} stroke-linejoin="round"`)
    + Array.from({ length: 7 }, (_, i) => ell(646 + i * 51, 418, 26, 15, i % 2 ? house[2] : house[1])).join('')
    + path('M722 640 V528 Q722 452 800 452 Q878 452 878 528 V640 Z', night ? '#FFE08A' : '#FFD79A') + path('M734 640 V530 Q734 464 800 464 Q866 464 866 530 V640 Z', night ? '#FFC65C' : house[3])
    + [676, 924].map((x) => ell(x, 520, 25, 25, '#fff', EDGE) + ell(x, 520, 19, 19, night ? '#FFD966' : '#9CCFE6') + line(`M${x - 19} 520 h38 M${x} 501 v38`, '#fff', 4)).join('')
    + (name ? path('M706 330 H894 Q902 330 902 338 V378 Q902 386 894 386 H706 Q698 386 698 378 V338 Q698 330 706 330 Z', SHADE, 'transform="translate(3 7)"') + path('M706 330 H894 Q902 330 902 338 V378 Q902 386 894 386 H706 Q698 386 698 378 V338 Q698 330 706 330 Z', night ? '#8A6F9A' : '#FFF6E3', EDGE) + `<text x="800" y="371" text-anchor="middle" font-family="Playpen, sans-serif" font-weight="800" font-size="36" ${name.length > 8 ? 'textLength="180" lengthAdjust="spacingAndGlyphs"' : ''} fill="#2B2350">${name.replace(/[<>&"]/g, '')}</text>` : '') + (house0 ? '' : '</g>')
    + sheet('M0 650 Q400 610 800 632 Q1200 610 1600 650', g[2])
    + sheet('M0 800 Q300 742 700 786 Q1100 752 1600 810', g[3])
    + (night ? '' : daisy(630, 742, 1.1) + daisy(985, 726, 0.9, '#FFD3DF') + daisy(450, 760, 1.2, '#FFD3DF') + daisy(1180, 754, 1.2) + daisy(240, 742, 1) + daisy(1420, 752, 1.1, '#FFD3DF') + tuft(700, 800, 1) + tuft(910, 786, 0.9) + tuft(330, 800, 1.2) + tuft(1300, 800, 1.2)), 'xMidYMax');
}

// ---- where the sums happen ----
const meadow = () => place(
  cloud(700, 86, 0.6) + cloud(930, 60, 0.5, 'slow') + cloud(260, 90, 0.9, 'slow') + cloud(1390, 84, 0.95)
  + ['#F2604B', '#F9A33F', '#FFD84F', '#7CC95D', '#4BA7DE', '#8A78C9'].map((c, i) => `<circle cx="800" cy="330" r="${250 - i * 17}" fill="none" stroke="${c}" stroke-width="18" opacity=".55"/>`).join('')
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
    + sheet('M0 224 H1600', '#F0E2C8') + line('M0 290 H1600 M0 360 H1600', '#DCCBAB', 4) + [90, 270, 450, 630, 810, 990, 1170, 1350, 1530].map((x) => line(`M${x} 228 L${x - 44} 424`, '#DCCBAB', 4)).join('')
    + sheet('M0 432 H1600', '#CBB894') + sheet('M0 450 H1600', '#6C7190') + Array.from({ length: 12 }, (_, i) => path(`M${i * 150 + 10} 800 h84 l-8 16 h-84 Z`, '#FFF3DC')).join(''), 'xMidYMin');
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
const five = (from, step) => [0, 1, 2, 3, 4].map((i) => from + i * step);
export const GOAL = {
  puddle: {
    w: 1000, h: 470, upright: 0.64, slots: [...five(0.155, 0.1725).map((x) => [x, 0.36]), ...five(0.155, 0.1725).map((x) => [x, 0.78])],
    draw: () => svg(1000, 470, path('M28 250 Q2 104 146 72 Q330 14 520 42 Q742 4 884 68 Q1014 116 978 268 Q1000 414 836 432 Q640 474 470 448 Q250 476 124 426 Q8 388 28 250 Z', 'rgba(43,35,80,.14)', 'transform="translate(0 -8)"') + path('M28 250 Q2 104 146 72 Q330 14 520 42 Q742 4 884 68 Q1014 116 978 268 Q1000 414 836 432 Q640 474 470 448 Q250 476 124 426 Q8 388 28 250 Z', '#6E4630') + path('M60 250 Q38 128 166 100 Q340 46 520 70 Q730 36 862 94 Q976 138 944 264 Q964 390 822 404 Q632 442 470 416 Q262 442 142 396 Q42 364 60 250 Z', '#96653F') + path('M196 168 Q300 110 430 128 Q360 168 196 168 Z M600 352 Q740 380 856 318 Q790 306 600 352 Z', '#B58256') + line('M250 148 q60 -24 120 -18 M700 352 q52 0 92 -18 M560 104 q36 -6 66 0', '#F3D9B8', 9, 'opacity=".65"') + [[96, 120, 15], [880, 412, 18], [922, 380, 11], [60, 350, 13], [470, 458, 12]].map(([x, y, r]) => ell(x, y, r * 1.3, r, '#8C8FA6', EDGE)).join('') + tuft(40, 210, 1.5) + tuft(960, 200, 1.5) + tuft(300, 462, 1.3)),
  },
  apples: {
    w: 1000, h: 470, upright: 0.56, slots: [...five(0.16, 0.17).map((x) => [x, 0.33]), ...five(0.16, 0.17).map((x) => [x, 0.67])],
    draw: () => svg(1000, 470, path('M26 40 H974 V440 H26 Z', 'rgba(43,35,80,.16)', 'transform="translate(0 16)"') + path('M30 20 H970 Q990 20 988 42 L972 424 Q970 448 946 448 H54 Q30 448 28 424 L12 42 Q10 20 30 20 Z', '#D9A05B', EDGE) + path('M62 56 H938 L926 412 H74 Z', '#B97E3C') + [0.33, 0.67].map((y) => five(0.16, 0.17).map((x) => ell(x * 1000, y * 470 + 8, 74, 68, '#8F5D2B') + ell(x * 1000, y * 470 + 14, 66, 58, '#7B4D20')).join('')).join('') + line('M30 236 H970', '#D9A05B', 14) + [[52, 40], [948, 40], [66, 428], [934, 428]].map(([x, y]) => ell(x, y, 8, 8, '#9A6A32')).join('')),
  },
  bus: {
    w: 1000, h: 640, slots: [...five(0.142, 0.172).map((x) => [x, 0.245]), ...five(0.142, 0.172).map((x) => [x, 0.625])], sign: [0.5, 0.028],
    draw: () => svg(1000, 640, ell(500, 628, 460, 14, 'rgba(43,35,80,.25)') + path('M396 -44 H604 Q616 -44 616 -32 V40 H384 V-32 Q384 -44 396 -44 Z', '#3A2F63') + path('M70 14 H900 Q966 14 972 84 L986 520 Q988 572 940 572 H62 Q20 572 20 530 V64 Q20 14 70 14 Z', '#E8453C', EDGE) + path('M20 284 H979 L980 316 H20 Z', '#FFF3DC') + path('M20 520 H986 Q988 572 940 572 H62 Q20 572 20 530 Z', '#C4332B')
      + [72, 322].map((y) => five(0.142, 0.172).map((x) => path(`M${x * 1000 - 70} ${y + 18} q0 -18 18 -18 h104 q18 0 18 18 v140 q0 18 -18 18 h-104 q-18 0 -18 -18 Z`, '#FFF3DC') + path(`M${x * 1000 - 61} ${y + 22} q0 -13 13 -13 h96 q13 0 13 13 v132 q0 13 -13 13 h-96 q-13 0 -13 -13 Z`, '#8FCDE6') + path(`M${x * 1000 - 46} ${y + 9} h34 l-40 92 v-70 q0 -22 6 -22 Z`, '#fff', 'opacity=".3"')).join('')).join('')
      + ell(964, 470, 14, 22, '#FFE89A') + ell(28, 470, 9, 20, '#8E1F1A') + [230, 770].map((x) => path(`M${x - 92} 572 Q${x - 88} 478 ${x} 478 Q${x + 88} 478 ${x + 92} 572 Z`, '#8E1F1A') + `<g class="wheel" style="transform-origin:${x}px 566px">${ell(x, 566, 70, 70, '#2B2350')}${ell(x, 566, 38, 38, '#C9CBDD')}${ell(x, 566, 13, 13, '#6C7190')}${[0, 72, 144, 216, 288].map((a) => ell(x, 542, 5, 5, '#6C7190', `transform="rotate(${a} ${x} 566)"`)).join('')}</g>`).join('')),
  },
  rocket: {
    w: 430, h: 1000, slots: [0, 1, 2, 3, 4].flatMap((i) => [[0.345, 0.3 + i * 0.113], [0.655, 0.3 + i * 0.113]]), window: [0.5, 0.168, 0.25],
    draw: () => svg(430, 1000, path('M96 610 Q16 690 14 850 Q60 800 116 800 Z M334 610 Q414 690 416 850 Q370 800 314 800 Z', '#C9402F', EDGE) + path('M215 8 Q368 170 356 480 Q352 690 312 842 H118 Q78 690 74 480 Q62 170 215 8 Z', 'rgba(43,35,80,.25)', 'transform="translate(8 6)"') + path('M215 8 Q368 170 356 480 Q352 690 312 842 H118 Q78 690 74 480 Q62 170 215 8 Z', '#FFF6E6', EDGE) + path('M215 8 Q278 74 314 168 Q215 126 116 168 Q152 74 215 8 Z', '#F2604B') + path('M118 842 Q104 788 94 736 H336 Q326 788 312 842 Z', '#3E9BD6') + path('M146 842 H284 L304 884 H126 Z', '#5A5F80') + path('M200 742 H230 V880 Q215 900 200 880 Z', '#C9402F')
      + [0, 1, 2, 3, 4].map((i) => [148.4, 281.6].map((x) => ell(x, 300 + i * 113, 55, 52, '#C9CBDD') + ell(x, 300 + i * 113, 46, 43, '#4A3F7C')).join('')).join('') + ell(215, 168, 62, 60, '#C9CBDD') + ell(215, 168, 53, 51, '#8FCDE6')),
  },
};
/** The tree the apples grow on. It fills whatever room there is. */
export const canopy = () => `<svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">${path('M70 330 Q-20 210 110 150 Q130 20 300 52 Q420 -30 540 42 Q720 -20 790 84 Q960 90 940 240 Q1030 380 890 440 Q860 570 690 530 Q560 620 430 540 Q280 600 200 500 Q40 500 70 330 Z', SHADE, 'transform="translate(0 16)"')}${path('M70 330 Q-20 210 110 150 Q130 20 300 52 Q420 -30 540 42 Q720 -20 790 84 Q960 90 940 240 Q1030 380 890 440 Q860 570 690 530 Q560 620 430 540 Q280 600 200 500 Q40 500 70 330 Z', '#5FAE4E', EDGE)}${path('M150 300 q50 -60 120 -30 M420 130 q60 -50 130 -10 M700 250 q60 -50 130 -10 M330 440 q60 -44 130 -8 M610 420 q50 -40 110 -6', 'none', 'stroke="#4A963F" stroke-width="13" stroke-linecap="round"')}</svg>`;
export const trunk = () => svg(200, 400, path('M70 0 H130 L140 300 Q150 372 196 396 H4 Q50 372 60 300 Z', '#9A6A42', EDGE) + line('M88 60 V200 M112 130 V280', '#7E5533', 7), 'trunk');
export const flame = () => svg(200, 300, path('M100 296 Q20 190 34 60 Q40 6 100 4 Q160 6 166 60 Q180 190 100 296 Z', '#F58A33') + path('M100 226 Q52 150 62 60 Q70 22 100 22 Q130 22 138 60 Q148 150 100 226 Z', '#FFD966'), 'flame');
