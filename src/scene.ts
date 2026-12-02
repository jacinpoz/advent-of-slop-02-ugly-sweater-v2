import { scene as c } from './palette';
import { item, type Rng } from './rng';

export type Point = { x: number; y: number };

export type Scene = {
  w: number;
  h: number;
  cells: string[];
  balrogEyes: Point[];
  staffTip: Point;
  bridgeY: number;
  description: string;
};

const W = 66;
const H = 52;
const BRIDGE = 36;

const gandalf = [
  '............L...',
  '...........LLL..',
  '............L...',
  '......h.....t...',
  '......hh....t...',
  '.....hhH....t...',
  '.....hhhH...t...',
  '....hhhhH...t...',
  '..hhhhhhhhh.t...',
  '.....sss....t...',
  '.....bbb...sts..',
  '....rbbbrrr.t...',
  '...rrbbbrR..t...',
  '...rrrbbrR..t...',
  '...rrrrbrR..t...',
  '..rrrrrrrRR.t...',
  '..rrrrrrrRR.t...',
  '..rrrrrrrRRRt...',
  '.rrrrrrrrRRRt...',
  '.rrrrrrrrRRRt...',
  'rrrrrrrrrrRRt...',
  '.kk....kk...t...',
];

const gandalfColours: Record<string, string> = {
  L: c.light,
  t: c.staff,
  h: c.hat,
  H: c.hatShade,
  s: c.skin,
  b: c.beard,
  r: c.robe,
  R: c.robeShade,
  k: c.boot,
};

const insidePolygon = (x: number, y: number, polygon: readonly Point[]): boolean => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = item(polygon, i);
    const b = item(polygon, j);
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
};

const p = (x: number, y: number): Point => ({ x, y });

export const createScene = (rng: Rng): Scene => {
  const cells: string[] = new Array<string>(W * H).fill(c.stoneDark);
  const inBounds = (x: number, y: number): boolean => x >= 0 && x < W && y >= 0 && y < H;
  const set = (x: number, y: number, colour: string): void => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (inBounds(ix, iy)) cells[iy * W + ix] = colour;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if ((x * 7 + y * 13) % 11 === 0 || (x + y * 3) % 17 === 0) set(x, y, c.stoneDeep);
    }
  }

  const pillarGap = rng.int(11, 14);
  const pillarStart = rng.int(1, pillarGap - 4);
  for (let px = pillarStart; px < W; px += pillarGap) {
    for (let y = 0; y < H; y++) {
      const capital = y < 2 || (y > 4 && y < 6);
      for (let dx = capital ? -1 : 0; dx < (capital ? 5 : 4); dx++) {
        const colour = dx === 0 ? c.stoneHi : dx === 3 || dx === 4 || dx === -1 ? c.stoneDeep : c.stone;
        set(px + dx, y, colour);
      }
    }
  }

  for (let x = 0; x < W; x++) {
    for (let y = BRIDGE + 2; y < H; y++) set(x, y, (x + y) % 5 === 0 ? c.stoneDark : c.void);
  }

  const mirrored = rng.chance(0.5);
  const gandalfX = rng.int(6, 12);
  const balrogScale = 0.92 + rng.next() * 0.16;
  const balrogX = W - Math.round(34 * balrogScale) - rng.int(0, 3);
  const wingSpread = 0.75 + rng.next() * 0.5;
  const hasSword = rng.chance(0.6);
  const balrogTop = BRIDGE - 1 - Math.round(35 * balrogScale);

  const toWorld = (pt: Point): Point => ({
    x: balrogX + pt.x * balrogScale,
    y: balrogTop + pt.y * balrogScale,
  });
  const fromWorld = (x: number, y: number): Point => ({
    x: (x - balrogX) / balrogScale,
    y: (y - balrogTop) / balrogScale,
  });

  const staffTipLocal = p(12, 1);
  const tip = { x: gandalfX + staffTipLocal.x, y: BRIDGE - gandalf.length + staffTipLocal.y };
  for (let y = 0; y < BRIDGE; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - tip.x, y - tip.y);
      if (d < 3.2) set(x, y, c.glow);
      else if (d < 5.2 && (x + y) % 2 === 0) set(x, y, c.glowDim);
    }
  }

  const wing = (side: number): Point[] =>
    [
      [5, 0],
      [9, -9],
      [5 + 13 * wingSpread, -14],
      [5 + 12 * wingSpread, -5],
      [12, -7],
      [12, 1],
      [8, -2],
      [8, 6],
    ].map(([dx = 0, dy = 0]) => p(18 + side * dx, 13 + dy));
  const leftWing = wing(-1);
  const rightWing = wing(1);
  const torso = [p(11, 12), p(25, 12), p(24, 19), p(21, 26), p(14, 26), p(12, 19)];
  const frontLeg = [p(12, 24), p(18, 24), p(14, 35), p(7, 35)];
  const backLeg = [p(17, 24), p(23, 24), p(28, 35), p(21, 35)];
  const frontArm = [p(12, 13), p(15, 16), p(7, 20), p(4, 17)];
  const backArm = [p(22, 13), p(25, 14), p(30, 21), p(27, 23)];
  const hornLeft = [p(13, 5), p(10, 6), p(6, 0), p(10, 3)];
  const hornRight = [p(17, 5), p(19, 6), p(23, 1), p(19, 3)];
  const head = (x: number, y: number): boolean => ((x - 15) / 3.6) ** 2 + ((y - 8.5) / 4.2) ** 2 <= 1 || insidePolygon(x, y, [p(10, 8), p(13, 7), p(13, 12), p(11, 11)]);

  const bodyAt = (x: number, y: number): boolean =>
    head(x, y) ||
    [torso, frontLeg, backLeg, frontArm, backArm].some((shape) => insidePolygon(x, y, shape));
  const wingAt = (x: number, y: number): boolean => insidePolygon(x, y, leftWing) || insidePolygon(x, y, rightWing);
  const hornAt = (x: number, y: number): boolean => insidePolygon(x, y, hornLeft) || insidePolygon(x, y, hornRight);

  const balrogMinX = Math.max(0, Math.floor(balrogX - 8));
  const balrogMaxX = Math.min(W - 1, Math.ceil(balrogX + 35 * balrogScale + 8));
  const bodyMask = new Set<number>();
  const wingMask = new Set<number>();
  const silhouette: Point[] = [];
  for (let y = 0; y < BRIDGE; y++) {
    for (let x = balrogMinX; x <= balrogMaxX; x++) {
      const local = fromWorld(x, y);
      const body = bodyAt(local.x, local.y) || hornAt(local.x, local.y);
      const wing = wingAt(local.x, local.y);
      if (body) bodyMask.add(y * W + x);
      else if (wing) wingMask.add(y * W + x);
      if (body || wing) silhouette.push({ x, y });
    }
  }

  for (let y = 0; y < BRIDGE; y++) {
    for (let x = balrogMinX; x <= balrogMaxX; x++) {
      if (bodyMask.has(y * W + x) || wingMask.has(y * W + x)) continue;
      let d = Infinity;
      for (const pt of silhouette) d = Math.min(d, Math.hypot(pt.x - x, pt.y - y));
      if (d <= 1.2) set(x, y, (x * 5 + y * 3) % 4 === 0 ? c.fireRed : c.fireOrange);
      else if (d <= 3.6) set(x, y, c.emberHi);
      else if (d <= 6.6 && (x + y) % 2 === 0) set(x, y, c.ember);
    }
  }

  for (let x = 0; x < W; x++) {
    set(x, BRIDGE, c.stoneHi);
    set(x, BRIDGE + 1, x % 3 === 0 ? c.stoneDeep : c.stone);
  }

  const ribAt = (local: Point): boolean =>
    [leftWing, rightWing].some((wing) =>
      wing.slice(2).some((end) => {
        const root = item(wing, 0);
        const t = ((local.x - root.x) * (end.x - root.x) + (local.y - root.y) * (end.y - root.y)) / ((end.x - root.x) ** 2 + (end.y - root.y) ** 2);
        if (t < 0 || t > 1) return false;
        return Math.hypot(root.x + t * (end.x - root.x) - local.x, root.y + t * (end.y - root.y) - local.y) < 0.6;
      }),
    );
  for (const index of wingMask) {
    const x = index % W;
    const y = Math.floor(index / W);
    const edge = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx = 0, dy = 0]) => {
      const n = (y + dy) * W + x + dx;
      return !wingMask.has(n) && !bodyMask.has(n);
    });
    set(x, y, edge || ribAt(fromWorld(x, y)) ? c.wingRib : c.wing);
  }
  for (const index of bodyMask) {
    const x = index % W;
    const y = Math.floor(index / W);
    const local = fromWorld(x, y);
    if (hornAt(local.x, local.y)) set(x, y, c.horn);
    else set(x, y, local.x > 19 + (local.y > 24 ? 2 : 0) ? c.balrogShade : c.balrog);
  }

  const flameColour = (depth: number, height: number): string => {
    const ratio = depth / height;
    return ratio < 0.4 ? c.fireYellow : ratio < 0.75 ? c.fireOrange : c.fireRed;
  };
  for (let x = balrogMinX; x <= balrogMaxX; x++) {
    let top = -1;
    for (let y = 0; y < BRIDGE - 10; y++) {
      if (bodyMask.has(y * W + x) && !hornAt(fromWorld(x, y).x, fromWorld(x, y).y)) {
        top = y;
        break;
      }
    }
    if (top < 0) continue;
    const height = rng.int(1, 5);
    for (let d = 1; d <= height; d++) set(x, top - d, flameColour(d - 1, height));
  }

  const whipHand = toWorld(p(28.5, 22.5));
  const whipReach = rng.int(10, 26);
  const whipLift = rng.int(-4, 6);
  const [w0, w1, w2, w3] = [whipHand, { x: whipHand.x + 10, y: whipHand.y + 14 }, { x: balrogX - 4, y: BRIDGE + 4 + whipLift }, { x: balrogX - whipReach, y: BRIDGE - 1 - Math.max(0, whipLift) }];
  for (let i = 0; i <= 160; i++) {
    const t = i / 160;
    const u = 1 - t;
    const x = u ** 3 * w0.x + 3 * u * u * t * w1.x + 3 * u * t * t * w2.x + t ** 3 * w3.x;
    const y = u ** 3 * w0.y + 3 * u * u * t * w1.y + 3 * u * t * t * w2.y + t ** 3 * w3.y;
    set(x, y, i % 12 < 6 ? c.fireYellow : c.fireOrange);
  }

  const eyes = [toWorld(p(12, 8)), toWorld(p(15, 8))].map((e) => ({ x: Math.round(e.x), y: Math.round(e.y) }));
  for (const e of eyes) set(e.x, e.y, c.eye);
  const mouth = toWorld(p(11.5, 10.5));
  set(mouth.x, mouth.y, c.fireOrange);

  if (hasSword) {
    const hand = toWorld(p(4.5, 18));
    const tipPoint = { x: hand.x - 4, y: Math.max(1, hand.y - 17) };
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = hand.x + (tipPoint.x - hand.x) * t;
      const y = hand.y + (tipPoint.y - hand.y) * t;
      set(x, y, c.fireYellow);
      if (t > 0.1) set(x - 1, y, t > 0.8 ? c.fireRed : c.fireOrange);
      if (t > 0.1 && i % 3 === 0) set(x + 1, y, c.fireRed);
    }
  }

  gandalf.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const colour = gandalfColours[ch];
      if (colour !== undefined) set(gandalfX + x, BRIDGE - gandalf.length + y, colour);
    });
  });

  const phase = rng.next() * 10;
  for (let x = 0; x < W; x++) {
    const height = 6 + 3 * Math.sin(x * 0.45 + phase) + 2 * Math.sin(x * 1.3 + phase * 2) + rng.next() * 2;
    for (let d = 0; d < height; d++) set(x, H - 1 - d, flameColour(height - 1 - d, height));
  }
  for (let i = 0; i < 14; i++) set(rng.int(0, W - 1), rng.int(BRIDGE + 2, H - 9), rng.chance(0.5) ? c.fireOrange : c.fireYellow);

  if (mirrored) {
    for (let y = 0; y < H; y++) cells.splice(y * W, W, ...cells.slice(y * W, y * W + W).reverse());
  }
  const flip = (pt: Point): Point => (mirrored ? { x: W - 1 - pt.x, y: pt.y } : pt);

  return {
    w: W,
    h: H,
    cells,
    balrogEyes: eyes.map(flip),
    staffTip: flip(tip),
    bridgeY: BRIDGE,
    description: hasSword ? 'flaming sword and whip' : 'whip',
  };
};
