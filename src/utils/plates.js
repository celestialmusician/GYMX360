/** The bar's plates on one side, innermost first. Colours follow competition weights; r and w are radius and thickness. */
export const RACK = [
  { kg: 20, tone: 'blue', r: 1, w: 0.27 },
  { kg: 20, tone: 'blue', r: 1, w: 0.27 },
  { kg: 15, tone: 'lime', r: 0.88, w: 0.23 },
  { kg: 10, tone: 'green', r: 0.72, w: 0.19 },
  { kg: 5, tone: 'white', r: 0.54, w: 0.15 },
];
/** Total weight with this many plates on each side. The bar itself is 20 kg. */
export const barWeight = (loaded) => 20 + RACK.slice(0, loaded).reduce((s, p) => s + p.kg * 2, 0);
