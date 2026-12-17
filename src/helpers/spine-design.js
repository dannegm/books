// Spine ("lomo") design options. Stored per book in books.spine (jsonb):
// { font, font_scale, lines, orientation, show_author, author_inline, uppercase, align, margin_start, margin_end, decor, accent_color, text_color, manual_color }.
// Fonts are self-hosted (css/fonts.css) so the PWA works offline.
export const SPINE_FONTS = [
    { id: 'serif', label: 'Merriweather', family: "'Merriweather Variable', serif", weight: 700 },
    { id: 'sans', label: 'Noto Sans', family: "'Noto Sans Variable', sans-serif", weight: 700 },
    { id: 'radley', label: 'Radley', family: "'Radley', serif", weight: 400 },
    { id: 'comic', label: 'Comic', family: "'Comic Neue', 'Comic Sans MS', cursive", weight: 700 },
    { id: 'lora', label: 'Lora', family: "'Lora', serif", weight: 700 },
    { id: 'cormorant', label: 'Cormorant', family: "'Cormorant Garamond', serif", weight: 700 },
    { id: 'cinzel', label: 'Cinzel', family: "'Cinzel', serif", weight: 700 },
    { id: 'oswald', label: 'Oswald', family: "'Oswald', sans-serif", weight: 700 },
    { id: 'bebas', label: 'Bebas Neue', family: "'Bebas Neue', sans-serif", weight: 400 },
    { id: 'typewriter', label: 'Máquina', family: "'Special Elite', monospace", weight: 400 },
];

export const SPINE_DECORS = [
    { id: 'none', label: 'Sin adorno' },
    { id: 'bands', label: 'Franjas' },
    { id: 'double', label: 'Doble línea' },
    { id: 'triple', label: 'Triple línea' },
    { id: 'frame', label: 'Marco' },
    { id: 'caps', label: 'Remates' },
    { id: 'cap-top', label: 'Remate superior' },
    { id: 'cap-bottom', label: 'Remate inferior' },
    { id: 'diagonal', label: 'Diagonal' },
    { id: 'diag-top', label: 'Diagonal superior' },
    { id: 'diag-bottom', label: 'Diagonal inferior' },
    { id: 'diag-top-inv', label: 'Diagonal inv. superior' },
    { id: 'diag-bottom-inv', label: 'Diagonal inv. inferior' },
    { id: 'gradient', label: 'Degradado de adorno' },
    { id: 'scallop', label: 'Festón' },
    { id: 'chevron', label: 'Chevrón' },
    { id: 'stripes', label: 'Rayas' },
    { id: 'dots', label: 'Puntos' },
    { id: 'ornament', label: 'Ornamento' },
    { id: 'fade', label: 'Degradado' },
];

export const SPINE_ALIGNS = ['start', 'center', 'end', 'between'];

export const MARGIN_MAX = 40;
// Margins are a % of the spine's length (older designs stored `true` = 12).
const toMargin = value => (value === true ? 12 : Math.min(MARGIN_MAX, Math.max(0, Number(value) || 0)));

export const SCALE_MIN = 0.7;
export const SCALE_MAX = 1.6;

export const getSpineFont = id => SPINE_FONTS.find(font => font.id === id) ?? SPINE_FONTS[0];

// Fills defaults and upgrades older designs (`band: true` -> decor 'bands').
export const normalizeSpineDesign = design => ({
    font: design?.font ?? 'serif',
    font_scale: design?.font_scale ?? 1,
    lines: design?.lines === 2 ? 2 : 1,
    orientation: design?.orientation === 'down' ? 'down' : 'up',
    show_author: design?.show_author === true, // off by default (an explicit true still shows it)
    author_inline: design?.author_inline === true, // author next to the title instead of below it
    uppercase: design?.uppercase === true,
    align: SPINE_ALIGNS.includes(design?.align) ? design.align : 'center',
    margin_start: toMargin(design?.margin_start),
    margin_end: toMargin(design?.margin_end),
    decor: design?.decor ?? (design?.band ? 'bands' : 'none'),
    accent_color: design?.accent_color ?? '#d4af37',
    text_color: design?.text_color,
});
