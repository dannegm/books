// Stats a user can pin to the home page. `key` is what profiles.favorite_stats stores;
// formats are dynamic (`format:<name>`) because the format list is user-defined.
export const MAX_FAVORITE_STATS = 4;

const NUMBER = new Intl.NumberFormat('es-MX');
const DECIMAL = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
const MONEY = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const n = value => NUMBER.format(value ?? 0);

const CATALOG = [
    { key: 'titles', label: 'Libros', value: s => n(s.titles), hint: s => `${n(s.copies)} ejemplares` },
    { key: 'copies', label: 'Ejemplares', value: s => n(s.copies) },
    { key: 'authors', label: 'Autores', value: s => n(s.authorCount) },
    { key: 'series', label: 'Series', value: s => n(s.seriesCount), hint: s => `${n(s.completeSeries.length)} completas` },
    { key: 'repeated', label: 'Repetidos', value: s => n(s.repeated.length), hint: s => `${n(s.extraCopies)} de más` },
    { key: 'publishers', label: 'Editoriales', value: s => n(s.publisherCount) },
    { key: 'translators', label: 'Traductores', value: s => n(s.translatorCount) },
    { key: 'tags', label: 'Etiquetas', value: s => n(s.tagCount) },
    { key: 'read', label: 'Leídos', value: s => n(s.reading.read), hint: s => `${n(s.reading.tbr)} por leer` },
    { key: 'reading', label: 'Leyendo', value: s => n(s.reading.reading) },
    { key: 'tbr', label: 'Por leer', value: s => n(s.reading.tbr) },
    { key: 'avg_rating', label: 'Calificación promedio', value: s => (s.reading.average == null ? '—' : `${DECIMAL.format(s.reading.average)} ★`) },
    { key: 'pages_total', label: 'Páginas', value: s => n(s.pages.total) },
    { key: 'pages_read', label: 'Páginas leídas', value: s => n(s.reading.pagesRead) },
    { key: 'new_this_year', label: 'Adquiridos este año', value: s => n(s.newThisYear) },
    { key: 'money_total', label: 'Valor de compra', value: s => (s.money.total ? MONEY.format(s.money.total) : '—') },
    { key: 'missing_volumes', label: 'Tomos que faltan', value: s => n(s.incompleteSeries.reduce((sum, row) => sum + row.missing, 0)) },
    { key: 'unplaced', label: 'Sin ubicar', value: s => n(s.location.unplaced) },
    { key: 'no_cover', label: 'Sin portada', value: s => n(s.quality[0].books.length) },
    { key: 'wishlist', label: 'En deseos', value: s => n(s.wishlist) },
    { key: 'lent', label: 'Prestados', value: s => n(s.lent) },
    { key: 'completeness', label: 'Datos completos', value: s => `${Math.round(s.completeness * 100)} %` },
];

// Every pinnable stat for the current library (static ones + one per format in use).
export const listPinnableStats = stats => [
    ...CATALOG.map(({ key, label }) => ({ key, label })),
    ...stats.formats.filter(([name]) => name !== 'Sin formato').map(([name]) => ({ key: `format:${name}`, label: `Formato: ${name}` })),
];

// Resolve a stored key to { key, label, value, hint }, or null if it no longer applies.
export const resolveStat = (key, stats) => {
    if (key.startsWith('format:')) {
        const name = key.slice('format:'.length);
        const row = stats.formats.find(([label]) => label === name);
        return row ? { key, label: name, value: n(row[1]) } : null;
    }
    const entry = CATALOG.find(item => item.key === key);
    return entry ? { key, label: entry.label, value: entry.value(stats), hint: entry.hint?.(stats) } : null;
};
