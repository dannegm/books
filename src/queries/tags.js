import { supabase } from '@/services/supabase';

export const tagsQuery = (workspaceId, opts) => ({
    queryKey: ['tags', workspaceId],
    queryFn: async () => {
        const { data, error } = await supabase().from('tags').select('*').eq('workspace_id', workspaceId).order('name');
        if (error) throw error;
        return data;
    },
    enabled: !!workspaceId,
    ...opts,
});

export const createTagMutation = () => ({
    mutationFn: async ({ workspaceId, name, kind = 'other' }) => {
        const { data, error } = await supabase()
            .from('tags')
            .insert({ workspace_id: workspaceId, name: name.trim(), kind })
            .select()
            .single();
        if (error) throw error;
        return data;
    },
});

export const updateTagMutation = () => ({
    mutationFn: async ({ id, patch }) => {
        const { error } = await supabase().from('tags').update(patch).eq('id', id);
        if (error) throw error;
    },
});

export const deleteTagMutation = () => ({
    mutationFn: async id => {
        const { error } = await supabase().from('tags').delete().eq('id', id);
        if (error) throw error;
    },
});
