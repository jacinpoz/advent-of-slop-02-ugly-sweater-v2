import '@fontsource/uncial-antiqua';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/700.css';
import './style.css';
import { createChart } from './chart';
import { chooseExtras, extraNames } from './extras';
import { canvasSize, drawExtras, knitFabric } from './render';
import { createRng, randomSeed } from './rng';

const element = <T extends HTMLElement>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (found === null) throw new Error(`Missing ${selector} in index.html`);
  return found;
};

const canvas = element<HTMLCanvasElement>('#sweater');
const caption = element<HTMLElement>('#caption');
const number = element<HTMLElement>('#number');
const knitButton = element<HTMLButtonElement>('#knit');
const downloadButton = element<HTMLButtonElement>('#download');
const copyButton = element<HTMLButtonElement>('#copy');
const ctxOrNull = canvas.getContext('2d');
if (ctxOrNull === null) throw new Error('Canvas 2D is not available');
const ctx = ctxOrNull;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let seed = 0;
let frame = 0;
let blink = 0;

const list = (items: string[]): string =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

const seedFromHash = (): number | null => {
  const value = Number(location.hash.slice(1));
  return Number.isInteger(value) && value > 0 && value < 1_000_000 ? value : null;
};

const knit = (nextSeed: number): void => {
  seed = nextSeed;
  cancelAnimationFrame(frame);
  window.clearInterval(blink);

  const rng = createRng(seed);
  const chart = createChart(rng);
  const extras = chooseExtras(rng, chart);
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const fabric = knitFabric(chart, scale);
  const { w, h } = canvasSize(chart);
  canvas.width = fabric.width;
  canvas.height = fabric.height;
  canvas.style.aspectRatio = `${w} / ${h}`;

  const ugliness = Math.min(10, 3 + extras.kinds.length + (chart.colourway.clash ? 2 : 0) + (extras.kinds.includes('googly') ? 1 : 0));
  number.textContent = `Sweater no. ${seed}`;
  caption.textContent =
    `${chart.colourway.name} wool with “${chart.phrase}” across the chest, ${chart.motifs[0]} above and ` +
    `${chart.motifs[1]} below. The Balrog brings a ${chart.sceneDescription}. ` +
    `Finished with ${list(extras.kinds.map((k) => extraNames[k]))}. Ugliness: ${ugliness} out of 10.`;
  canvas.setAttribute(
    'aria-label',
    `A knitted ${chart.colourway.name.toLowerCase()} sweater showing Gandalf facing the Balrog on the bridge in Moria, with ${list(extras.kinds.map((k) => extraNames[k]))}.`,
  );

  let tick = 0;
  const paint = (revealed: number): void => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const top = Math.floor(fabric.height * (1 - revealed));
    ctx.drawImage(fabric, 0, top, fabric.width, fabric.height - top, 0, top, fabric.width, fabric.height - top);
    if (revealed >= 1) {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawExtras(ctx, chart, extras, tick, seed);
    }
  };

  const blinkLights = (): void => {
    if (!extras.kinds.includes('lights') && !extras.kinds.includes('tinsel')) return;
    if (reducedMotion.matches) return;
    blink = window.setInterval(() => {
      tick++;
      paint(1);
    }, 700);
  };

  if (reducedMotion.matches) {
    paint(1);
    return;
  }
  const start = performance.now();
  const duration = 1100;
  const step = (now: number): void => {
    const t = Math.min(1, (now - start) / duration);
    paint(1 - (1 - t) ** 2);
    if (t < 1) frame = requestAnimationFrame(step);
    else blinkLights();
  };
  frame = requestAnimationFrame(step);
};

knitButton.addEventListener('click', () => {
  const next = randomSeed();
  history.pushState(null, '', `#${next}`);
  knit(next);
});

window.addEventListener('popstate', () => knit(seedFromHash() ?? randomSeed()));

downloadButton.addEventListener('click', () => {
  canvas.toBlob((blob) => {
    if (blob === null) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ugly-sweater-${seed}.png`;
    link.click();
    URL.revokeObjectURL(link.href);
  }, 'image/png');
});

copyButton.addEventListener('click', () => {
  void navigator.clipboard.writeText(location.href).then(
    () => {
      copyButton.textContent = 'Link copied';
      window.setTimeout(() => (copyButton.textContent = 'Copy link'), 2000);
    },
    () => {
      copyButton.textContent = 'Copy the address bar instead';
    },
  );
});

const initial = seedFromHash() ?? randomSeed();
if (seedFromHash() === null) history.replaceState(null, '', `#${initial}`);
knit(initial);
