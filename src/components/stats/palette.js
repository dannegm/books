// Warm categorical palette (mid lightness so it reads on paper and on the dark theme). First = brand.
export const PALETTE = [
    'oklch(0.52 0.17 44)',
    'oklch(0.72 0.13 78)',
    'oklch(0.58 0.09 150)',
    'oklch(0.55 0.08 215)',
    'oklch(0.5 0.11 335)',
    'oklch(0.64 0.09 25)',
];
export const NEUTRAL = 'oklch(0.62 0.02 70)';
export const colorAt = (index, label) => (label === 'Otros' || label?.startsWith('Sin ') ? NEUTRAL : PALETTE[index % PALETTE.length]);
