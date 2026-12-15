import { supabase } from '@/services/supabase';

// The signed-in user's own reading rows, keyed by book_id on the client.
export const myReadingQuery = (userId, opts) => ({
    queryKey: ['reading', userId],
    queryFn: async () => {
        const rows = [];
        for (let from = 0; ; from += 1000) {
            const { data, error } = await supabase()
                .from('book_reading')
                .select('*')
                .eq('user_id', userId)
                .range(from, from + 999);
            if (error) throw error;
            rows.push(...data);
            if (data.length < 1000) break;
        }
        return rows;
    },
    enabled: !!userId,
    ...opts,
});

// status null => remove the row (sin marcar). Dates are auto-filled on first transition.
export const setReadingMutation = () => ({
    mutationFn: async ({ bookId, userId, status, patch = {} }) => {
        const client = supabase();
        if (!status) {
            const { error } = await client.from('book_reading').delete().eq('book_id', bookId).eq('user_id', userId);
            if (error) throw error;
            return;
        }
        const today = new Date().toISOString().slice(0, 10);
        const dates = {};
        if (Object.keys(patch).length === 0) {
            if (status === 'reading') dates.started_at = today;
            if (status === 'read') dates.finished_at = today;
        }
        const { error } = await client
            .from('book_reading')
            .upsert(
                { book_id: bookId, user_id: userId, status, ...dates, ...patch, updated_at: new Date().toISOString() },
                { onConflict: 'book_id,user_id' },
            );
        if (error) throw error;
    },
});
