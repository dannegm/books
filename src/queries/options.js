import { supabase } from '@/services/supabase';

export const optionListsQuery = (workspaceId, opts) => ({
    queryKey: ['option-lists', workspaceId],
    queryFn: async () => {
        const { data, error } = await supabase().from('option_lists').select('*').eq('workspace_id', workspaceId).order('sort_order');
        if (error) throw error;
        return data;
    },
    enabled: !!workspaceId,
    ...opts,
});
