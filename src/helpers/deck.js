// Fisher-Yates — `.sort(() => Math.random() - 0.5)` is a common shortcut but doesn't shuffle uniformly.
export const shuffle = list => {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
};

// Priority to whatever the current user hasn't rated yet, without excluding what's already rated:
// a fully rated library would otherwise leave the deck empty, and changing a vote wouldn't be possible.
export const buildDeckQueue = (books, ratedIds) => {
    const unrated = [];
    const rated = [];
    books.forEach(book => (ratedIds.has(book.id) ? rated : unrated).push(book));
    return [...shuffle(unrated), ...shuffle(rated)];
};

// Deck/shelf filter value: null = whole library | 'none' = sin ubicar | 'stand:ID' | 'shelf:ID'.
export const filterBooks = (books, filter, shelves) => {
    if (!filter) return books;
    if (filter === 'none') return books.filter(book => !book.shelf_id);
    const [kind, id] = filter.split(':');
    if (kind === 'shelf') return books.filter(book => book.shelf_id === id);
    const shelfIds = new Set(shelves.filter(shelf => shelf.stand_id === id).map(shelf => shelf.id));
    return books.filter(book => shelfIds.has(book.shelf_id));
};

export const describeFilter = (filter, standsById, shelvesById) => {
    if (!filter) return 'Toda la biblioteca';
    if (filter === 'none') return 'Sin ubicar';
    const [kind, id] = filter.split(':');
    if (kind === 'stand') return standsById.get(id)?.name ?? 'Librero';
    const shelf = shelvesById.get(id);
    return shelf ? `${standsById.get(shelf.stand_id)?.name ?? 'Librero'} · ${shelf.name || 'Repisa'}` : 'Repisa';
};
