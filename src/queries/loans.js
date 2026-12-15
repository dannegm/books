import { supabase } from '@/services/supabase';

export const bookLoansQuery = (bookId, opts) => ({
    queryKey: ['book-loans', bookId],
    queryFn: async () => {
        const { data, error } = await supabase().from('book_loans').select('*').eq('book_id', bookId).order('lent_at', { ascending: false });
        if (error) throw error;
        return data;
    },
    enabled: !!bookId,
    ...opts,
});

// All open loans of a workspace (settings/lent overview).
export const openLoansQuery = (workspaceId, opts) => ({
    queryKey: ['open-loans', workspaceId],
    queryFn: async () => {
        const { data, error } = await supabase()
            .from('book_loans')
            .select('*, books!inner(id, title, workspace_id)')
            .eq('books.workspace_id', workspaceId)
            .is('returned_at', null);
        if (error) throw error;
        return data;
    },
    enabled: !!workspaceId,
    ...opts,
});

// An open loan implies books.status = 'lent' — synced in the same mutation.
export const lendBookMutation = () => ({
    mutationFn: async ({ bookId, borrower, dueAt, notes }) => {
        const client = supabase();
        const { error } = await client
            .from('book_loans')
            .insert({ book_id: bookId, borrower: borrower.trim(), due_at: dueAt || null, notes: notes?.trim() || null });
        if (error) throw error;
        const { error: statusError } = await client.from('books').update({ status: 'lent' }).eq('id', bookId);
        if (statusError) throw statusError;
    },
});

export const returnBookMutation = () => ({
    mutationFn: async ({ bookId, loanId }) => {
        const client = supabase();
        const { error } = await client.from('book_loans').update({ returned_at: new Date().toISOString().slice(0, 10) }).eq('id', loanId);
        if (error) throw error;
        const { error: statusError } = await client.from('books').update({ status: 'owned' }).eq('id', bookId);
        if (statusError) throw statusError;
    },
});
