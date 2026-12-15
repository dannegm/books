import { nanoid } from 'nanoid';
import { supabase } from '@/services/supabase';
import { normalizeText } from '@/helpers/strings';

// Publishers and translators are small workspace catalogs with the same shape.
const catalogQuery = table => (workspaceId, opts) => ({
    queryKey: [table, workspaceId],
    queryFn: async () => {
        const { data, error } = await supabase().from(table).select('*').eq('workspace_id', workspaceId).order('name');
        if (error) throw error;
        return data;
    },
    enabled: !!workspaceId,
    ...opts,
});

export const publishersQuery = catalogQuery('publishers');
export const translatorsQuery = catalogQuery('translators');
export const authorsQuery = catalogQuery('authors');
export const seriesQuery = catalogQuery('series');

const updateCatalogMutation = table => () => ({
    mutationFn: async ({ id, patch }) => {
        const { error } = await supabase()
            .from(table)
            .update({ ...patch, updated_at: new Date().toISOString() })
            .eq('id', id);
        if (error) throw error;
    },
});

const deleteCatalogMutation = table => () => ({
    mutationFn: async id => {
        const { error } = await supabase().from(table).delete().eq('id', id);
        if (error) throw error;
    },
});

export const updatePublisherMutation = updateCatalogMutation('publishers');
export const deletePublisherMutation = deleteCatalogMutation('publishers');
export const updateTranslatorMutation = updateCatalogMutation('translators');
export const updateAuthorMutation = updateCatalogMutation('authors');
export const updateSeriesMutation = updateCatalogMutation('series');
export const deleteTranslatorMutation = deleteCatalogMutation('translators');

// Finds an entry by name (accent/case-insensitive) in `existing` or creates it. Returns its row.
export const ensureCatalogEntry = async ({ table, workspaceId, name, existing }) => {
    const clean = name.trim();
    const key = normalizeText(clean);
    const found = existing.find(entry => normalizeText(entry.name) === key);
    if (found) return found;
    const { data, error } = await supabase().from(table).insert({ id: nanoid(8), workspace_id: workspaceId, name: clean }).select().single();
    if (error) throw error;
    return data;
};
