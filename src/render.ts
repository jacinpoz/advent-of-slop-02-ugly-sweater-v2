import type { Chart } from './chart';
import type { ExtraKind, Extras } from './extras';
import { darken } from './palette';
import { item } from './rng';

export const CELL_W = 9;
export const CELL_H = 8;
export const MARGIN = 28;

const stitchCache = new Map<string, HTMLCanvasElement>();

const stitch = (colour: string, variant: number, rib: boolean, scale: number): HTMLCanvasElement => {
  const key = `${colour}|${variant}|${rib}|${scale}`;
  const cached = stitchCache.get(key);
  if (cached !== undefined) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((CELL_W + 2) * scale);
  canvas.height = Math.ceil((CELL_H + 4) * scale);
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('Canvas 2D is not available');
  ctx.scale(scale, scale);
  const tint = item([0, 0.05, -0.04], variant);
  const base = tint >= 0 ? darken(colour, tint) : colour;
  const legWidth = rib ? CELL_W * 0.22 : CELL_W * 0.27;
  for (const side of [-1, 1]) {
    const cx = 1 + CELL_W / 2 + side * CELL_W * 0.22;
    const cy = CELL_H * 0.62;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-side * 0.55);
    const gradient = ctx.createLinearGradient(-legWidth, -CELL_H * 0.6, legWidth, CELL_H * 0.6);
    gradient.addColorStop(0, tint < 0 ? lighten(base, 0.2) : lighten(base, 0.14));
    gradient.addColorStop(0.55, base);
    gradient.addColorStop(1, darken(base, 0.28));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, legWidth, CELL_H * 0.64, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = darken(base, 0.45);
    ctx.lineWidth = 0.5;
    ctx.stroke();
    ctx.strokeStyle = lighten(base, 0.25);
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(-legWidth * 0.2, -CELL_H * 0.45);
    ctx.lineTo(legWidth * 0.1, CELL_H * 0.35);
    ctx.stroke();
    ctx.restore();
  }
  stitchCache.set(key, canvas);
  return canvas;
};

const lighten = (hex: string, amount: number): string => {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number): string => {
    const v = (value >> shift) & 0xff;
    return Math.round(v + (255 - v) * amount)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(16)}${channel(8)}${channel(0)}`;
};

export const canvasSize = (chart: Chart): { w: number; h: number } => ({
  w: chart.w * CELL_W + MARGIN * 2,
  h: chart.h * CELL_H + MARGIN * 2,
});

export const knitFabric = (chart: Chart, scale: number): HTMLCanvasElement => {
  const { w, h } = canvasSize(chart);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('Canvas 2D is not available');
  ctx.scale(scale, scale);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#000';
  for (let y = 0; y < chart.h; y++) {
    for (let x = 0; x < chart.w; x++) {
      if (chart.cells[y * chart.w + x] !== null) ctx.fillRect(MARGIN + x * CELL_W, MARGIN + y * CELL_H, CELL_W, CELL_H + 1);
    }
  }
  ctx.restore();

  for (let y = 0; y < chart.h; y++) {
    for (let x = 0; x < chart.w; x++) {
      const colour = chart.cells[y * chart.w + x] ?? null;
      if (colour !== null) {
        ctx.fillStyle = darken(colour, 0.55);
        ctx.fillRect(MARGIN + x * CELL_W, MARGIN + y * CELL_H, CELL_W, CELL_H);
      }
    }
  }
  for (let y = 0; y < chart.h; y++) {
    for (let x = 0; x < chart.w; x++) {
      const colour = chart.cells[y * chart.w + x] ?? null;
      if (colour === null) continue;
      const rib = chart.rib[y * chart.w + x] === 1;
      const variant = (x * 73856093) ^ (y * 19349663);
      const sprite = stitch(colour, Math.abs(variant) % 3, rib, scale);
      const shade = rib && x % 2 === 1 ? stitch(darken(colour, 0.18), 0, true, scale) : sprite;
      ctx.drawImage(shade, MARGIN + x * CELL_W - 1, MARGIN + y * CELL_H - 1, CELL_W + 2, CELL_H + 4);
    }
  }
  return canvas;
};

const at = (cx: number, cy: number): [number, number] => [MARGIN + (cx + 0.5) * CELL_W, MARGIN + (cy + 0.5) * CELL_H];

const drawPompom = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, seed: number): void => {
  const radius = r * CELL_W;
  let state = seed * 9301 + 49297;
  const random = (): number => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(4, radius * 0.5, radius * 0.95, radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = darken(colour, 0.35);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const d = radius * Math.sqrt(random()) * 0.95;
    const a = random() * Math.PI * 2;
    const px = Math.cos(a) * d;
    const py = Math.sin(a) * d;
    const light = (-px - py) / (radius * 2);
    ctx.strokeStyle = light > 0.15 ? lighten(colour, 0.3) : light < -0.2 ? darken(colour, 0.3) : colour;
    ctx.lineWidth = 1.4 + random();
    const dir = a + (random() - 0.5) * 1.6;
    const len = 2 + random() * 4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(dir) * len, py + Math.sin(dir) * len);
    ctx.stroke();
  }
  ctx.restore();
};

const drawBell = (ctx: CanvasRenderingContext2D, x: number, y: number): void => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(2.2, 2.2);
  ctx.strokeStyle = '#b8232f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, 2);
  ctx.stroke();
  const gradient = ctx.createRadialGradient(-3, 6, 1, 0, 9, 11);
  gradient.addColorStop(0, '#fff3b0');
  gradient.addColorStop(0.45, '#e2b23a');
  gradient.addColorStop(1, '#8a6414');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(-3, 3);
  ctx.quadraticCurveTo(-4, 13, -10, 17);
  ctx.lineTo(10, 17);
  ctx.quadraticCurveTo(4, 13, 3, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6d4e0e';
  ctx.beginPath();
  ctx.arc(0, 18, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const bulbColours = ['#ff3b30', '#ffd60a', '#34c759', '#0a84ff'];

export const drawExtras = (ctx: CanvasRenderingContext2D, chart: Chart, extras: Extras, tick: number, seed: number): void => {
  const has = (kind: ExtraKind): boolean => extras.kinds.includes(kind);
  const [left, right] = chart.bodyX;
  const { panel } = chart;

  if (has('googly')) {
    chart.balrogEyes.forEach((eye, i) => {
      const [x, y] = at(eye.x + (i === 0 ? -0.6 : 0.6), eye.y);
      const r = CELL_W * 1.25;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const pupil = item(extras.pupils, i);
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(x + pupil.dx * r * 0.45, y + pupil.dy * r * 0.45, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(x - r * 0.35, y - r * 0.4, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  if (has('tinsel')) {
    const x0 = MARGIN + left * CELL_W;
    const x1 = MARGIN + (right + 1) * CELL_W;
    const y0 = MARGIN + chart.hemY * CELL_H - 4;
    const metals = ['#d7dde6', '#c9a227', '#e05a8a', '#9fd4e8'];
    for (let x = x0, i = 0; x <= x1; x += 2.2, i++) {
      const y = y0 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI * 4) * 6;
      for (let k = 0; k < 3; k++) {
        const a = ((i * 47 + k * 113) % 360) * (Math.PI / 180);
        const len = 6 + ((i * 13 + k * 7) % 7);
        ctx.strokeStyle = item(metals, (i + k + tick) % metals.length);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
        ctx.stroke();
      }
    }
  }

  if (has('bells')) {
    const y = MARGIN + (panel.y + panel.h + 2) * CELL_H;
    for (let cx = panel.x + 5; cx < panel.x + panel.w - 2; cx += 12) drawBell(ctx, MARGIN + cx * CELL_W, y);
  }

  if (has('pompoms')) {
    extras.pompoms.forEach((pom, i) => {
      const [x, y] = at(pom.x, pom.y);
      drawPompom(ctx, x, y, pom.r, pom.colour, seed + i * 31);
    });
  }

  if (has('lights')) {
    const left = MARGIN + (panel.x - 1.5) * CELL_W;
    const right = MARGIN + (panel.x + panel.w + 0.5) * CELL_W;
    const top = MARGIN + (panel.y - 1.5) * CELL_H;
    const bottom = MARGIN + (panel.y + panel.h + 0.5) * CELL_H;
    const corners: [number, number][] = [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
      [left, top],
    ];
    const bulbs: [number, number, number][] = [];
    ctx.strokeStyle = '#1d3b1f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(left, top);
    corners.slice(1).forEach(([x1, y1], side) => {
      const [x0, y0] = item(corners, side);
      const length = Math.hypot(x1 - x0, y1 - y0);
      const loops = Math.max(1, Math.round(length / 70));
      const nx = side % 2 === 0 ? 0 : 1;
      const ny = side % 2 === 0 ? 1 : 0;
      const out = side === 3 ? -1 : 1;
      for (let k = 0; k < loops; k++) {
        const a = k / loops;
        const b = (k + 1) / loops;
        const mx = x0 + (x1 - x0) * ((a + b) / 2) + nx * out * 14;
        const my = y0 + (y1 - y0) * ((a + b) / 2) + ny * out * 14;
        ctx.quadraticCurveTo(mx, my, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
        bulbs.push([(x0 + (x1 - x0) * ((a + b) / 2) + mx) / 2, (y0 + (y1 - y0) * ((a + b) / 2) + my) / 2, Math.atan2(ny * out, nx * out) - Math.PI / 2]);
      }
    });
    ctx.stroke();
    bulbs.forEach(([x, y, angle], i) => {
      const colour = item(bulbColours, (i + extras.bulbPhase) % bulbColours.length);
      const on = (i + tick) % 3 !== 0;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      if (on) {
        const halo = ctx.createRadialGradient(0, 10, 0, 0, 10, 26);
        halo.addColorStop(0, `${colour}aa`);
        halo.addColorStop(1, `${colour}00`);
        ctx.fillStyle = halo;
        ctx.fillRect(-26, -16, 52, 52);
      }
      ctx.fillStyle = '#2b2b2b';
      ctx.fillRect(-3.5, -3, 7, 6);
      ctx.fillStyle = on ? colour : darken(colour, 0.55);
      ctx.beginPath();
      ctx.ellipse(0, 10, 6, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (on) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.ellipse(-2, 7, 1.8, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }
};
