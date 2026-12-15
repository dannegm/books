import { useQuery } from '@tanstack/react-query';
import { authorCacheQuery, saveAuthorPicture } from '@/queries/authors';
import { getAuthorPicture } from '@/services/openlibrary';
import { keyCase } from '@/helpers/strings';
import { useLibraryData } from '@/providers/library-provider';

const MAX_CONCURRENT = 4;
let active = 0;
const waiting = [];

// Lazy author photos, ~4 at a time, persisted in author_cache.
const limited = task =>
    new Promise((resolve, reject) => {
        const run = async () => {
            active += 1;
            try {
                resolve(await task());
            } catch (error) {
                reject(error);
            } finally {
                active -= 1;
                waiting.shift()?.();
            }
        };
        if (active < MAX_CONCURRENT) run();
        else waiting.push(run);
    });

export const useAuthorPicture = name => {
    const { workspaceId } = useLibraryData();
    const nameKey = keyCase(name);
    const cache = useQuery(authorCacheQuery(workspaceId));
    const cached = cache.data?.find(row => row.name_key === nameKey);

    const lookup = useQuery({
        queryKey: ['author-picture', workspaceId, nameKey],
        queryFn: () =>
            limited(async () => {
                const { url, key } = await getAuthorPicture(name);
                await saveAuthorPicture({ workspaceId, nameKey, pictureUrl: url, openlibraryKey: key });
                return url;
            }),
        enabled: !!workspaceId && cache.isSuccess && !cached && !!nameKey,
        staleTime: Infinity,
        retry: false,
    });

    return cached?.picture_url ?? lookup.data ?? null;
};
