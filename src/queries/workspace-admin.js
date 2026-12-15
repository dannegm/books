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

// Admin overview: head counts per table + the latest users/libraries. Every table has a
// requesting_user_is_admin() policy, so the super admin's session reads all of it.
const headCount = async (table, filter) => {
    let query = supabase().from(table).select('*', { count: 'exact', head: true });
    if (filter) query = filter(query);
    const { count, error } = await query;
    if (error) throw error;
    return count ?? 0;
};

export const adminOverviewQuery = (opts = {}) => ({
    queryKey: ['admin-overview'],
    queryFn: async () => {
        const client = supabase();
        const [users, workspaces, books, stands, invites, recentUsers, recentWorkspaces] = await Promise.all([
            headCount('profiles'),
            headCount('workspaces'),
            headCount('books'),
            headCount('stands'),
            headCount('workspace_invites', query => query.gt('expires_at', new Date().toISOString())),
            client.from('profiles').select('uuid, name, email, avatar_seed, gender, color, is_super_admin, created_at').order('created_at', { ascending: false }).limit(5),
            client.from('workspaces').select('id, name, color, created_at, profiles!workspaces_owner_id_fkey(name), workspace_members(count)').order('created_at', { ascending: false }).limit(5),
        ]);
        if (recentUsers.error) throw recentUsers.error;
        if (recentWorkspaces.error) throw recentWorkspaces.error;
        return { counts: { users, workspaces, books, stands, invites }, recentUsers: recentUsers.data, recentWorkspaces: recentWorkspaces.data };
    },
    ...opts,
});
