import { nanoid } from 'nanoid';
import { supabase } from '@/services/supabase';

export const createInviteMutation = () => ({
    mutationFn: async ({ workspaceId, userId, maxUses = 1 }) => {
        const token = nanoid(24);
        const { error } = await supabase()
            .from('workspace_invites')
            .insert({ workspace_id: workspaceId, token, max_uses: maxUses, invited_by: userId });
        if (error) throw error;
        return token;
    },
});

export const renameWorkspaceMutation = () => ({
    mutationFn: async ({ id, name }) => {
        const { error } = await supabase().from('workspaces').update({ name, updated_at: new Date().toISOString() }).eq('id', id);
        if (error) throw error;
    },
});

export const getInviteByToken = async token => {
    const { data, error } = await supabase().rpc('get_invite_by_token', { p_token: token });
    if (error) throw error;
    return data?.[0] ?? null;
};

export const claimInvite = async token => {
    const { data, error } = await supabase().rpc('claim_workspace_invite', { p_token: token });
    if (error) throw error;
    return data?.[0]?.workspace_id ?? null;
};
