import { normalizeText } from '@/helpers/strings';

const STOP = new Set(['the', 'a', 'an', 'el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'y', 'and', 'of', 'en']);

const tokens = text =>
    normalizeText(String(text ?? ''))
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 1 && !STOP.has(word));

const surnames = authors => (authors ?? []).map(name => tokens(name).at(-1)).filter(Boolean);

// How alike two titles are (0–1): shared words over all words, boosted when one title contains the other and
// when they share an author surname.
export const titleSimilarity = (a, b) => {
    const left = new Set(tokens(a?.title));
    const right = new Set(tokens(b?.title));
    if (left.size === 0 || right.size === 0) return 0;
    const shared = [...left].filter(word => right.has(word)).length;
    let score = shared / new Set([...left, ...right]).size;
    if (shared === Math.min(left.size, right.size)) score = Math.max(score, 0.6);
    const mine = new Set(surnames(a?.authors));
    if (surnames(b?.authors).some(surname => mine.has(surname))) score += 0.2;
    return Math.min(1, score);
};

// Books of the library that could be the scanned one: same ISBN first, then similar titles (best first).
export const findLibraryMatches = (books, { isbn13, meta }) => {
    const exact = books.filter(book => book.isbn13 === isbn13);
    const exactIds = new Set(exact.map(book => book.id));
    const similar = meta?.title
        ? books
              .filter(book => !exactIds.has(book.id))
              .map(book => ({ book, score: titleSimilarity(meta, book) }))
              .filter(item => item.score >= 0.5)
              .sort((a, b) => b.score - a.score)
              .slice(0, 6)
              .map(item => item.book)
        : [];
    return { exact, similar };
};

// An existing book enriched with what Open Library knows: only empty fields get filled, nothing is overwritten.
export const mergeScanned = (book, meta, isbn13) => {
    const fill = (current, next) => (current == null || current === '' || (Array.isArray(current) && current.length === 0) ? (next ?? current) : current);
    return {
        ...book,
        isbn13: book.isbn13 ?? isbn13,
        subtitle: fill(book.subtitle, meta?.subtitle),
        authors: fill(book.authors, meta?.authors),
        publisher: fill(book.publisher, meta?.publisher),
        published_year: fill(book.published_year, meta?.published_year),
        pages: fill(book.pages, meta?.pages),
        language: fill(book.language, meta?.language),
        description: fill(book.description, meta?.description),
        series_name: fill(book.series_name, meta?.series_name),
        openlibrary_key: fill(book.openlibrary_key, meta?.openlibrary_key),
    };
};
