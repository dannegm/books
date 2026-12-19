import { bookwormsCoverExists } from '@/helpers/book-cover';
import { findBookwormsCandidates, getBookwormsBook, shortenQuery } from '@/services/bookworms';

const myQuery = ({ queryKey, queryFn, ...options }) => ({ queryKey, queryFn, ...options });

// Catalog search by (shortened) title. Cached for the session: repeating a search is instant.
export const bookwormsSearchQuery = (title, options) =>
    myQuery({
        queryKey: ['bookworms', 'search', shortenQuery(title)],
        queryFn: () => findBookwormsCandidates(title),
        staleTime: Infinity,
        retry: 1,
        ...options,
    });

// One catalog book (series, filename...). The search results do not carry the series, so each row asks for it.
export const bookwormsBookQuery = (libid, options) =>
    myQuery({
        queryKey: ['bookworms', 'book', String(libid)],
        queryFn: () => getBookwormsBook(libid),
        staleTime: Infinity,
        retry: 1,
        ...options,
    });

// Whether bookworms really has the cover image (its sprite sheet loads). Cached, so each cover is checked once.
export const bookwormsCoverQuery = (coverId, options) =>
    myQuery({
        queryKey: ['bookworms', 'cover', String(coverId)],
        queryFn: () => bookwormsCoverExists(coverId),
        // A found cover stays found; a miss (service down, network blip) is checked again after a short while.
        staleTime: query => (query.state.data === true ? Infinity : 30_000),
        ...options,
    });
