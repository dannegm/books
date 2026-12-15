import { supabase } from '@/services/supabase';

// Every like/dislike in the workspace with the voter's profile: one source for the deck's
// "who liked it" avatars and the per-book counts.
export const bookRatingsQuery = (workspaceId, opts = {}) => ({
    queryKey: ['book-ratings', workspaceId],
    queryFn: async () => {
        const { data, error } = await supabase()
            .from('book_ratings')
            .select('*, profiles(uuid, name, avatar_seed, gender, color)')
            .eq('workspace_id', workspaceId);
        if (error) throw error;
        return data;
    },
    enabled: !!workspaceId,
    ...opts,
});

// Upsert (re-swipe updates the vote) or, with liked = null, remove it (undo).
export const rateBookMutation = () => ({
    mutationFn: async ({ workspaceId, bookId, profileId, liked }) => {
        const client = supabase();
        if (liked === null) {
            const { error } = await client.from('book_ratings').delete().eq('book_id', bookId).eq('profile_id', profileId);
            if (error) throw error;
            return;
        }
        const { error } = await client
            .from('book_ratings')
            .upsert({ workspace_id: workspaceId, book_id: bookId, profile_id: profileId, liked, updated_at: new Date().toISOString() }, { onConflict: 'book_id,profile_id' });
        if (error) throw error;
    },
});
