import { supabase } from '@/services/supabase';

// Own profile edit (name + identity). The read side is `myProfileQuery` in queries/workspaces.js
// (same ['profile', id] key), so setQueryData with the returned row refreshes the sidebar too.
// RLS blocks a regular user from touching is_super_admin; admins toggle it via setSuperAdminMutation.
export const updateProfileMutation = (opts = {}) => ({
    mutationFn: async ({ id, name, gender, avatarSeed, color }) => {
        const { data, error } = await supabase()
            .from('profiles')
            .update({ name, gender, avatar_seed: avatarSeed, color, updated_at: new Date().toISOString() })
            .eq('uuid', id)
            .select()
            .single();
        if (error) throw error;
        return data;
    },
    ...opts,
});
