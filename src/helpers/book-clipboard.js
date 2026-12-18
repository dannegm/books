// "Copiar valores" / "Pegar valores": a snapshot of what a book form holds, grouped so each group can be pasted
// (or not) into another book. Identity is never copied: title, series number, location, status and quantity belong to
// the book you paste into.

export const DATA_KEYS = ['isbn13', 'subtitle', 'authors', 'series_name', 'publisher', 'translators', 'edition', 'edition_year', 'original_title', 'original_language', 'published_year', 'language', 'pages', 'description', 'format', 'traits', 'boxset_name'];
export const COPY_KEYS = ['condition', 'purchase_price', 'acquired_at', 'notes'];
export const COVER_KEYS = ['cover_source', 'cover_ref', 'cover_r2_key', 'cover_crop', 'cover_treatment', 'cover_ai_model', 'cover_ai_reviewed', 'cover_original_r2_key'];

export const PASTE_GROUPS = [
    { id: 'data', label: 'Datos del libro', hint: 'ISBN, subtítulo, autores, serie, editorial, traductores, edición, idioma, páginas, descripción…', defaultOn: true },
    { id: 'cover', label: 'Portada', hint: 'Imagen, encuadre y diseño de portada', defaultOn: true },
    { id: 'shape', label: 'Formato y medidas', hint: 'Forma, proporción, tamaño y grosor', defaultOn: true },
    { id: 'spine', label: 'Lomo', hint: 'Diseño, colores y tipografía del lomo', defaultOn: true },
    { id: 'tags', label: 'Etiquetas', hint: 'Las etiquetas del libro', defaultOn: true },
    { id: 'copy', label: 'Mi ejemplar', hint: 'Estado físico, precio, fecha de adquisición y notas', defaultOn: false },
];

const pick = (source, keys) => Object.fromEntries(keys.map(key => [key, source[key]]));

export const makeSnapshot = ({ form, cover, coverDesign, shape, spine, spineColor, spineAuto, tagIds }) => ({
    title: form.title,
    data: pick(form, DATA_KEYS),
    copy: pick(form, COPY_KEYS),
    cover: { ...pick(cover, COVER_KEYS), cover_design: coverDesign },
    shape: { ...shape },
    spine: { spine, spine_color: spineColor, spine_auto: spineAuto },
    tags: [...tagIds],
});
