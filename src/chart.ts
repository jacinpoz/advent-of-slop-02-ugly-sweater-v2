import { forEachTextCell, textWidth } from './font';
import { type Colourway, colourways, darken } from './palette';
import { item, type Rng } from './rng';
import { createScene, type Point } from './scene';

export type Chart = {
  w: number;
  h: number;
  cells: (string | null)[];
  rib: Uint8Array;
  colourway: Colourway;
  phrase: string;
  motifs: string[];
  sceneDescription: string;
  balrogEyes: Point[];
  staffTip: Point;
  shoulders: [Point, Point];
  hemY: number;
  bodyX: [number, number];
  panel: { x: number; y: number; w: number; h: number };
};

const W = 128;
const H = 112;
const BODY_LEFT = 28;
const BODY_RIGHT = 99;
const CENTRE = 63.5;

const motifs: Record<string, string[]> = {
  snowflakes: ['1001001', '0101010', '0011100', '1111111', '0011100', '0101010', '1001001'],
  trees: ['0001000', '0012100', '0122210', '0012100', '0122210', '1222221', '0001000'],
  'dwarf axes': ['0001000', '1101011', '1111111', '1101011', '0001000', '0002000', '0002000'],
  flames: ['0010000', '0010100', '0111100', '0121110', '1122111', '1222211', '0111110'],
  diamonds: ['0001000', '0012100', '0121210', '1210121', '0121210', '0012100', '0001000'],
  rings: ['0011100', '0100010', '1001001', '1012101', '1001001', '0100010', '0011100'],
};

const motif = (name: string): string[] => {
  const tile = motifs[name];
  if (tile === undefined) throw new Error(`No motif called ${name}`);
  return tile;
};

const phrases = ['YOU SHALL NOT PASS', 'FLY YOU FOOLS', 'DURINS BANE', 'MERRY KHAZAD DUM', 'SHALL NOT PASS'];

export const createChart = (rng: Rng): Chart => {
  const colourway = rng.pick(colourways);
  const { main, light, accent } = colourway;
  const rib = darken(main, 0.22);
  const cells: (string | null)[] = new Array<string | null>(W * H).fill(null);
  const ribMask = new Uint8Array(W * H);
  const set = (x: number, y: number, colour: string): void => {
    if (x >= 0 && x < W && y >= 0 && y < H) cells[y * W + x] = colour;
  };
  const inSweater = (x: number, y: number): boolean => cells[y * W + x] !== null;

  const shoulderTop = (x: number): number => 4 + Math.max(0, Math.abs(x - CENTRE) - 13) * 0.17;
  const neck = (x: number, y: number): number => ((x - CENTRE) / 14) ** 2 + ((y - 1) / 8) ** 2;

  const sleeves = [-1, 1].map((side) => {
    const start = { x: CENTRE + side * 30, y: 20 };
    const dir = { x: side * 0.5, y: 0.866 };
    return { start, dir, length: 60 };
  });

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const body = x >= BODY_LEFT && x <= BODY_RIGHT && y >= shoulderTop(x) && neck(x, y) > 1;
      if (body) {
        set(x, y, main);
        continue;
      }
      for (const sleeve of sleeves) {
        const dx = x - sleeve.start.x;
        const dy = y - sleeve.start.y;
        const u = dx * sleeve.dir.x + dy * sleeve.dir.y;
        const v = dx * -sleeve.dir.y + dy * sleeve.dir.x;
        const half = 13 - u * 0.06;
        if (u > -14 && u < sleeve.length && Math.abs(v) < half && y >= shoulderTop(x) + 1) {
          const fromEnd = sleeve.length - u;
          if (fromEnd < 7) {
            set(x, y, rib);
            ribMask[y * W + x] = 1;
          } else if ((u > 20 && u < 22) || (u > 34 && u < 36)) set(x, y, light);
          else if (u > 27 && u < 29) set(x, y, accent);
          else set(x, y, main);
        }
      }
    }
  }

  for (let y = 0; y < H; y++) {
    for (let x = BODY_LEFT; x <= BODY_RIGHT; x++) {
      const n = neck(x, y);
      if (inSweater(x, y) && n > 1 && n < 1.6) {
        set(x, y, rib);
        ribMask[y * W + x] = 1;
      }
    }
  }

  const repeat = (tile: string[], y0: number, gap: number): void => {
    const tileWidth = item(tile, 0).length;
    const tw = tileWidth + gap;
    const inner = BODY_RIGHT - BODY_LEFT + 1;
    const count = Math.floor(inner / tw);
    const offset = BODY_LEFT + Math.floor((inner - count * tw + gap) / 2);
    for (let x = BODY_LEFT; x <= BODY_RIGHT; x++) {
      const tx = (((x - offset) % tw) + tw) % tw;
      if (tx >= tileWidth) continue;
      tile.forEach((row, ty) => {
        const ch = row[tx];
        if (ch !== '0' && inSweater(x, y0 + ty)) set(x, y0 + ty, ch === '1' ? light : accent);
      });
    }
  };
  const peerie = (y: number, colour: string, period: number, phase: number): void => {
    for (let x = BODY_LEFT; x <= BODY_RIGHT; x++) if ((x + phase) % period === 0 && inSweater(x, y)) set(x, y, colour);
  };
  const line = (y: number, colour: string): void => {
    for (let x = BODY_LEFT; x <= BODY_RIGHT; x++) if (inSweater(x, y)) set(x, y, colour);
  };

  const motifNames = Object.keys(motifs);
  const topMotif = rng.pick(motifNames);
  const bottomMotif = rng.pick(motifNames.filter((m) => m !== topMotif));

  peerie(13, accent, 2, 0);
  repeat(motif(topMotif), 15, rng.int(2, 4));
  peerie(23, accent, 2, 1);

  const phrase = rng.pick(phrases);
  const tx0 = Math.round(CENTRE + 0.5 - textWidth(phrase) / 2);
  forEachTextCell(phrase, (x, y) => set(tx0 + x, 25 + y, light));

  const panel = { x: BODY_LEFT + 3, y: 33, w: 66, h: 52 };
  for (let y = panel.y - 2; y < panel.y + panel.h + 2; y++) {
    for (let x = panel.x - 2; x < panel.x + panel.w + 2; x++) {
      const edge = x === panel.x - 2 || x === panel.x + panel.w + 1 || y === panel.y - 2 || y === panel.y + panel.h + 1;
      const corner = (x - panel.x + y) % 2 === 0;
      set(x, y, edge ? light : corner ? accent : main);
    }
  }
  const sceneData = createScene(rng);
  for (let y = 0; y < sceneData.h; y++) {
    for (let x = 0; x < sceneData.w; x++) set(panel.x + x, panel.y + y, item(sceneData.cells, y * sceneData.w + x));
  }

  const bandY = panel.y + panel.h + 3;
  line(bandY, light);
  repeat(motif(bottomMotif), bandY + 2, rng.int(2, 4));
  line(bandY + 10, light);
  for (let x = BODY_LEFT; x <= BODY_RIGHT; x++) {
    const r = ((x % 6) + 6) % 6;
    for (let k = 0; k < 4; k++) if (r === k || (k > 0 && 6 - r === k)) set(x, bandY + 12 + k, accent);
  }

  const hemY = H - 7;
  for (let y = hemY; y < H; y++) {
    for (let x = BODY_LEFT; x <= BODY_RIGHT; x++) {
      set(x, y, rib);
      ribMask[y * W + x] = 1;
    }
  }

  const toChart = (pt: Point): Point => ({ x: panel.x + pt.x, y: panel.y + pt.y });

  return {
    w: W,
    h: H,
    cells,
    rib: ribMask,
    colourway,
    phrase,
    motifs: [topMotif, bottomMotif],
    sceneDescription: sceneData.description,
    balrogEyes: sceneData.balrogEyes.map(toChart),
    staffTip: toChart(sceneData.staffTip),
    shoulders: [
      { x: BODY_LEFT + 2, y: Math.ceil(shoulderTop(BODY_LEFT)) + 3 },
      { x: BODY_RIGHT - 2, y: Math.ceil(shoulderTop(BODY_RIGHT)) + 3 },
    ],
    hemY,
    bodyX: [BODY_LEFT, BODY_RIGHT],
    panel,
  };
};
