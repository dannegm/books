import { lookupIsbn } from '@/services/openlibrary';
import { matchBookworms } from '@/services/bookworms';
import { getCachedIsbn, setCachedIsbn } from '@/queries/isbn';

const TIMEOUT_MS = 8000;

const withTimeout = promise =>
    Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS))]);

// ISBN pipeline: isbn_cache -> Open Library -> bookworms match, with per-source failure
// isolation and an 8 s timeout each. The result always lands in the editable review sheet.
export const resolveIsbn = async ({ workspaceId, isbn13 }) => {
    const [cached, fresh] = await Promise.allSettled([
        withTimeout(getCachedIsbn({ workspaceId, isbn13 })),
        withTimeout(lookupIsbn(isbn13)),
    ]);

    const meta = fresh.status === 'fulfilled' ? fresh.value : cached.status === 'fulfilled' ? cached.value : null;
    if (fresh.status === 'fulfilled') setCachedIsbn({ workspaceId, isbn13, payload: fresh.value }).catch(() => {});

    let bookworms = { match: null, candidates: [] };
    if (meta?.title) {
        try {
            bookworms = await withTimeout(matchBookworms({ title: meta.title, authors: meta.authors ?? [] }));
        } catch {
            // bookworms is optional; ignore its failures
        }
    }

    const candidates = [];
    if (bookworms.match?.cover_id != null) candidates.push({ source: 'bookworms', ref: String(bookworms.match.cover_id) });
    if (meta?.cover_id) candidates.push({ source: 'openlibrary', ref: `id/${meta.cover_id}` });
    else candidates.push({ source: 'openlibrary', ref: `isbn/${isbn13}` });

    return { meta, bookworms, candidates };
};
