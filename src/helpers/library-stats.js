import { SIZE_CLASSES } from '@/helpers/book-shape';
import { keyCase } from '@/helpers/strings';
import { normalizeLanguage } from '@/helpers/languages';
import { TRAITS_BY_ID } from '@/constants/book-traits';

const qty = book => book.quantity ?? 1;
const count = (map, key, by = 1) => map.set(key, (map.get(key) ?? 0) + by);
const sorted = map => [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
const average = values => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);
const year = date => (date ? Number(String(date).slice(0, 4)) : null);

const duplicateKey = book => {
    const isbn = book.isbn13 || book.isbn10;
    return isbn ? `isbn:${isbn}` : `t:${keyCase(book.title)}|${keyCase(book.authors?.[0] ?? '')}|v:${book.series_index ?? ''}`;
};

// Everything the stats page shows, computed in one pass over the library.
// "Mine" = owned or lent (wishlist / sold / lost are counted apart).
export const computeLibraryStats = ({ books, shelves, stands, tags, publishers, translators, authors, seriesList, readingByBook, publishersById, translatorsById, shelvesById, standsById, tagsById }) => {
    const mine = books.filter(book => book.status === 'owned' || book.status === 'lent');
    const copies = mine.reduce((sum, book) => sum + qty(book), 0);
    const thisYear = new Date().getFullYear();

    // Repeated: same ISBN or same title + first author + volume, or quantity > 1.
    const groups = new Map();
    mine.forEach(book => groups.set(duplicateKey(book), [...(groups.get(duplicateKey(book)) ?? []), book]));
    const repeated = [...groups.values()]
        .map(group => ({ books: group, copies: group.reduce((sum, book) => sum + qty(book), 0) }))
        .filter(group => group.copies > 1)
        .sort((a, b) => b.copies - a.copies);

    const tally = pick => {
        const map = new Map();
        mine.forEach(book => {
            const keys = [].concat(pick(book) ?? []).filter(Boolean);
            keys.forEach(key => count(map, key, qty(book)));
        });
        return sorted(map);
    };

    const formats = tally(book => book.format?.trim() || 'Sin formato');
    const languages = tally(book => normalizeLanguage(book.language) || 'Sin idioma');
    const conditions = tally(book => book.condition?.trim() || 'Sin estado');
    const sizes = tally(book => SIZE_CLASSES[book.size_class]?.name ?? book.size_class);
    const authorsTally = tally(book => book.authors);
    const publishersTally = tally(book => publishersById.get(book.publisher_id)?.name ?? book.publisher);
    const translatorsTally = tally(book => (book.book_translators ?? []).map(link => translatorsById.get(link.translator_id)?.name));
    const tagsTally = tally(book => (book.book_tags ?? []).map(link => tagsById.get(link.tag_id)?.name));
    const originalLanguages = tally(book => normalizeLanguage(book.original_language));

    // Series: completeness against series.total_volumes when known.
    const seriesBooks = new Map();
    mine.forEach(book => book.series_name && seriesBooks.set(keyCase(book.series_name), [...(seriesBooks.get(keyCase(book.series_name)) ?? []), book]));
    const seriesRows = [...seriesBooks.entries()].map(([key, list]) => {
        const entry = seriesList.find(item => keyCase(item.name) === key);
        const owned = new Set(list.map(book => (book.series_index != null ? Number(book.series_index) : book.id))).size;
        const total = entry?.total_volumes ?? null;
        return { key, name: entry?.name ?? list[0].series_name, owned, total, missing: total ? Math.max(0, total - owned) : null };
    });
    const incompleteSeries = seriesRows.filter(row => row.missing > 0).sort((a, b) => b.missing - a.missing);
    const completeSeries = seriesRows.filter(row => row.total && row.missing === 0);

    // Time: acquisition by year, publication by decade.
    const acquired = new Map();
    mine.forEach(book => book.acquired_at && count(acquired, year(book.acquired_at), qty(book)));
    const decades = new Map();
    mine.forEach(book => book.published_year && count(decades, `${Math.floor(book.published_year / 10) * 10}s`, qty(book)));
    const byYear = [...acquired.entries()].sort((a, b) => a[0] - b[0]);
    const byDecade = [...decades.entries()].sort((a, b) => a[0].localeCompare(b[0]));

    // Reading (per user).
    const readings = mine.map(book => ({ book, reading: readingByBook.get(book.id) })).filter(row => row.reading);
    const statusCount = status => readings.filter(row => row.reading.status === status).length;
    const finished = readings.filter(row => row.reading.status === 'read');
    const finishedByYear = new Map();
    finished.forEach(row => row.reading.finished_at && count(finishedByYear, year(row.reading.finished_at)));
    const ratingValues = readings.map(row => row.reading.rating).filter(Boolean);
    const ratingDistribution = [5, 4, 3, 2, 1].map(stars => [stars, ratingValues.filter(value => value === stars).length]);
    const days = finished
        .filter(row => row.reading.started_at && row.reading.finished_at)
        .map(row => (new Date(row.reading.finished_at) - new Date(row.reading.started_at)) / 86400000)
        .filter(value => value >= 0);
    const topRated = readings
        .filter(row => row.reading.rating === 5)
        .map(row => row.book)
        .slice(0, 5);

    // Location.
    const placed = mine.filter(book => book.shelf_id && shelvesById.has(book.shelf_id));
    const byStand = new Map();
    placed.forEach(book => count(byStand, standsById.get(shelvesById.get(book.shelf_id).stand_id)?.name ?? '—', qty(book)));
    const shelfLoad = shelves
        .map(shelf => ({ shelf, stand: standsById.get(shelf.stand_id), count: placed.filter(book => book.shelf_id === shelf.id).length }))
        .sort((a, b) => b.count - a.count);

    // Money.
    const priced = mine.filter(book => book.purchase_price != null && Number(book.purchase_price) > 0);
    const total = priced.reduce((sum, book) => sum + Number(book.purchase_price) * qty(book), 0);
    const valueByFormat = new Map();
    priced.forEach(book => count(valueByFormat, book.format?.trim() || 'Sin formato', Number(book.purchase_price) * qty(book)));
    const priciest = [...priced].sort((a, b) => Number(b.purchase_price) - Number(a.purchase_price)).slice(0, 5);

    // Extremes.
    const withPages = mine.filter(book => book.pages > 0);
    const longest = [...withPages].sort((a, b) => b.pages - a.pages).slice(0, 5);
    const shortest = [...withPages].sort((a, b) => a.pages - b.pages).slice(0, 5);
    const withYear = mine.filter(book => book.published_year);
    const oldest = [...withYear].sort((a, b) => a.published_year - b.published_year).slice(0, 5);
    const newest = [...withYear].sort((a, b) => b.published_year - a.published_year).slice(0, 5);
    const pagesTotal = withPages.reduce((sum, book) => sum + book.pages * qty(book), 0);

    // Data quality: what is left to fill in.
    const quality = [
        { label: 'Sin portada', books: mine.filter(book => book.cover_source === 'none') },
        { label: 'Sin ISBN', books: mine.filter(book => !book.isbn13 && !book.isbn10) },
        { label: 'Sin autor', books: mine.filter(book => !(book.authors?.length > 0)) },
        { label: 'Sin editorial', books: mine.filter(book => !book.publisher_id && !book.publisher) },
        { label: 'Sin formato', books: mine.filter(book => !book.format) },
        { label: 'Sin páginas', books: mine.filter(book => !book.pages) },
        { label: 'Sin ubicar', books: mine.filter(book => !book.shelf_id) },
        { label: 'Sin etiquetas', books: mine.filter(book => !(book.book_tags?.length > 0)) },
        { label: 'Portada generada con IA', books: mine.filter(book => book.cover_treatment === 'ai') },
    ];
    const filled = mine.length ? 1 - quality.slice(0, 6).reduce((sum, row) => sum + row.books.length, 0) / (mine.length * 6) : 0;


    // Linkable rows ({ label, value, to, params }) for the ranked charts.
    const idByName = list => new Map(list.map(item => [item.name, item.id]));
    const publisherIds = idByName(publishers);
    const translatorIds = idByName(translators);
    const tagIds = idByName(tags);
    const linked = (rows, link) => rows.map(([label, value]) => ({ label, value, ...(link?.(label) ?? {}) }));
    const authorRows = linked(authorsTally, label => ({ to: '/author/$key', params: { key: keyCase(label) } }));
    const publisherRows = linked(publishersTally, label => publisherIds.has(label) && { to: '/publisher/$id', params: { id: publisherIds.get(label) } });
    const translatorRows = linked(translatorsTally, label => translatorIds.has(label) && { to: '/translator/$id', params: { id: translatorIds.get(label) } });
    const tagRows = linked(tagsTally, label => tagIds.has(label) && { to: '/tag/$id', params: { id: tagIds.get(label) } });

    // Traits of the physical copies.
    const traitsTally = tally(book => (book.traits ?? []).map(id => TRAITS_BY_ID.get(id)?.label));

    // Publication year (column chart) and acquisition by month (last 24 months, gaps filled with 0).
    const published = new Map();
    mine.forEach(book => book.published_year && count(published, Number(book.published_year), qty(book)));
    const byPublishedYear = [...published.entries()].sort((a, b) => a[0] - b[0]);
    const monthly = new Map();
    mine.forEach(book => book.acquired_at && count(monthly, String(book.acquired_at).slice(0, 7), qty(book)));
    const now = new Date();
    const byMonth = Array.from({ length: 24 }, (_, index) => {
        const date = new Date(now.getFullYear(), now.getMonth() - (23 - index), 1);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        return [key, monthly.get(key) ?? 0];
    });

    // Stands with their shelves, for the stacked "bookcase" chart.
    const countByShelf = new Map();
    placed.forEach(book => count(countByShelf, book.shelf_id, qty(book)));
    const standRows = stands
        .map(stand => {
            const rows = shelves
                .filter(shelf => shelf.stand_id === stand.id)
                .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
                .map(shelf => ({ id: shelf.id, name: shelf.name ?? 'Repisa', count: countByShelf.get(shelf.id) ?? 0 }));
            return { id: stand.id, name: stand.name, shelves: rows, total: rows.reduce((sum, row) => sum + row.count, 0) };
        })
        .sort((a, b) => b.total - a.total);

    // Estimated reading time for what is still unread (~40 pages per hour).
    const unreadIds = new Set(mine.filter(book => readingByBook.get(book.id)?.status !== 'read').map(book => book.id));
    const unreadPages = withPages.filter(book => unreadIds.has(book.id)).reduce((sum, book) => sum + book.pages * qty(book), 0);
    const seriesProgress = seriesRows.filter(row => row.total).map(row => ({ ...row, ratio: Math.min(1, row.owned / row.total) })).sort((a, b) => a.ratio - b.ratio || b.total - a.total);

    return {
        titles: mine.length,
        copies,
        wishlist: books.filter(book => book.status === 'wishlist').length,
        lent: books.filter(book => book.status === 'lent').length,
        sold: books.filter(book => book.status === 'sold').length,
        lost: books.filter(book => book.status === 'lost').length,
        authorCount: new Set(mine.flatMap(book => (book.authors ?? []).map(keyCase))).size,
        authorCatalog: authors.length,
        seriesCount: seriesBooks.size,
        seriesCatalog: seriesList.length,
        publisherCount: publishersTally.length,
        publisherCatalog: publishers.length,
        translatorCount: translatorsTally.length,
        translatorCatalog: translators.length,
        tagCount: tagsTally.length,
        repeated,
        extraCopies: repeated.reduce((sum, group) => sum + group.copies - 1, 0),
        formats,
        languages,
        originalLanguages,
        conditions,
        sizes,
        authorsTally,
        publishersTally,
        translatorsTally,
        tagsTally,
        seriesRows,
        incompleteSeries,
        completeSeries,
        singletons: authorsTally.filter(([, value]) => value === 1).length,
        byYear,
        byDecade,
        newThisYear: acquired.get(thisYear) ?? 0,
        reading: {
            read: statusCount('read'),
            reading: statusCount('reading'),
            want: statusCount('want'),
            dnf: statusCount('dnf'),
            unmarked: mine.length - readings.length,
            finishedByYear: [...finishedByYear.entries()].sort((a, b) => a[0] - b[0]),
            average: average(ratingValues),
            ratingDistribution,
            ratedCount: ratingValues.length,
            avgDays: average(days),
            pagesRead: finished.reduce((sum, row) => sum + (row.book.pages ?? 0), 0),
            translationAverage: average(readings.map(row => row.reading.translation_rating).filter(Boolean)),
            editionAverage: average(readings.map(row => row.reading.edition_rating).filter(Boolean)),
            topRated,
            tbr: mine.length - finished.length,
        },
        location: { placed: placed.length, unplaced: mine.length - placed.length, byStand: sorted(byStand), shelfLoad, stands: stands.length, shelves: shelves.length },
        money: { total, average: priced.length ? total / priced.length : null, pricedCount: priced.length, valueByFormat: sorted(valueByFormat), priciest },
        pages: { total: pagesTotal, average: withPages.length ? pagesTotal / withPages.reduce((sum, book) => sum + qty(book), 0) : null, longest, shortest },
        years: { oldest, newest },
        quality,
        completeness: filled,
        tagCatalog: tags.length,
        authorRows,
        publisherRows,
        translatorRows,
        tagRows,
        traitsTally,
        byPublishedYear,
        byMonth,
        standRows,
        seriesProgress,
        unreadPages,
        readingHours: unreadPages / 40,
    };
};
