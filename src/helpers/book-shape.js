// Physical shape and size of a book. Covers are drawn at their real proportion inside the
// standard 2:3 cell (see BookCover); size scales books relative to each other on shelves.

export const DEFAULT_ASPECT = 2 / 3;

export const SHAPES = {
    portrait: { name: 'Vertical', aspect: 2 / 3 },
    landscape: { name: 'Horizontal', aspect: 4 / 3 },
    square: { name: 'Cuadrado', aspect: 1 },
    free: { name: 'Libre', aspect: null },
};

export const SIZE_CLASSES = {
    pocket: { name: 'Bolsillo', scale: 0.82 },
    standard: { name: 'Estándar', scale: 1 },
    large: { name: 'Grande', scale: 1.15 },
    xlarge: { name: 'Gran formato', scale: 1.3 },
};

const REFERENCE_HEIGHT_MM = 230;

export const getBookAspect = book => book?.cover_aspect ?? DEFAULT_ASPECT;
export const isStandardAspect = aspect => Math.abs(aspect - DEFAULT_ASPECT) < 0.01;

export const shapeFromAspect = aspect => {
    if (Math.abs(aspect - DEFAULT_ASPECT) < 0.08) return 'portrait';
    if (aspect > 1.12) return 'landscape';
    if (aspect > 0.9) return 'square';
    return aspect < 0.58 || aspect > 0.75 ? 'free' : 'portrait';
};

// Real height in mm when known, otherwise the size class.
export const getBookScale = book => {
    if (book?.height_mm) return Math.min(1.6, Math.max(0.6, book.height_mm / REFERENCE_HEIGHT_MM));
    return SIZE_CLASSES[book?.size_class]?.scale ?? 1;
};
