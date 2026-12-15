import { supabase } from '@/services/supabase';

// Settings tiers in the DB (the other two live in the browser: env + localStorage via services/settings.js):
//   app_settings        global key/value, any signed-in user reads, only admins write
//   workspace_settings  see queries/workspace-settings.js
//   user_settings       per user, synced across devices (self access only)
// An unset key is a normal state, hence `.maybeSingle()` and a null fallback.

export const appSettingsListQuery = (opts = {}) => ({
    queryKey: ['app-settings'],
    queryFn: async () => {
        const { data, error } = await supabase().from('app_settings').select('key, value, updated_at').order('key');
        if (error) throw error;
        return data;
    },
    ...opts,
});

export const appSettingQuery = (key, opts = {}) => ({
    queryKey: ['app-setting', key],
    queryFn: async () => {
        const { data, error } = await supabase().from('app_settings').select('value').eq('key', key).maybeSingle();
        if (error) throw error;
        return data?.value ?? null;
    },
    enabled: !!key,
    ...opts,
});

export const setAppSettingMutation = (opts = {}) => ({
    mutationFn: async ({ key, value }) => {
        const { data, error } = await supabase()
            .from('app_settings')
            .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' })
            .select()
            .single();
        if (error) throw error;
        return data;
    },
    ...opts,
});

export const deleteAppSettingMutation = (opts = {}) => ({
    mutationFn: async key => {
        const { error } = await supabase().from('app_settings').delete().eq('key', key);
        if (error) throw error;
        return key;
    },
    ...opts,
});

export const userSettingQuery = (userId, key, opts = {}) => ({
    queryKey: ['user-setting', userId, key],
    queryFn: async () => {
        const { data, error } = await supabase().from('user_settings').select('value').eq('profile_id', userId).eq('key', key).maybeSingle();
        if (error) throw error;
        return data?.value ?? null;
    },
    enabled: !!userId && !!key,
    ...opts,
});

export const setUserSettingMutation = (opts = {}) => ({
    mutationFn: async ({ userId, key, value }) => {
        const { data, error } = await supabase()
            .from('user_settings')
            .upsert({ profile_id: userId, key, value, updated_at: new Date().toISOString() }, { onConflict: 'profile_id,key' })
            .select()
            .single();
        if (error) throw error;
        return data;
    },
    ...opts,
});
