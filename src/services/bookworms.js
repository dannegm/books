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

const authorNames = book => (book.authors ?? []).map(author => (typeof author === 'string' ? author : author?.name)).filter(Boolean);

const tokens = text => new Set(normalizeText(text).split(/[^a-z0-9]+/).filter(word => word.length > 1));

const jaccard = (a, b) => {
    const [setA, setB] = [tokens(a), tokens(b)];
    if (setA.size === 0 || setB.size === 0) return 0;
    const shared = [...setA].filter(word => setB.has(word)).length;
    return shared / (setA.size + setB.size - shared);
};

const surnameOf = name => normalizeText(name).split(/[^a-z]+/).filter(Boolean).at(-1);

// Conservative: high title similarity AND at least one matching author, else
// the candidates are offered for a manual pick — never an automatic weak link.
export const matchBookworms = async ({ title, authors = [] }) => {
    if (!isBookwormsEnabled() || !title) return { match: null, candidates: [] };
    const results = await searchBookworms(title); // title only: the server's fuzzy search returns nothing for "title + author" strings

    const scored = results.map(book => {
        const similarity = jaccard(title, book.title ?? '');
        const bookSurnames = authorNames(book).map(surnameOf);
        const authorMatch = authors.some(name => bookSurnames.includes(surnameOf(name)));
        return { book, similarity, authorMatch };
    });
    const best = scored.filter(item => item.similarity >= 0.8 && item.authorMatch).sort((a, b) => b.similarity - a.similarity)[0];
    return {
        match: best?.book ?? null,
        candidates: scored.sort((a, b) => b.similarity - a.similarity).slice(0, 5).map(item => item.book),
    };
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

export const getBookwormsSettings = async () => unwrap(await request('/settings'));
