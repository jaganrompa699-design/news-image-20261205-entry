// news-image-20261205 entry — Node 22, standard library only.
//
// The program draws the front page itself: a 1024x1024 newspaper poster
// summing up Saturday 5 December 2026, rendered with a small raster canvas
// (rectangles, lines, circles, triangles and a 5x7 bitmap font) and encoded
// to PNG with the standard library (node:zlib). Nothing is read from disk
// except this file: no clock, no randomness, no network, so every run
// writes byte-identical output.
//
// The stories are the verified news of 5 December 2026 listed in NEWS.md
// (hero: the Fort Hood firing-squad execution; cards: Fujian tunnel fire,
// Reko Diq hostages, F-16 crash at Hormuz, Saudi escalation, Gambia votes,
// Tianwen-2 asteroid sampling, Nvidia 10-Q delay, Kyiv mall strike;
// ticker: Bolton, Waltz, defence budget, MI6, Tunisia, Lagarde, Holiday,
// Cuba).
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;
const BYTE_CAP = 1048576;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const PAPER: RGB = [245, 239, 225];
const CARD: RGB = [255, 253, 242];
const INK: RGB = [26, 26, 26];
const BODY: RGB = [51, 51, 51];
const GREY: RGB = [85, 85, 85];
const RED: RGB = [140, 29, 24];
const NAVY: RGB = [28, 53, 87];
const GOLD: RGB = [154, 116, 0];
const GREEN: RGB = [30, 107, 58];
const LIGHT: RGB = [217, 226, 238];
const CREAM: RGB = [245, 239, 225];
const YELLOW: RGB = [255, 207, 92];
const ORANGE: RGB = [230, 126, 34];

type RGB = [number, number, number];

// ---------------------------------------------------------------------------
// 5x7 bitmap font (uppercase; lowercase is folded to uppercase). Each glyph
// is 7 rows of 5 cells, '#' on and '.' off.
// ---------------------------------------------------------------------------

const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '..#..', '.#...'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '..#..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.....', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
  $: ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '\u2022': ['.....', '.....', '.##..', '.##..', '.##..', '.....', '.....'],
};

function cleanText(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00b7/g, '-')
    .replace(/\u20ac/g, 'EUR')
    .replace(/\u00d7/g, 'X');
}

// ---------------------------------------------------------------------------
// Raster canvas
// ---------------------------------------------------------------------------

class Canvas {
  readonly data = new Uint8Array(W * H * 3);

  constructor() {
    this.fillRect(0, 0, W, H, PAPER);
  }

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
  }

  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy += 1) {
      for (let xx = x; xx < x + w; xx += 1) this.set(xx, yy, c);
    }
  }

  hline(x: number, y: number, w: number, c: RGB): void {
    this.fillRect(x, y, w, 1, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let yy = -r; yy <= r; yy += 1) {
      const half = Math.floor(Math.sqrt(r * r - yy * yy));
      for (let xx = -half; xx <= half; xx += 1) this.set(cx + xx, cy + yy, c);
    }
  }

  ring(cx: number, cy: number, r: number, c: RGB): void {
    for (let a = 0; a < 360; a += 2) {
      const t = (a * Math.PI) / 180;
      this.set(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
    }
  }

  triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    for (let y = minY; y <= maxY; y += 1) {
      const xs: number[] = [];
      const edges: Array<[number, number, number, number]> = [
        [x0, y0, x1, y1],
        [x1, y1, x2, y2],
        [x2, y2, x0, y0],
      ];
      for (const [ax, ay, bx, by] of edges) {
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      if (xs.length >= 2) {
        const lo = Math.ceil(Math.min(...xs));
        const hi = Math.floor(Math.max(...xs));
        for (let x = lo; x <= hi; x += 1) this.set(x, y, c);
      }
    }
  }

  text(str: string, x: number, y: number, scale: number, c: RGB): number {
    let cx = x;
    for (const ch of cleanText(str)) {
      const glyph = FONT[ch] ?? FONT['?']!;
      for (let row = 0; row < 7; row += 1) {
        const bits = glyph[row]!;
        for (let col = 0; col < 5; col += 1) {
          if (bits[col] === '#') {
            this.fillRect(cx + col * scale, y + row * scale, scale, scale, c);
          }
        }
      }
      cx += 6 * scale;
    }
    return cx - x;
  }

  textWidth(str: string, scale: number): number {
    return cleanText(str).length * 6 * scale - scale;
  }

  wrap(str: string, maxChars: number): string[] {
    const words = cleanText(str).split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
      if (cur === '') {
        cur = word;
      } else if (cur.length + 1 + word.length <= maxChars) {
        cur += ' ' + word;
      } else {
        lines.push(cur);
        cur = word;
      }
    }
    if (cur !== '') lines.push(cur);
    return lines;
  }

  block(str: string, x: number, y: number, maxWidth: number, scale: number, c: RGB, leading: number): number {
    const maxChars = Math.max(1, Math.floor((maxWidth + scale) / (6 * scale)));
    const lines = this.wrap(str, maxChars);
    let yy = y;
    for (const line of lines) {
      this.text(line, x, yy, scale, c);
      yy += 7 * scale + leading;
    }
    return yy;
  }
}

// ---------------------------------------------------------------------------
// PNG encoding (stdlib zlib + hand-rolled CRC32; deterministic)
// ---------------------------------------------------------------------------

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePng(canvas: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y += 1) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(canvas.data.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from(PNG_MAGIC),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Story icons (52x52, drawn procedurally)
// ---------------------------------------------------------------------------

function drawIcon(cv: Canvas, kind: string, x: number, y: number, bg: RGB): void {
  cv.fillRect(x, y, 52, 52, bg);
  const cx = x + 26;
  const cy = y + 26;
  if (kind === 'fire') {
    // tunnel arch + flame
    cv.fillRect(x + 6, y + 30, 40, 16, INK);
    cv.triangle(x + 10, y + 32, cx, y + 8, x + 42, y + 32, ORANGE);
    cv.triangle(x + 18, y + 32, cx, y + 18, x + 34, y + 32, YELLOW);
    cv.fillRect(x + 6, y + 46, 40, 3, CREAM);
  } else if (kind === 'hostage') {
    // figure behind bars
    cv.circle(cx, y + 14, 6, CREAM);
    cv.fillRect(x + 21, y + 22, 10, 18, CREAM);
    for (let bx = 0; bx < 4; bx += 1) cv.fillRect(x + 8 + bx * 12, y + 6, 3, 40, YELLOW);
  } else if (kind === 'jet') {
    // fighter jet, nose up-right
    cv.triangle(x + 10, y + 34, x + 44, y + 14, x + 40, y + 26, CREAM);
    cv.triangle(x + 20, y + 30, x + 30, y + 40, x + 24, y + 28, CREAM);
    cv.triangle(x + 30, y + 24, x + 38, y + 32, x + 32, y + 22, YELLOW);
    cv.circle(x + 40, y + 16, 3, YELLOW);
  } else if (kind === 'rocket') {
    // missile with flame
    cv.triangle(cx, y + 6, cx - 7, y + 24, cx + 7, y + 24, CREAM);
    cv.fillRect(cx - 7, y + 24, 14, 12, CREAM);
    cv.triangle(cx - 7, y + 24, cx - 13, y + 34, cx - 7, y + 32, YELLOW);
    cv.triangle(cx + 7, y + 24, cx + 13, y + 34, cx + 7, y + 32, YELLOW);
    cv.triangle(cx - 4, y + 36, cx, y + 46, cx + 4, y + 36, ORANGE);
    cv.circle(cx, y + 15, 3, NAVY);
  } else if (kind === 'ballot') {
    // ballot box + marble
    cv.fillRect(x + 10, y + 24, 32, 20, CREAM);
    cv.fillRect(x + 10, y + 24, 32, 4, NAVY);
    cv.fillRect(x + 22, y + 20, 8, 4, INK);
    cv.circle(cx, y + 12, 6, YELLOW);
    cv.text('3', x + 20, y + 30, 2, NAVY);
  } else if (kind === 'asteroid') {
    // grey rock + orbit ring
    cv.circle(cx, cy, 15, GREY);
    cv.circle(cx - 5, cy - 4, 4, INK);
    cv.circle(cx + 6, cy + 5, 3, INK);
    cv.ring(cx, cy, 21, YELLOW);
    cv.circle(x + 44, y + 8, 4, YELLOW);
  } else if (kind === 'chip') {
    // microchip
    cv.fillRect(x + 14, y + 14, 24, 24, INK);
    cv.fillRect(x + 18, y + 18, 16, 16, CREAM);
    for (let p = 0; p < 3; p += 1) {
      cv.fillRect(x + 18 + p * 8, y + 8, 3, 6, CREAM);
      cv.fillRect(x + 18 + p * 8, y + 38, 3, 6, CREAM);
      cv.fillRect(x + 8, y + 18 + p * 8, 6, 3, CREAM);
      cv.fillRect(x + 38, y + 18 + p * 8, 6, 3, CREAM);
    }
  } else if (kind === 'mall') {
    // building + blast star
    cv.fillRect(x + 8, y + 26, 36, 20, CREAM);
    cv.fillRect(x + 12, y + 32, 6, 6, NAVY);
    cv.fillRect(x + 22, y + 32, 6, 6, NAVY);
    cv.fillRect(x + 32, y + 32, 6, 6, NAVY);
    for (let a = 0; a < 8; a += 1) {
      const t = (a * Math.PI) / 4;
      cv.line(cx, y + 14, Math.round(cx + 12 * Math.cos(t)), Math.round(y + 14 + 12 * Math.sin(t)), YELLOW);
    }
    cv.circle(cx, y + 14, 6, ORANGE);
    cv.circle(cx, y + 14, 3, YELLOW);
  }
}

// ---------------------------------------------------------------------------
// The front page
// ---------------------------------------------------------------------------

interface Story {
  tag: string;
  accent: RGB;
  icon: string;
  headline: string;
  body: string;
}

const STORIES: Story[] = [
  {
    tag: 'FUJIAN, CHINA',
    accent: RED,
    icon: 'fire',
    headline: 'TUNNEL TRUCK FIRE KILLS 26 IN FUJIAN',
    body: 'A semi-trailer catches fire in a Fujian tunnel. Most of the 26 dead die of smoke inhalation.',
  },
  {
    tag: 'PAKISTAN',
    accent: RED,
    icon: 'hostage',
    headline: 'SEPARATISTS TAKE 30 HOSTAGES AT REKO DIQ MINE',
    body: 'Baloch separatists storm the Barrick mine site. At least 2 Australians among the hostages.',
  },
  {
    tag: 'STRAIT OF HORMUZ',
    accent: NAVY,
    icon: 'jet',
    headline: 'US F-16 CRASHES NEAR STRAIT OF HORMUZ',
    body: 'The jet goes down off Oman and the pilot is rescued at sea. The cause is under investigation.',
  },
  {
    tag: 'RIYADH',
    accent: GOLD,
    icon: 'rocket',
    headline: 'SAUDI ARABIA ESCALATES RESPONSE TO HOUTHIS',
    body: 'Riyadh vows a stronger military answer to Houthi attacks; a missile aimed at the capital is stopped.',
  },
  {
    tag: 'GAMBIA',
    accent: GREEN,
    icon: 'ballot',
    headline: 'GAMBIA VOTES; BARROW SEEKS THIRD TERM',
    body: 'Incumbent Adama Barrow seeks a third term. Voters cast marbles into metal drums.',
  },
  {
    tag: 'SPACE',
    accent: NAVY,
    icon: 'asteroid',
    headline: "CHINA'S TIANWEN-2 SAMPLES TINY ASTEROID",
    body: "Tianwen-2 touches asteroid Kamo'oalewa, the smallest body ever sampled. Samples return in 2027.",
  },
  {
    tag: 'MARKETS',
    accent: GOLD,
    icon: 'chip',
    headline: "NVIDIA DELAYS 10-Q AS HUANG CAN'T RECALL 138 TIMES",
    body: "Huang said 'I don't recall' 138 times in testimony. Nasdaq falls 2.4%.",
  },
  {
    tag: 'KYIV',
    accent: RED,
    icon: 'mall',
    headline: 'RUSSIAN MISSILE HITS KYIV MALL; 4 KILLED',
    body: 'Zelenskyy blames Russian attacks for 4 deaths. Strikes hit energy sites around the capital.',
  },
];

const TICKER =
  'ALSO TODAY - BOLTON GETS 6 MONTHS FOR CLASSIFIED FILES - WALTZ NAMED PRESS SECRETARY FROM JAN 1 - ' +
  'TRUMP PUSHES $1.5 TRILLION DEFENCE BUDGET - MI6 CHIEF WARNS OF SEVERE AI RISKS - TUNISIA: 23 MIGRANTS DEAD, 4 CHILDREN - ' +
  'LAGARDE CHOSEN AS NEXT WEF CHAIR - TRUMP PARDONS BILLIE HOLIDAY, 70 YEARS ON - CUBA: PLANE DROPS LEAFLETS OVER HAVANA';

// ---------------------------------------------------------------------------
// Story-data guard: refuse to render when the front-page ledger is broken.
// A blank headline or body would print an empty card, so check the ledger
// before any pixel is drawn.
// ---------------------------------------------------------------------------

function verifyStoryLedger(stories: Story[], heroHeadline: string): void {
  if (stories.length === 0) {
    throw new Error('story ledger is empty: nothing to print on the front page');
  }
  if (heroHeadline.trim() === '') {
    throw new Error('hero story is missing its headline');
  }
  for (let i = 0; i < stories.length; i += 1) {
    const card = stories[i]!;
    if (card.headline.trim() === '') {
      throw new Error(`story card ${i} (${card.tag}) has no headline`);
    }
    if (card.body.trim() === '') {
      throw new Error(`story card ${i} (${card.tag}) has no body text`);
    }
  }
}

function drawFrontPage(): Canvas {
  const cv = new Canvas();
  const MX = 30; // side margin
  const CW = W - 2 * MX; // 964 content width

  // Masthead
  cv.text('THE WORLD IN ONE DAY', MX, 14, 2, RED);
  const right = 'ONE IMAGE - 17 STORIES';
  cv.text(right, MX + CW - cv.textWidth(right, 2), 14, 2, RED);
  cv.fillRect(MX, 34, CW, 3, INK);

  // Headline date
  const h1 = '5 DECEMBER 2026';
  cv.text(h1, Math.floor((W - cv.textWidth(h1, 6)) / 2), 44, 6, INK);

  // Dateline pill
  const pillText = 'SATURDAY - WORLD NEWS';
  const pillW = cv.textWidth(pillText, 2) + 32;
  const pillX = Math.floor((W - pillW) / 2);
  cv.fillRect(pillX, 94, pillW, 26, NAVY);
  cv.text(pillText, pillX + 16, 99, 2, PAPER);

  // Hero panel
  const heroY = 128;
  const heroH = 156;
  cv.fillRect(MX, heroY, CW, heroH, NAVY);
  const tx = MX + 16;
  cv.text('FORT HOOD, TEXAS - TOP STORY', tx, heroY + 12, 2, YELLOW);
  const heroHeadEnd = cv.block('US MILITARY EXECUTES FORT HOOD SHOOTER BY FIRING SQUAD', tx, heroY + 32, 600, 3, PAPER, 2);
  cv.block(
    'Nidal Hasan, who killed 13 in the 2009 attack, is put to death at Fort Hood. The first US military execution in 65 years, and the first by firing squad since 1945.',
    tx,
    heroHeadEnd + 4,
    600,
    2,
    LIGHT,
    2,
  );
  // Hero illustration: flag, three rifles, and a "first since 1961" badge
  const ix = MX + CW - 302 - 16;
  const iy = heroY + 14;
  cv.fillRect(ix, iy, 302, heroH - 28, PAPER);
  // flag stripes (top-left of the panel)
  for (let s = 0; s < 7; s += 1) {
    cv.fillRect(ix + 10, iy + 10 + s * 7, 120, 4, s % 2 === 0 ? RED : PAPER);
  }
  cv.fillRect(ix + 10, iy + 10, 52, 28, NAVY);
  cv.circle(ix + 36, iy + 24, 6, CREAM);
  // three rifles standing upright
  for (let r = 0; r < 3; r += 1) {
    const rx = ix + 160 + r * 34;
    cv.fillRect(rx, iy + 16, 5, 66, INK);
    cv.line(rx + 2, iy + 16, rx + 12, iy + 8, INK);
    cv.fillRect(rx - 3, iy + 56, 11, 26, INK);
    cv.fillRect(rx + 5, iy + 66, 12, 6, INK);
  }
  // badge
  const badgeText = 'FIRST SINCE 1961';
  const badgeW = cv.textWidth(badgeText, 2) + 24;
  const badgeX = ix + Math.floor((302 - badgeW) / 2);
  cv.fillRect(badgeX, iy + 96, badgeW, 22, RED);
  cv.text(badgeText, badgeX + 12, iy + 100, 2, PAPER);

  // Story grid: 2 columns x 4 rows
  const gridY = 296;
  const cardW = Math.floor((CW - 13) / 2);
  const cardH = 140;
  const gap = 8;
  STORIES.forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = MX + col * (cardW + 13);
    const y = gridY + row * (cardH + gap);
    cv.fillRect(x, y, cardW, cardH, CARD);
    cv.fillRect(x, y, cardW, 7, s.accent);
    cv.fillRect(x, y, cardW, 2, INK);
    cv.fillRect(x, y + cardH - 2, cardW, 2, INK);
    cv.fillRect(x, y, 2, cardH, INK);
    cv.fillRect(x + cardW - 2, y, 2, cardH, INK);
    drawIcon(cv, s.icon, x + 12, y + 18, s.accent);
    const cx0 = x + 76;
    cv.text(s.tag, cx0, y + 16, 2, s.accent);
    const headEnd = cv.block(s.headline, cx0, y + 36, cardW - 88, 2, INK, 2);
    cv.block(s.body, cx0, headEnd + 2, cardW - 88, 2, BODY, 2);
  });

  // Ticker
  const tickY = gridY + 4 * cardH + 3 * gap + 8;
  const tickH = 96;
  cv.fillRect(MX, tickY, CW, tickH, CARD);
  cv.fillRect(MX, tickY, CW, 2, INK);
  cv.fillRect(MX, tickY + tickH - 2, CW, 2, INK);
  cv.fillRect(MX, tickY, 2, tickH, INK);
  cv.fillRect(MX + CW - 2, tickY, 2, tickH, INK);
  cv.block(TICKER, MX + 12, tickY + 8, CW - 24, 2, BODY, 2);

  // Footer
  const footY = tickY + tickH + 10;
  cv.fillRect(MX, footY, CW, 3, INK);
  cv.text('SOURCES: AP, REUTERS, BBC, CNSA, SPACE NEWS', MX, footY + 9, 2, GREY);
  const fRight = 'SATURDAY 5 DECEMBER 2026';
  cv.text(fRight, MX + CW - cv.textWidth(fRight, 2), footY + 9, 2, INK);

  return cv;
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

function digestHex(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

function run(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  verifyStoryLedger(STORIES, 'US MILITARY EXECUTES FORT HOOD SHOOTER BY FIRING SQUAD');
  const png = encodePng(drawFrontPage());
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, 'entry.png');
  writeFileSync(target, png);

  const written = readFileSync(target);
  const faults: string[] = [];
  if (written.length > BYTE_CAP) {
    faults.push(`entry.png is ${written.length} bytes, above the ${BYTE_CAP} byte limit`);
  }
  if (written.length < 24 || !PNG_MAGIC.every((v, i) => written[i] === v)) {
    faults.push('entry.png does not parse as a PNG');
  } else {
    const w = written.readUInt32BE(16);
    const h = written.readUInt32BE(20);
    if (w !== W || h !== H) faults.push(`entry.png is ${w}x${h}, expected ${W}x${H}`);
  }
  if (!written.includes(Buffer.from('IEND', 'ascii'))) {
    faults.push('entry.png has no IEND chunk, so the image data is incomplete');
  }
  if (faults.length > 0) {
    for (const fault of faults) console.error(`main.ts: gate fault: ${fault}`);
    throw new Error(`entry.png failed ${faults.length} gate check(s); see above`);
  }
  console.error(`main.ts: wrote ${written.length} byte entry.png (${W}x${H}), sha256 ${digestHex(written)}`);
}

run();
