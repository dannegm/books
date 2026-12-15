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

// Upsert (re-swipe updates the vote); returns the row so the deck's undo can delete exactly it.
export const rateBookMutation = (opts = {}) => ({
    mutationFn: async ({ workspaceId, bookId, profileId, liked }) => {
        const { data, error } = await supabase()
            .from('book_ratings')
            .upsert({ workspace_id: workspaceId, book_id: bookId, profile_id: profileId, liked, updated_at: new Date().toISOString() }, { onConflict: 'book_id,profile_id' })
            .select()
            .single();
        if (error) throw error;
        return data;
    },
    ...opts,
});

// Removes one vote entirely (undo, or "quitar calificación" in the history).
export const deleteBookRatingMutation = (opts = {}) => ({
    mutationFn: async id => {
        const { error } = await supabase().from('book_ratings').delete().eq('id', id);
        if (error) throw error;
        return id;
    },
    ...opts,
});

// The history dialog's danger zone: wipes every vote THIS user cast in the workspace (not other members').
export const deleteAllBookRatingsMutation = (opts = {}) => ({
    mutationFn: async ({ workspaceId, profileId }) => {
        const { error } = await supabase().from('book_ratings').delete().eq('workspace_id', workspaceId).eq('profile_id', profileId);
        if (error) throw error;
    },
    ...opts,
});
