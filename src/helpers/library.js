import { normalizeText } from '@/helpers/strings';
import { keyCase } from '@/helpers/strings';
import { buildFuse, searchFuse } from '@/helpers/fuzzy-search';
import { stripIsbn } from '@/helpers/isbn';

const ARTICLES = /^(el|la|los|las|un|una|unos|unas|the|a|an|le|les|l'|der|die|das|il|lo)\s+/;
const SURNAME_PARTICLES = new Set(['de', 'del', 'la', 'las', 'los', 'van', 'von', 'der', 'da', 'di', 'le', 'y', 'bin']);

export const titleSortKey = title => normalizeText(title ?? '').trim().replace(ARTICLES, '');

export const letterOf = text => {
    const first = normalizeText(text ?? '').trim().replace(/[^a-z0-9]/, '').charAt(0);
    return /[a-z]/.test(first) ? first.toUpperCase() : '#';
};

export const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#'];

// "Cortázar, Julio" -> "Cortázar"; "Gabriel García Márquez" -> "García Márquez"
// (best-effort: keeps lowercase particles attached to the surname).
export const authorSurname = name => {
    const clean = (name ?? '').trim();
    if (clean.includes(',')) return clean.split(',')[0].trim();
    const words = clean.split(/\s+/);
    if (words.length <= 1) return clean;
    const surname = [words.at(-1)];
    for (let i = words.length - 2; i >= 1; i -= 1) {
        if (!SURNAME_PARTICLES.has(normalizeText(words[i]))) break;
        surname.unshift(words[i]);
    }
    return surname.join(' ');
};

export const authorSortKey = name => normalizeText(`${authorSurname(name)} ${name}`);

export const compareBy = (getKey, direction = 1) => (a, b) =>
    direction * getKey(a).localeCompare(getKey(b), 'es', { numeric: true });

export const sortBooksByTitle = books => [...books].sort(compareBy(book => titleSortKey(book.title)));

export const groupByLetter = (items, getText) => {
    const groups = new Map();
    items.forEach(item => {
        const letter = letterOf(getText(item));
        if (!groups.has(letter)) groups.set(letter, []);
        groups.get(letter).push(item);
    });
    return ALPHABET.filter(letter => groups.has(letter)).map(letter => ({ letter, items: groups.get(letter) }));
};

export const groupAuthors = books => {
    const map = new Map();
    books.forEach(book => {
        (book.authors ?? []).forEach(name => {
            const key = keyCase(name);
            if (!key) return;
            if (!map.has(key)) map.set(key, { key, name, books: [] });
            map.get(key).books.push(book);
        });
    });
    return [...map.values()].sort(compareBy(author => authorSortKey(author.name)));
};

export const groupSeries = books => {
    const map = new Map();
    const loose = [];
    books.forEach(book => {
        if (!book.series_name) return loose.push(book);
        const key = keyCase(book.series_name);
        if (!map.has(key)) map.set(key, { key, name: book.series_name, books: [] });
        map.get(key).books.push(book);
    });
    const series = [...map.values()].sort(compareBy(item => normalizeText(item.name)));
    series.forEach(item => item.books.sort((a, b) => (a.series_index ?? 999) - (b.series_index ?? 999)));
    return { series, loose };
};

export const groupTags = (books, tags) => {
    const byId = new Map(tags.map(tag => [tag.id, { ...tag, key: tag.id, books: [] }]));
    const loose = [];
    books.forEach(book => {
        const ids = (book.book_tags ?? []).map(row => row.tag_id).filter(id => byId.has(id));
        if (ids.length === 0) loose.push(book);
        ids.forEach(id => byId.get(id).books.push(book));
    });
    const list = [...byId.values()].filter(tag => tag.books.length > 0).sort(compareBy(tag => normalizeText(tag.name)));
    return { tags: list, loose };
};

// Search: weighted fuzzy (title > authors > series > tags > rest); a run of digits
// is treated as an exact ISBN match.
export const buildBookSearch = (books, tagsById) => {
    const fuse = buildFuse(
        books,
        [
            { name: 'title', weight: 5 },
            { name: 'authors', weight: 3 },
            { name: 'series_name', weight: 2 },
            { name: 'tags', get: item => (item.book_tags ?? []).map(row => tagsById.get(row.tag_id)?.name ?? ''), weight: 1.5 },
            { name: 'subtitle', weight: 1 },
            { name: 'publisher', weight: 1 },
            { name: 'contents', get: item => (item.book_contents ?? []).map(content => content.title), weight: 1 },
            { name: 'notes', weight: 0.5 },
        ],
    );
    return query => {
        const raw = (query ?? '').trim();
        if (!raw) return null;
        const digits = stripIsbn(raw);
        if (/^\d{6,}$/.test(raw.replace(/[\s-]/g, ''))) {
            return books.filter(book => [book.isbn13, book.isbn10].some(isbn => isbn && isbn.includes(digits)));
        }
        return searchFuse(fuse, raw);
    };
};

// Greedy row packing for spines (variable widths) inside a container width.
export const packRows = (items, getWidth, containerWidth, gap = 4) => {
    const rows = [];
    let row = [];
    let used = 0;
    items.forEach(item => {
        const width = getWidth(item);
        if (row.length > 0 && used + gap + width > containerWidth) {
            rows.push(row);
            row = [];
            used = 0;
        }
        used += (row.length > 0 ? gap : 0) + width;
        row.push(item);
    });
    if (row.length > 0) rows.push(row);
    return rows;
};

export const chunk = (items, size) => {
    const rows = [];
    for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
    return rows;
};

// shelf_order midpoint insertion. `siblings` = target shelf's books (sorted, without
// the moved ones). Returns [{ id, shelf_id, shelf_order }] — normally a single update;
// renormalizes the shelf when gaps get tiny.
export const planMove = ({ movedIds, siblings, index, shelfId }) => {
    let list = siblings.map(book => ({ id: book.id, shelf_order: book.shelf_order }));
    const updates = [];
    const prev = list[index - 1]?.shelf_order;
    const next = list[index]?.shelf_order;

    if (prev !== undefined && next !== undefined && Math.abs(next - prev) < 1e-6) {
        list = list.map((book, position) => ({ id: book.id, shelf_order: position + 1 }));
        list.forEach(book => updates.push({ id: book.id, shelf_id: shelfId, shelf_order: book.shelf_order }));
    }
    return [...updates, ...assignOrders(movedIds, shelfId, list[index - 1]?.shelf_order, list[index]?.shelf_order)];
};

const assignOrders = (ids, shelfId, prev, next) => {
    const count = ids.length;
    let start;
    let step;
    if (prev === undefined && next === undefined) [start, step] = [1, 1];
    else if (prev === undefined) [start, step] = [next - count, 1];
    else if (next === undefined) [start, step] = [prev + 1, 1];
    else [start, step] = [prev + (next - prev) / (count + 1), (next - prev) / (count + 1)];
    return ids.map((id, position) => ({ id, shelf_id: shelfId, shelf_order: start + position * step }));
};

export const endOrder = (books, shelfId) => {
    const orders = books.filter(book => book.shelf_id === shelfId).map(book => book.shelf_order);
    return orders.length === 0 ? 1 : Math.max(...orders) + 1;
};

export const sortByShelfOrder = books => [...books].sort((a, b) => a.shelf_order - b.shelf_order);
