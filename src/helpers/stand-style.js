import Color from 'color';

// A stand's look is data (stands.style jsonb = { preset, ...overrides }) rendered with pure CSS:
// layered gradients + SVG noise, so it is responsive, offline-friendly and theme-proof.
//
// Parts: wall (the scene behind), frame (sides + top), shelf (planks), back (panel behind the books).
// Materials: wood (tone/grain), lacquer (flat color), metal (brushed).

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const ok = (l, c, h, a = 1) => `oklch(${clamp(l, 0, 1).toFixed(3)} ${c.toFixed(3)} ${h} / ${a})`;

// Tiles repeat, so the noise must wrap seamlessly: feTurbulence only tiles without a visible seam when each
// axis holds a whole number of base-frequency cycles. Snap the frequencies to that (min 1 cycle per tile).
const snapFrequency = (frequency, size) => Math.max(1, Math.round(frequency * size)) / size;

const noise = ({ fx, fy, alpha, octaves = 2, size = 240, seed = 3, type = 'fractalNoise' }) => {
    fx = snapFrequency(fx, size);
    fy = snapFrequency(fy, size);
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='${type}' baseFrequency='${fx} ${fy}' numOctaves='${octaves}' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${alpha} 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
    return { image: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, size: `${size}px ${size}px` };
};

const toSkin = (color, layers) => ({
    color,
    img: layers.length ? layers.map(layer => layer.image).join(', ') : 'none',
    size: layers.length ? layers.map(layer => layer.size ?? 'auto').join(', ') : 'auto',
    pos: layers.length ? layers.map(layer => layer.pos ?? '0 0').join(', ') : '0 0',
});

// ---- Materials ------------------------------------------------------------------------------

export const wood = (hue, lightness, chroma = 0.07, grain = 1, distress = 0) => ({ kind: 'wood', hue, lightness, chroma, grain, distress });
export const lacquer = color => ({ kind: 'lacquer', color });
export const metal = (color, shine = 0.18) => ({ kind: 'metal', color, shine });
export const marble = (color = '#f4f2ef') => ({ kind: 'marble', color });

// orient: 'h' (planks, top board: grain runs horizontally) | 'v' (sides, back: grain runs vertically)
const materialSkin = (material, orient, tone) => {
    const horizontal = orient === 'h';
    const toward = horizontal ? 'to bottom' : 'to right';
    const angle = horizontal ? 0 : 90;

    if (material.kind === 'wood') {
        const hue = tone?.hue ?? material.hue;
        const l = tone?.lightness ?? material.lightness;
        const c = material.chroma;
        const g = material.grain ?? 1;
        return toSkin(ok(l, c, hue), [
            { image: `linear-gradient(${toward}, ${ok(l + 0.08, c, hue, 0.5)}, transparent 40%, ${ok(l - 0.08, c, hue, 0.4)})` },
            { ...noise({ fx: horizontal ? 0.008 : 0.22, fy: horizontal ? 0.22 : 0.008, alpha: 0.15 * g, octaves: 1, size: 480 }) },
            { image: `repeating-linear-gradient(${angle}deg, ${ok(l - 0.04, c, hue, 0.03 * g)} 0, transparent 2px 0.3rem)` },
            { image: `repeating-linear-gradient(${angle}deg, transparent 0 0.5rem, ${ok(l + 0.03, c, hue, 0.03 * g)} 0.5rem, transparent calc(0.5rem + 2px) 0.83rem)` },
            ...(material.distress
                ? [noise({ fx: horizontal ? 0.02 : 0.07, fy: horizontal ? 0.07 : 0.02, alpha: 0.9 * material.distress, octaves: 4, size: 320, seed: 9 })]
                : []),
        ]);
    }

    if (material.kind === 'concrete-floor') {
        return toSkin(material.color ?? '#8f8c87', [
            { image: 'linear-gradient(to bottom, rgb(0 0 0 / 0.2), transparent 50%)' },
            noise({ fx: 0.02, fy: 0.02, alpha: 0.8, octaves: 4, size: 420, seed: 12 }),
            noise({ fx: 0.9, fy: 0.9, alpha: 0.16, size: 200 }),
        ]);
    }

    // Microcemento: smooth, only soft cloudy variation and a faint trowel sheen.
    if (material.kind === 'microcement') {
        return toSkin(material.color ?? '#cdc7bd', [
            { image: 'linear-gradient(to bottom, rgb(0 0 0 / 0.14), transparent 55%)' },
            { image: 'linear-gradient(100deg, transparent 20%, rgb(255 255 255 / 0.14) 45%, transparent 70%)' },
            noise({ fx: 0.008, fy: 0.012, alpha: 0.35, octaves: 3, size: 480, seed: 21 }),
            noise({ fx: 0.7, fy: 0.7, alpha: 0.05, size: 160, seed: 5 }),
        ]);
    }

    // Azulejo: square tiles with grout lines; pattern 'checker' alternates two colors.
    if (material.kind === 'tile') {
        const size = material.size ?? 2.25;
        const grout = material.grout ?? 'rgb(0 0 0 / 0.22)';
        const base =
            material.pattern === 'checker'
                ? { image: `conic-gradient(${material.color} 25%, ${material.color2} 0 50%, ${material.color} 0 75%, ${material.color2} 0)`, size: `${size * 2}rem ${size * 2}rem` }
                : null;
        return toSkin(material.color, [
            { image: 'linear-gradient(to bottom, rgb(0 0 0 / 0.16), transparent 50%)' },
            { image: `repeating-linear-gradient(0deg, ${grout} 0 2px, transparent 2px ${size}rem)` },
            { image: `repeating-linear-gradient(90deg, ${grout} 0 2px, transparent 2px ${size}rem)` },
            { image: 'linear-gradient(135deg, rgb(255 255 255 / 0.22), transparent 40%)' },
            noise({ fx: 0.02, fy: 0.02, alpha: 0.12, octaves: 3, size: 300, seed: 8 }),
            ...(base ? [base] : []),
        ]);
    }

    if (material.kind === 'marble') {
        return toSkin(material.color, [
            { image: `linear-gradient(${toward}, rgb(255 255 255 / 0.35), transparent 40%, rgb(0 0 0 / 0.06))` },
            noise({ fx: 0.006, fy: 0.02, alpha: 0.7, octaves: 4, size: 380, seed: 4, type: 'turbulence' }),
            noise({ fx: 0.02, fy: 0.05, alpha: 0.28, octaves: 3, size: 260, seed: 7, type: 'turbulence' }),
        ]);
    }

    if (material.kind === 'metal') {
        const shine = material.shine ?? 0.18;
        return toSkin(material.color, [
            { image: `linear-gradient(${toward}, rgb(255 255 255 / ${shine}), transparent 45%, rgb(0 0 0 / 0.25))` },
            { ...noise({ fx: horizontal ? 0.004 : 0.9, fy: horizontal ? 0.9 : 0.004, alpha: 0.7, size: 200 }) },
        ]);
    }

    return toSkin(material.color, [
        { image: `linear-gradient(${toward}, rgb(255 255 255 / 0.22), transparent 40%, rgb(0 0 0 / 0.08))` },
        { ...noise({ fx: 0.8, fy: 0.8, alpha: 0.12, size: 160 }) },
    ]);
};

// ---- Wall -----------------------------------------------------------------------------------

export const WALL_PATTERNS = [
    { id: 'solid', name: 'Liso' },
    { id: 'plaster', name: 'Yeso' },
    { id: 'concrete', name: 'Concreto' },
    { id: 'stripes', name: 'Rayas' },
    { id: 'pinstripe', name: 'Líneas finas' },
    { id: 'trellis', name: 'Celosía' },
    { id: 'geometric', name: 'Geométrico' },
    { id: 'dots', name: 'Puntos' },
    { id: 'panels', name: 'Boiserie' },
];

export const WALL_SWATCHES = [
    { name: 'Crema', color: '#efe6d6', ink: '#e1d4bc' },
    { name: 'Blanco', color: '#f4f2ee', ink: '#e4e0d7' },
    { name: 'Piedra', color: '#cfcac2', ink: '#bdb7ac' },
    { name: 'Salvia', color: '#9fb09a', ink: '#8c9f87' },
    { name: 'Azul humo', color: '#a9b8c6', ink: '#97a8b8' },
    { name: 'Rosa palo', color: '#e3c7c1', ink: '#d6b5ae' },
    { name: 'Terracota', color: '#b4684a', ink: '#a25b40' },
    { name: 'Petróleo', color: '#2f5560', ink: '#264650' },
    { name: 'Grafito', color: '#3a3b3e', ink: '#2e2f31' },
];

const wallSkin = ({ pattern, color, ink, scale = 1 }) => {
    const s = clamp(scale, 0.4, 3);
    const paper = noise({ fx: 0.9, fy: 0.9, alpha: 0.07, size: 180 });
    switch (pattern) {
        case 'plaster':
            return toSkin(color, [
                { image: 'radial-gradient(ellipse at 18% 8%, rgb(255 255 255 / 0.28), transparent 55%)' },
                { image: 'radial-gradient(ellipse at 85% 95%, rgb(0 0 0 / 0.1), transparent 55%)' },
                noise({ fx: 0.7, fy: 0.7, alpha: 0.16, octaves: 3, size: 260, seed: 8 }),
            ]);
        case 'concrete':
            return toSkin(color, [
                noise({ fx: 0.9, fy: 0.9, alpha: 0.18, octaves: 2, size: 200, seed: 5 }),
                noise({ fx: 0.018, fy: 0.018, alpha: 0.9, octaves: 4, size: 420, seed: 11 }),
            ]);
        case 'stripes':
            return toSkin(color, [
                { image: `repeating-linear-gradient(90deg, ${ink} 0 ${1.2 * s}rem, transparent ${1.2 * s}rem ${2.4 * s}rem)` },
                paper,
            ]);
        case 'pinstripe':
            return toSkin(color, [{ image: `repeating-linear-gradient(90deg, ${ink} 0 1px, transparent 1px ${0.9 * s}rem)` }, paper]);
        case 'trellis':
            return toSkin(color, [
                { image: `repeating-linear-gradient(45deg, ${ink} 0 1px, transparent 1px ${1.4 * s}rem)` },
                { image: `repeating-linear-gradient(-45deg, ${ink} 0 1px, transparent 1px ${1.4 * s}rem)` },
                paper,
            ]);
        case 'geometric': {
            const cell = `${2 * s}rem ${2 * s}rem`;
            return toSkin(color, [
                { image: `linear-gradient(135deg, ${ink} 25%, transparent 25%)`, size: cell, pos: `-${s}rem 0` },
                { image: `linear-gradient(225deg, ${ink} 25%, transparent 25%)`, size: cell, pos: `-${s}rem 0` },
                { image: `linear-gradient(315deg, ${ink} 25%, transparent 25%)`, size: cell, pos: '0 0' },
                { image: `linear-gradient(45deg, ${ink} 25%, transparent 25%)`, size: cell, pos: '0 0' },
                paper,
            ]);
        }
        case 'panels':
            return toSkin(color, [
                { image: `repeating-linear-gradient(90deg, ${ink} 0 1px, transparent 1px ${14 * s}rem)` },
                { image: `repeating-linear-gradient(0deg, ${ink} 0 1px, transparent 1px ${20 * s}rem)` },
                { image: `repeating-linear-gradient(90deg, rgb(255 255 255 / 0.55) 0 1px, transparent 1px ${14 * s}rem)`, pos: '0.35rem 0' },
                { image: `repeating-linear-gradient(0deg, rgb(255 255 255 / 0.55) 0 1px, transparent 1px ${20 * s}rem)`, pos: '0 0.35rem' },
                paper,
            ]);
        case 'dots':
            return toSkin(color, [
                { image: `radial-gradient(circle, ${ink} 0 ${0.12 * s}rem, transparent ${0.13 * s}rem)`, size: `${1.2 * s}rem ${1.2 * s}rem` },
                paper,
            ]);
        default:
            return toSkin(color, [paper]);
    }
};

// ---- Presets --------------------------------------------------------------------------------

const preset = (id, name, spec) => ({ id, name, ...spec });

const FLOOR_LIGHT = { material: wood(78, 0.72, 0.08, 1), baseboard: '#f4f1ea' };
const FLOOR_DARK = { material: wood(50, 0.42, 0.07, 1.2), baseboard: '#f4f1ea' };
const NO_FLOOR = { material: null, baseboard: null };

export const STAND_PRESETS = [
    preset('roble-natural', 'Roble natural', {
        wall: { pattern: 'plaster', color: '#e5d8c3', ink: '#d6c7ad', scale: 1 },
        floor: FLOOR_LIGHT,
        frame: { visible: true, type: 'panel', arch: false, thickness: 1, material: wood(78, 0.72, 0.075, 1.3) },
        shelf: { thickness: 0.9, material: wood(78, 0.72, 0.075, 1.3) },
        back: { type: 'solid', material: wood(78, 0.62, 0.08, 1.7) },
        extras: { crown: false, lighting: false, sunlight: false },
    }),
    preset('abedul', 'Abedul claro', {
        wall: { pattern: 'plaster', color: '#f3ece0', ink: '#e4dac8', scale: 1 },
        floor: FLOOR_LIGHT,
        frame: { visible: true, type: 'panel', arch: false, thickness: 1.3, material: wood(85, 0.84, 0.06, 0.8) },
        shelf: { thickness: 1.1, material: wood(85, 0.84, 0.06, 0.8) },
        back: { type: 'solid', material: wood(85, 0.76, 0.065, 1) },
        extras: { crown: false, lighting: false, sunlight: true },
    }),
    preset('nogal-moderno', 'Nogal moderno', {
        wall: { pattern: 'plaster', color: '#dcc7ac', ink: '#cdb593', scale: 1 },
        floor: FLOOR_LIGHT,
        frame: { visible: true, type: 'panel', arch: false, thickness: 1.5, material: wood(55, 0.46, 0.04, 1) },
        shelf: { thickness: 0.9, material: wood(55, 0.46, 0.04, 1) },
        back: { type: 'solid', material: wood(55, 0.4, 0.035, 1) },
        extras: { crown: false, lighting: false, sunlight: false },
    }),
    preset('rustico-oscuro', 'Rústico oscuro', {
        wall: { pattern: 'plaster', color: '#c9bdae', ink: '#b9ab99', scale: 1 },
        floor: NO_FLOOR,
        frame: { visible: true, type: 'panel', arch: false, thickness: 1.3, material: wood(55, 0.34, 0.07, 1.3, 1) },
        shelf: { thickness: 1, material: wood(55, 0.36, 0.07, 1.3, 1) },
        back: { type: 'solid', material: wood(55, 0.28, 0.07, 1.5, 1) },
        extras: { crown: false, lighting: false, sunlight: false },
    }),
    preset('negro-veteado', 'Negro veteado', {
        wall: { pattern: 'plaster', color: '#a79d90', ink: '#968c7f', scale: 1 },
        floor: { material: { kind: 'concrete-floor' }, baseboard: null },
        frame: { visible: true, type: 'panel', arch: false, thickness: 0.7, material: wood(40, 0.17, 0.01, 1.2) },
        shelf: { thickness: 0.6, material: wood(40, 0.17, 0.01, 1.2) },
        back: { type: 'solid', material: wood(40, 0.12, 0.01, 1.4) },
        extras: { crown: false, lighting: true, sunlight: false },
    }),
    preset('blanco-nordico', 'Blanco nórdico', {
        wall: { pattern: 'plaster', color: '#eef0f2', ink: '#dfe2e6', scale: 1 },
        floor: FLOOR_LIGHT,
        frame: { visible: true, type: 'panel', arch: false, thickness: 0.8, material: lacquer('#fbfbfa') },
        shelf: { thickness: 0.7, material: lacquer('#fbfbfa') },
        back: { type: 'solid', material: lacquer('#e4e5e7') },
        extras: { crown: false, lighting: false, sunlight: true },
    }),
    preset('dorado-marmol', 'Dorado y mármol', {
        wall: { pattern: 'plaster', color: '#f0dcc6', ink: '#e4cdb3', scale: 1 },
        floor: FLOOR_LIGHT,
        frame: { visible: true, type: 'tube', arch: true, thickness: 0.8, material: metal('#c9a227', 0.55) },
        shelf: { thickness: 0.9, material: marble() },
        back: { type: 'open', material: metal('#c9a227', 0.4) },
        extras: { crown: false, lighting: false, sunlight: true },
    }),
    preset('industrial-nogal', 'Industrial y nogal', {
        wall: { pattern: 'panels', color: '#efe0c4', ink: '#d9c6a3', scale: 1 },
        floor: FLOOR_DARK,
        frame: { visible: true, type: 'tube', arch: false, thickness: 0.8, material: metal('#1b1c1e', 0.22) },
        shelf: { thickness: 1.1, material: wood(45, 0.38, 0.07, 1.3) },
        back: { type: 'open', material: metal('#1b1c1e', 0.2) },
        extras: { crown: false, lighting: true, sunlight: true },
    }),
    preset('empotrado', 'Empotrado', {
        wall: { pattern: 'plaster', color: '#9fb09a', ink: '#8c9f87', scale: 1 },
        floor: NO_FLOOR,
        frame: { visible: false, type: 'panel', arch: false, thickness: 1, material: lacquer('#f6f3ee') },
        shelf: { thickness: 0.8, material: lacquer('#f6f3ee') },
        back: { type: 'open', material: lacquer('#f6f3ee') },
        extras: { crown: false, lighting: true, sunlight: false },
    }),
    preset('empotrado-nogal', 'Empotrado nogal', {
        wall: { pattern: 'plaster', color: '#b4684a', ink: '#a25b40', scale: 1 },
        floor: NO_FLOOR,
        frame: { visible: false, type: 'panel', arch: false, thickness: 1, material: wood(50, 0.4, 0.07) },
        shelf: { thickness: 0.9, material: wood(50, 0.4, 0.07, 1.2) },
        back: { type: 'open', material: wood(50, 0.4, 0.07) },
        extras: { crown: false, lighting: true, sunlight: false },
    }),
];

export const DEFAULT_PRESET = 'roble-natural';
export const getPreset = id => STAND_PRESETS.find(item => item.id === id) ?? STAND_PRESETS[0];

// ---- Resolve / edit ---------------------------------------------------------------------------

const isPlain = value => value && typeof value === 'object' && !Array.isArray(value);

const merge = (base, override) => {
    if (!isPlain(base) || !isPlain(override)) return override === undefined ? base : override;
    const result = { ...base };
    Object.keys(override).forEach(key => {
        result[key] = merge(base[key], override[key]);
    });
    return result;
};

// stands.style (raw: { preset, ...overrides }) -> a complete style.
export const resolveStyle = raw => {
    const base = getPreset(raw?.preset ?? DEFAULT_PRESET);
    return merge(base, raw ?? {});
};

// Immutable nested set: setIn({}, 'wall.color', '#fff') -> { wall: { color: '#fff' } }
export const setIn = (object, path, value) => {
    const [head, ...rest] = path.split('.');
    const current = isPlain(object) ? object : {};
    return { ...current, [head]: rest.length ? setIn(current[head], rest.join('.'), value) : value };
};

export const darken = (hex, amount = 0.1) => {
    try {
        const color = Color(hex);
        return (color.isDark() ? color.lighten(amount) : color.darken(amount)).hex();
    } catch {
        return hex;
    }
};

// ---- CSS variables for <StandFrame> -------------------------------------------------------------

const part = (name, skin) => ({
    [`--${name}-color`]: skin.color,
    [`--${name}-img`]: skin.img,
    [`--${name}-size`]: skin.size,
    [`--${name}-pos`]: skin.pos,
});

export const buildSkinVars = (style, { compact = false } = {}) => {
    const tone = style.tone;
    const tube = style.frame.type === 'tube';
    const frameT = (style.frame.thickness ?? 1) * (tube ? 0.6 : 1);
    const floor = style.floor ?? {};
    const shelfT = style.shelf.thickness ?? 1;
    return {
        ...part('wall', wallSkin(style.wall)),
        ...part('plank', materialSkin(style.shelf.material, 'h', tone)),
        ...part('top', materialSkin(style.frame.material, 'h', tone)),
        ...part('side', materialSkin(style.frame.material, 'v', tone)),
        ...part('back', materialSkin(style.back.material, 'v', tone)),
        ...part('floor', floor.material ? materialSkin(floor.material, 'h', null) : toSkin('transparent', [])),
        '--baseboard-color': floor.baseboard ?? 'transparent',
        '--floor-h': compact ? '0.5rem' : 'clamp(1.25rem, 5vw, 2.75rem)',
        '--frame-w': compact ? `${0.28 * frameT}rem` : `clamp(${0.45 * frameT}rem, ${1.8 * frameT}vw, ${1 * frameT}rem)`,
        '--plank-h': compact ? `${0.26 * shelfT}rem` : `clamp(${0.5 * shelfT}rem, ${1.5 * shelfT}vw, ${0.85 * shelfT}rem)`,
    };
};

const floorOption = (name, material, baseboard = null) => ({ name, value: { material, baseboard } });

export const FLOORS = {
    none: floorOption('Sin piso', null),
    light: floorOption('Madera clara', wood(78, 0.72, 0.08, 1), '#f4f1ea'),
    dark: floorOption('Madera oscura', wood(50, 0.42, 0.07, 1.2), '#f4f1ea'),
    concrete: floorOption('Concreto', { kind: 'concrete-floor' }),
    'concrete-light': floorOption('Concreto claro', { kind: 'concrete-floor', color: '#b9b6b0' }),
    'concrete-dark': floorOption('Concreto grafito', { kind: 'concrete-floor', color: '#5d5b58' }),
    'microcement-light': floorOption('Microcemento claro', { kind: 'microcement', color: '#d6d1c8' }, '#efece6'),
    'microcement-warm': floorOption('Microcemento arena', { kind: 'microcement', color: '#c4b8a4' }, '#efece6'),
    'microcement-dark': floorOption('Microcemento oscuro', { kind: 'microcement', color: '#6e6a65' }),
    'tile-white': floorOption('Azulejo blanco', { kind: 'tile', color: '#f1efea', grout: 'rgb(0 0 0 / 0.16)' }),
    'tile-terracotta': floorOption('Azulejo terracota', { kind: 'tile', color: '#b5603f', grout: 'rgb(0 0 0 / 0.28)' }, '#f4f1ea'),
    'tile-blue': floorOption('Azulejo azul', { kind: 'tile', color: '#3f6f8a', grout: 'rgb(255 255 255 / 0.4)' }),
    'tile-checker': floorOption('Azulejo ajedrez', { kind: 'tile', pattern: 'checker', color: '#f1efea', color2: '#2b2a29', grout: 'rgb(0 0 0 / 0.2)' }),
};

// Key-order independent: Postgres jsonb reorders object keys, so a saved floor never stringifies like the preset it came from.
const canonical = value => (value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value);
const sameMaterial = (a, b) => JSON.stringify(canonical(a ?? null)) === JSON.stringify(canonical(b ?? null));

export const floorId = floor => {
    if (!floor?.material) return 'none';
    const found = Object.entries(FLOORS).find(([, item]) => sameMaterial(item.value.material, floor.material));
    if (found) return found[0];
    if (floor.material.kind === 'concrete-floor') return 'concrete';
    // Tiles / microcement with a custom value: the closest preset of the same kind (same color first).
    const sameKind = Object.entries(FLOORS).filter(([, item]) => item.value.material?.kind === floor.material.kind);
    if (sameKind.length) return (sameKind.find(([, item]) => item.value.material.color === floor.material.color) ?? sameKind[0])[0];
    return (floor.material.lightness ?? 0.7) > 0.55 ? 'light' : 'dark';
};

export const hasWood = style => [style.frame.material, style.shelf.material, style.back.material].some(material => material.kind === 'wood');
