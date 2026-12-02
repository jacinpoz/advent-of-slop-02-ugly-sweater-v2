import type { Chart } from './chart';
import type { Rng } from './rng';

export type ExtraKind = 'lights' | 'pompoms' | 'bells' | 'tinsel' | 'googly';

export const extraNames: Record<ExtraKind, string> = {
  lights: 'fairy lights',
  pompoms: 'pom-poms',
  bells: 'jingle bells',
  tinsel: 'tinsel',
  googly: 'googly eyes on the Balrog',
};

type Pompom = { x: number; y: number; r: number; colour: string };
type Pupil = { dx: number; dy: number };

export type Extras = {
  kinds: ExtraKind[];
  pompoms: Pompom[];
  pupils: Pupil[];
  bulbPhase: number;
};

export const chooseExtras = (rng: Rng, chart: Chart): Extras => {
  const all: ExtraKind[] = ['lights', 'pompoms', 'bells', 'tinsel', 'googly'];
  let kinds = all.filter(() => rng.chance(0.5));
  while (kinds.length < 2) kinds = [...new Set([...kinds, rng.pick(all)])];
  const yarns = [chart.colourway.light, chart.colourway.accent, '#f4f1f8', '#e8c547', '#d9365a'];
  const [left, right] = chart.bodyX;
  const spots = [
    { x: chart.shoulders[0].x + 3, y: chart.shoulders[0].y + 2 },
    { x: chart.shoulders[1].x - 3, y: chart.shoulders[1].y + 2 },
    { x: left + 5, y: chart.hemY - 4 },
    { x: right - 5, y: chart.hemY - 4 },
    { x: (left + right) / 2, y: chart.hemY - 3 },
  ];
  const pompoms = spots
    .filter((_, i) => i < 2 || rng.chance(0.55))
    .map((spot) => ({ ...spot, r: 3.6 + rng.next() * 1.6, colour: rng.pick(yarns) }));
  const pupils = chart.balrogEyes.map(() => ({ dx: rng.next() * 2 - 1, dy: rng.next() * 2 - 1 }));
  return { kinds, pompoms, pupils, bulbPhase: rng.int(0, 3) };
};
