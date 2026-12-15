import { normalizeLanguage } from '@/helpers/languages';
import { keyCase } from '@/helpers/strings';
import { checkPixel } from '@/helpers/image';
import { AVATAR_PLACEHOLDER } from '@/helpers/constants';

const BASE_URL = import.meta.env.VITE_OPENLIBRARY_URL || 'https://openlibrary.org';
const COVERS_URL = 'https://covers.openlibrary.org';
const TIMEOUT_MS = 8000;

const fetchJson = async (url, signal) => {
    const res = await fetch(url, { signal: signal ?? AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(res.statusText);
    return res.json();
};

const authorName = async key => {
    try {
        const data = await fetchJson(`${BASE_URL}${key}.json`);
        return data.name;
    } catch {
        return null;
    }
};

// Normalizes an Open Library edition (by ISBN) into the shape the review sheet expects.
export const lookupIsbn = async isbn13 => {
    const edition = await fetchJson(`${BASE_URL}/isbn/${isbn13}.json`);
    const authorKeys = (edition.authors ?? []).map(author => author.key);
    const authors = (await Promise.all(authorKeys.map(authorName))).filter(Boolean);

    let work = null;
    const workKey = edition.works?.[0]?.key;
    if (workKey) work = await fetchJson(`${BASE_URL}${workKey}.json`).catch(() => null);

    const description = typeof work?.description === 'string' ? work.description : work?.description?.value;
    const year = String(edition.publish_date ?? '').match(/\d{4}/)?.[0];

    return {
        title: edition.title ?? null,
        subtitle: edition.subtitle ?? null,
        authors,
        publisher: edition.publishers?.[0] ?? null,
        published_year: year ? Number(year) : null,
        pages: edition.number_of_pages ?? null,
        language: normalizeLanguage(edition.languages?.[0]?.key?.split('/').pop()),
        description: description ?? null,
        openlibrary_key: workKey ?? edition.key ?? null,
        cover_id: edition.covers?.[0] ?? null,
        series_name: edition.series?.[0] ?? null,
        subjects: [...(work?.subjects ?? [])].slice(0, 12),
    };
};

export const getAuthorPicture = async name => {
    const fallback = `${AVATAR_PLACEHOLDER}?username=${keyCase(name)}`;
    try {
        const data = await fetchJson(`${BASE_URL}/search/authors.json?q=${encodeURIComponent(name)}`);
        const key = data?.docs?.[0]?.key;
        if (!key) return { url: fallback, key: null };
        const imageUrl = `${COVERS_URL}/a/olid/${key}-L.jpg`;
        const isPixel = await checkPixel(imageUrl);
        return { url: isPixel ? fallback : imageUrl, key };
    } catch {
        return { url: fallback, key: null };
    }
};

// Free-text cover search (title / author, or an ISBN). Only editions with a cover are returned;
// `ref` is what books.cover_ref stores for source 'openlibrary' ("id/<cover_i>").
export const searchOpenLibraryCovers = async query => {
    const text = String(query ?? '').trim();
    if (!text) return [];
    const digits = text.replace(/[^0-9Xx]/g, '');
    const q = /^(\d{10}|\d{13})$/.test(digits) || /^\d{9}[0-9Xx]$/.test(digits) ? `isbn:${digits}` : text;
    const data = await fetchJson(`${BASE_URL}/search.json?q=${encodeURIComponent(q)}&fields=key,title,author_name,first_publish_year,cover_i&limit=36`);
    const seen = new Set();
    return (data.docs ?? [])
        .filter(doc => doc.cover_i && !seen.has(doc.cover_i) && seen.add(doc.cover_i))
        .map(doc => ({ ref: `id/${doc.cover_i}`, title: doc.title, author: doc.author_name?.[0] ?? null, year: doc.first_publish_year ?? null }));
};
