// Quick public lookups the AI review uses as evidence before falling back on its own knowledge.
// Google Books (keyless, CORS-enabled) and Open Library, both by ISBN. Each fails in isolation.
const TIMEOUT_MS = 8000;

const getJson = async url => {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(response.statusText);
    return response.json();
};

const lookupGoogleBooks = async isbn => {
    const data = await getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&maxResults=1`);
    const info = data.items?.[0]?.volumeInfo;
    if (!info) return null;
    return {
        source: 'Google Books',
        title: info.title,
        authors: info.authors,
        publisher: info.publisher,
        publishedDate: info.publishedDate,
        pageCount: info.pageCount,
        language: info.language,
        averageRating: info.averageRating,
        ratingsCount: info.ratingsCount,
        description: info.description?.slice(0, 700),
    };
};

const lookupOpenLibrary = async isbn => {
    const edition = await getJson(`${import.meta.env.VITE_OPENLIBRARY_URL || 'https://openlibrary.org'}/isbn/${isbn}.json`);
    return {
        source: 'Open Library',
        title: edition.title,
        publisher: edition.publishers?.[0],
        publishedDate: edition.publish_date,
        pageCount: edition.number_of_pages,
        language: edition.languages?.[0]?.key?.split('/').pop(),
        physicalFormat: edition.physical_format,
        translatedFrom: edition.translated_from?.map(item => item.key?.split('/').pop()),
        translationOf: edition.translation_of,
        editionName: edition.edition_name,
    };
};

export const lookupBookSources = async book => {
    const isbn = book.isbn13 || book.isbn10;
    if (!isbn) return [];
    const results = await Promise.allSettled([lookupGoogleBooks(isbn), lookupOpenLibrary(isbn)]);
    return results.filter(result => result.status === 'fulfilled' && result.value).map(result => result.value);
};
