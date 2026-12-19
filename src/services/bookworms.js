import { normalizeText } from '@/helpers/strings';

const BASE_URL = import.meta.env.VITE_BOOKWORMS_API_URL || 'https://endpoints.hckr.mx/bookworms';
const API_KEY = import.meta.env.VITE_BOOKWORMS_API_KEY;
const TIMEOUT_MS = 8000;
// The catalog search runs a fuzzy index on the server and takes 5-25 s, far above the other routes.
const SEARCH_TIMEOUT_MS = 45000;

// bookworms features only show up when the key is configured.
export const isBookwormsEnabled = () => Boolean(API_KEY);

const request = async (path, options = {}) => {
    const res = await fetch(`${BASE_URL}${path}`, {
        signal: AbortSignal.timeout(options.timeout ?? TIMEOUT_MS),
        ...options,
        headers: { 'x-dnn-apikey': API_KEY, ...options.headers },
    });
    if (!res.ok) throw new Error(res.statusText);
    return res;
};

const unwrap = async res => {
    const body = await res.json();
    if (body.error) throw new Error(body.error);
    return body.data ?? body;
};

export const searchBookworms = async query => {
    const res = await request(`/search/books?q=${encodeURIComponent(query)}&limit=10`, { timeout: SEARCH_TIMEOUT_MS });
    const body = await res.json();
    if (body.error) throw new Error(body.error);
    return body.data ?? [];
};

export const getBookwormsBook = async libid => unwrap(await request(`/book/${libid}`));

export const authorNames = book => (book.authors ?? []).map(author => (typeof author === 'string' ? author : author?.name)).filter(Boolean);

const tokens = text => new Set(normalizeText(text).split(/[^a-z0-9]+/).filter(word => word.length > 1));

const jaccard = (a, b) => {
    const [setA, setB] = [tokens(a), tokens(b)];
    if (setA.size === 0 || setB.size === 0) return 0;
    const shared = [...setA].filter(word => setB.has(word)).length;
    return shared / (setA.size + setB.size - shared);
};

const QUERY_MAX_CHARS = 30;

// The server runs a fuzzy index over the whole catalog and long patterns are what makes it slow, so the query is only
// the main title: no subtitle (":", dashes, parentheses) and capped at a word boundary. No author is sent either.
export const shortenQuery = (title = '') => {
    const main = String(title).split(/\s*[:(\[–—]\s*|\s+-\s+/)[0].trim();
    if (main.length <= QUERY_MAX_CHARS) return main;
    const cut = main.slice(0, QUERY_MAX_CHARS);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 8 ? cut.slice(0, lastSpace) : cut).trim();
};

// Catalog candidates for a title, best title match first. Results are not matched against authors: the user picks.
// bookworms ids (libid) are long numbers (e.g. 40022726): a query made only of 5+ digits is looked up as an id first.
const LIBID_PATTERN = /^\d{5,}$/;

export const findBookwormsCandidates = async title => {
    const query = shortenQuery(title);
    if (!isBookwormsEnabled() || !query) return [];
    if (LIBID_PATTERN.test(query)) {
        try {
            const book = await getBookwormsBook(query);
            if (book?.libid != null) return [book];
        } catch {
            // not an id after all (or it does not exist): fall back to the title search below
        }
    }
    const results = await searchBookworms(query);
    return results
        .map(book => ({ book, similarity: jaccard(title, book.title ?? '') }))
        .sort((a, b) => b.similarity - a.similarity)
        .map(item => item.book);
};

export const requestBookFile = async (filename, format = 'epub') => {
    await request(`/request?filename=${encodeURIComponent(filename)}&format=${format}`);
};

export const validateBookFile = async filename => {
    try {
        const data = await unwrap(await request(`/validate?filename=${encodeURIComponent(filename)}`));
        return data?.downloadUrl ?? true;
    } catch {
        return false;
    }
};

export const downloadBookFile = async filename => (await request(`/download?filename=${encodeURIComponent(filename)}`)).blob();

export const sendBookToKindle = async ({ filename, email }) =>
    (
        await request('/sendto-kindle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename, email }),
        })
    ).json();

// Public URL of the file (the reader streams it); only valid after the file was requested and validated.
export const getBookFileUrl = async filename => {
    try {
        return (await unwrap(await request(`/file?filename=${encodeURIComponent(filename)}`)))?.publicUrl ?? null;
    } catch {
        return null;
    }
};

export const getBookwormsSettings = async () => unwrap(await request('/settings'));
