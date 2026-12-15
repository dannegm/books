import { supabase } from '@/services/supabase';

export const getCachedIsbn = async ({ workspaceId, isbn13 }) => {
    const { data } = await supabase().from('isbn_cache').select('payload').eq('workspace_id', workspaceId).eq('isbn13', isbn13).maybeSingle();
    return data?.payload ?? null;
};

export const setCachedIsbn = async ({ workspaceId, isbn13, payload }) => {
    await supabase()
        .from('isbn_cache')
        .upsert({ workspace_id: workspaceId, isbn13, payload, fetched_at: new Date().toISOString() }, { onConflict: 'workspace_id,isbn13' });
};
