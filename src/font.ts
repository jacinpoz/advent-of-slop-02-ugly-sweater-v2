const glyphs: Record<string, string> = {
  A: '010 101 111 101 101',
  B: '110 101 110 101 110',
  C: '011 100 100 100 011',
  D: '110 101 101 101 110',
  E: '111 100 110 100 111',
  F: '111 100 110 100 100',
  G: '011 100 101 101 011',
  H: '101 101 111 101 101',
  I: '111 010 010 010 111',
  K: '101 101 110 101 101',
  L: '100 100 100 100 111',
  M: '101 111 111 101 101',
  N: '110 101 101 101 101',
  O: '010 101 101 101 010',
  P: '110 101 110 100 100',
  R: '110 101 110 101 101',
  S: '011 100 010 001 110',
  T: '111 010 010 010 010',
  U: '101 101 101 101 111',
  W: '101 101 111 111 101',
  Y: '101 101 010 010 010',
  Z: '111 001 010 100 111',
  ' ': '000 000 000 000 000',
};

export const textWidth = (text: string): number => text.length * 4 - 1;

export const forEachTextCell = (text: string, plot: (x: number, y: number) => void): void => {
  [...text].forEach((char, index) => {
    const glyph = glyphs[char];
    if (glyph === undefined) throw new Error(`No knitting chart for "${char}"`);
    glyph.split(' ').forEach((row, y) => {
      [...row].forEach((bit, x) => {
        if (bit === '1') plot(index * 4 + x, y);
      });
    });
  });
};
