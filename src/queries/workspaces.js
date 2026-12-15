import { nanoid } from 'nanoid';
import { supabase } from '@/services/supabase';
import { seedWorkspaceOptionLists } from '@/services/provision-account';

export const myWorkspacesQuery = (userId, opts) => ({
    queryKey: ['workspaces', userId],
    queryFn: async () => {
        const { data, error } = await supabase()
            .from('workspace_members')
            .select('workspaces(id, name, color, owner_id)')
            .eq('user_id', userId);
        if (error) throw error;
        return data.map(row => row.workspaces).filter(Boolean);
    },
    ...opts,
});

export const myProfileQuery = (userId, opts) => ({
    queryKey: ['profile', userId],
    queryFn: async () => {
        const { data, error } = await supabase()
            .from('profiles')
            .select('*')
            .eq('uuid', userId)
            .maybeSingle();
        if (error) throw error;
        return data;
    },
    ...opts,
});

export const updateFavoriteStatsMutation = () => ({
    mutationFn: async ({ userId, keys }) => {
        const { error } = await supabase().from('profiles').update({ favorite_stats: keys }).eq('uuid', userId);
        if (error) throw error;
    },
});

export const createWorkspaceMutation = (opts = {}) => ({
    mutationFn: async ({ name, userId, color }) => {
        const client = supabase();
        const id = nanoid(8);
        const { error } = await client.from('workspaces').insert({ id, name, owner_id: userId, ...(color ? { color } : {}) });
        if (error) throw error;
        // Owner is also a member, so membership is a single check everywhere.
        const { error: memberError } = await client
            .from('workspace_members')
            .insert({ workspace_id: id, user_id: userId });
        if (memberError) throw memberError;
        await seedWorkspaceOptionLists(client, id);
        return { id, name, color };
    },
    ...opts,
});

// Per-workspace counts for the overview cards (head counts: no rows travel).
export const workspaceStatsQuery = (workspaceIds = [], opts = {}) => ({
    queryKey: ['workspace-stats', workspaceIds],
    queryFn: async () => {
        const count = async (table, id) => {
            const { count: total, error } = await supabase().from(table).select('*', { count: 'exact', head: true }).eq('workspace_id', id);
            if (error) throw error;
            return total ?? 0;
        };
        const entries = await Promise.all(
            workspaceIds.map(async id => {
                const [books, stands, members] = await Promise.all([count('books', id), count('stands', id), count('workspace_members', id)]);
                return [id, { books, stands, members }];
            }),
        );
        return Object.fromEntries(entries);
    },
    enabled: workspaceIds.length > 0,
    ...opts,
});

export const workspaceQuery = (id, opts = {}) => ({
    queryKey: ['workspace', id],
    queryFn: async () => {
        const { data, error } = await supabase().from('workspaces').select('*').eq('id', id).single();
        if (error) throw error;
        return data;
    },
    enabled: !!id,
    ...opts,
});

export const updateWorkspaceMutation = (opts = {}) => ({
    mutationFn: async ({ id, name, color }) => {
        const { data, error } = await supabase()
            .from('workspaces')
            .update({ name, ...(color ? { color } : {}), updated_at: new Date().toISOString() })
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        return data;
    },
    ...opts,
});

// Owner (RLS "owner delete") or super admin. Cascades to everything that
// hangs off workspace_id.
export const deleteWorkspaceMutation = (opts = {}) => ({
    mutationFn: async id => {
        const { error } = await supabase().from('workspaces').delete().eq('id', id);
        if (error) throw error;
        return id;
    },
    ...opts,
});

// Admin-only composite queries (search + sort + page folded together).
export const ADMIN_PER_PAGE = 20;

const adminRange = page => {
    const from = (page - 1) * ADMIN_PER_PAGE;
    return [from, from + ADMIN_PER_PAGE - 1];
};

// Strip chars that would break PostgREST's `or()` filter syntax.
const sanitizeSearch = value => value.trim().replace(/[,()%*]/g, ' ');

export const adminWorkspacesQuery = ({ page, search, sortBy, sortDir }, opts = {}) => ({
    queryKey: ['admin-workspaces', page, search, sortBy, sortDir],
    queryFn: async () => {
        let query = supabase()
            .from('workspaces')
            .select('id, name, color, created_at, profiles!workspaces_owner_id_fkey(name), workspace_members(count)', { count: 'exact' });
        const q = sanitizeSearch(search);
        if (q) query = query.ilike('name', `%${q}%`);
        const { data, error, count } = await query.order(sortBy, { ascending: sortDir === 'asc' }).range(...adminRange(page));
        if (error) throw error;
        return { rows: data ?? [], total: count ?? 0 };
    },
    placeholderData: previous => previous,
    ...opts,
});

export const adminUsersQuery = ({ page, search, sortBy, sortDir }, opts = {}) => ({
    queryKey: ['admin-users', page, search, sortBy, sortDir],
    queryFn: async () => {
        let query = supabase()
            .from('profiles')
            .select('uuid, name, email, avatar_seed, gender, color, is_super_admin, created_at, workspace_members(count)', { count: 'exact' });
        const q = sanitizeSearch(search);
        if (q) query = query.or(`name.ilike.%${q}%,email.ilike.%${q}%`);
        const { data, error, count } = await query.order(sortBy, { ascending: sortDir === 'asc' }).range(...adminRange(page));
        if (error) throw error;
        return { rows: data ?? [], total: count ?? 0 };
    },
    placeholderData: previous => previous,
    ...opts,
});

export const setSuperAdminMutation = (opts = {}) => ({
    mutationFn: async ({ id, isSuperAdmin }) => {
        const { data, error } = await supabase().from('profiles').update({ is_super_admin: isSuperAdmin }).eq('uuid', id).select().single();
        if (error) throw error;
        return data;
    },
    ...opts,
});
