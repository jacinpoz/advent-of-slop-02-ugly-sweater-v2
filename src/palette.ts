export type Colourway = {
  name: string;
  main: string;
  light: string;
  accent: string;
  clash: boolean;
};

export const colourways: readonly Colourway[] = [
  { name: 'Cranberry', main: '#a3242c', light: '#f1e6cf', accent: '#2f6b3a', clash: false },
  { name: 'Pine', main: '#24533a', light: '#f1e6cf', accent: '#c33a2c', clash: false },
  { name: 'Midnight', main: '#1f3157', light: '#f1e6cf', accent: '#d8a531', clash: false },
  { name: 'Mustard', main: '#c99a2e', light: '#3a2a1e', accent: '#a3242c', clash: true },
  { name: 'Heather', main: '#7a5b8c', light: '#f1d36a', accent: '#2c7a72', clash: true },
  { name: 'Mint and fuchsia', main: '#6fc7a7', light: '#e0457b', accent: '#2a2550', clash: true },
  { name: 'Hi-vis', main: '#d6e02a', light: '#e2402d', accent: '#3b2a8f', clash: true },
  { name: 'Oatmeal', main: '#d9c9a8', light: '#7a2a24', accent: '#2f5d6b', clash: false },
];

export const scene = {
  void: '#141519',
  stoneDark: '#26292f',
  stoneDeep: '#2d3037',
  stone: '#4a4e57',
  stoneHi: '#6b707a',
  ember: '#4a1d17',
  emberHi: '#7a2a17',
  fireRed: '#c42a1b',
  fireOrange: '#ee7a1a',
  fireYellow: '#ffd34a',
  robe: '#9a9ea6',
  robeShade: '#6f737b',
  hat: '#868a92',
  hatShade: '#5d6168',
  beard: '#eeeae0',
  skin: '#e2b08c',
  boot: '#3a2f2a',
  staff: '#7a5230',
  light: '#f8fcff',
  glow: '#9fc3d6',
  glowDim: '#56707e',
  balrog: '#1f1517',
  balrogShade: '#3d1c18',
  wing: '#231a1c',
  wingRib: '#8a3a24',
  horn: '#d9cbb0',
  eye: '#ffe36b',
};

export const darken = (hex: string, amount: number): string => {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number): string =>
    Math.round(((value >> shift) & 0xff) * (1 - amount))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(16)}${channel(8)}${channel(0)}`;
};
