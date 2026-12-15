import { supabase } from '@/services/supabase';

export const authorCacheQuery = (workspaceId, opts) => ({
    queryKey: ['author-cache', workspaceId],
    queryFn: async () => {
        const { data, error } = await supabase().from('author_cache').select('*').eq('workspace_id', workspaceId);
        if (error) throw error;
        return data;
    },
    enabled: !!workspaceId,
    staleTime: Infinity,
    ...opts,
});

export const saveAuthorPicture = async ({ workspaceId, nameKey, pictureUrl, openlibraryKey }) => {
    await supabase()
        .from('author_cache')
        .upsert(
            { workspace_id: workspaceId, name_key: nameKey, picture_url: pictureUrl, openlibrary_key: openlibraryKey, fetched_at: new Date().toISOString() },
            { onConflict: 'workspace_id,name_key' },
        );
};
