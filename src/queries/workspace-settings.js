import { supabase } from '@/services/supabase';

// Key of the deck's default librero/repisa filter (value: null | 'none' | 'stand:ID' | 'shelf:ID').
export const DECK_FILTER_KEY = 'deckDefaultFilter';

// Per-workspace key/value store (`workspace_settings`). Key in use here:
// `collaborationSettings` = { allowMemberInvites, allowMemberRemove,
// allowMemberEditSettings }. An unset key is a normal state, hence
// `.maybeSingle()` and a null fallback.
export const workspaceSettingQuery = (workspaceId, key, opts = {}) => ({
    queryKey: ['workspace-setting', workspaceId, key],
    queryFn: async () => {
        const { data, error } = await supabase()
            .from('workspace_settings')
            .select('value')
            .eq('workspace_id', workspaceId)
            .eq('key', key)
            .maybeSingle();
        if (error) throw error;
        return data?.value ?? null;
    },
    enabled: !!workspaceId,
    ...opts,
});

export const setWorkspaceSettingMutation = (opts = {}) => ({
    mutationFn: async ({ workspaceId, key, value }) => {
        const { data, error } = await supabase()
            .from('workspace_settings')
            .upsert({ workspace_id: workspaceId, key, value, updated_at: new Date().toISOString() }, { onConflict: 'workspace_id,key' })
            .select()
            .single();
        if (error) throw error;
        return data;
    },
    ...opts,
});
