import { lookupIsbn } from '@/services/openlibrary';
import { getCachedIsbn, setCachedIsbn } from '@/queries/isbn';

const TIMEOUT_MS = 8000;

const withTimeout = (promise, ms = TIMEOUT_MS) =>
    Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

// ISBN pipeline: isbn_cache -> Open Library, with per-source failure isolation and an 8 s timeout each.
// bookworms is NOT searched here (its catalog search is slow): it is linked on demand from the book's detail. The result always lands in the editable review sheet.
export const resolveIsbn = async ({ workspaceId, isbn13 }) => {
    const [cached, fresh] = await Promise.allSettled([
        withTimeout(getCachedIsbn({ workspaceId, isbn13 })),
        withTimeout(lookupIsbn(isbn13)),
    ]);

    const meta = fresh.status === 'fulfilled' ? fresh.value : cached.status === 'fulfilled' ? cached.value : null;
    if (fresh.status === 'fulfilled') setCachedIsbn({ workspaceId, isbn13, payload: fresh.value }).catch(() => {});

    const candidates = [];
    if (meta?.cover_id) candidates.push({ source: 'openlibrary', ref: `id/${meta.cover_id}` });
    else candidates.push({ source: 'openlibrary', ref: `isbn/${isbn13}` });

    return { meta, candidates };
};
