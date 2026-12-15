import { nanoid } from 'nanoid';
import { supabase } from '@/services/supabase';

export const standsQuery = (workspaceId, opts) => ({
    queryKey: ['stands', workspaceId],
    queryFn: async () => {
        const { data, error } = await supabase()
            .from('stands')
            .select('*')
            .eq('workspace_id', workspaceId)
            .order('sort_order')
            .order('created_at');
        if (error) throw error;
        return data;
    },
    enabled: !!workspaceId,
    ...opts,
});

export const shelvesQuery = (workspaceId, opts) => ({
    queryKey: ['shelves', workspaceId],
    queryFn: async () => {
        const { data, error } = await supabase()
            .from('shelves')
            .select('*')
            .eq('workspace_id', workspaceId)
            .order('sort_order')
            .order('created_at');
        if (error) throw error;
        return data;
    },
    enabled: !!workspaceId,
    ...opts,
});

// A new stand starts with one repisa so it is immediately usable.
export const createStandMutation = () => ({
    mutationFn: async ({ workspaceId, name, description, sortOrder = 0, shelfCount = 1 }) => {
        const client = supabase();
        const id = nanoid(8);
        const { error } = await client
            .from('stands')
            .insert({ id, workspace_id: workspaceId, name, description: description || null, sort_order: sortOrder });
        if (error) throw error;
        const shelves = Array.from({ length: shelfCount }, (_, index) => ({
            id: nanoid(8),
            workspace_id: workspaceId,
            stand_id: id,
            sort_order: index + 1,
        }));
        const { error: shelfError } = await client.from('shelves').insert(shelves);
        if (shelfError) throw shelfError;
        return { id };
    },
});

export const updateStandMutation = () => ({
    mutationFn: async ({ id, patch }) => {
        const { error } = await supabase()
            .from('stands')
            .update({ ...patch, updated_at: new Date().toISOString() })
            .eq('id', id);
        if (error) throw error;
    },
});

// Deleting a stand cascades to its shelves; their books become "sin ubicar".
export const deleteStandMutation = () => ({
    mutationFn: async id => {
        const { error } = await supabase().from('stands').delete().eq('id', id);
        if (error) throw error;
    },
});

export const createShelfMutation = () => ({
    mutationFn: async ({ workspaceId, standId, name, sortOrder }) => {
        const { error } = await supabase()
            .from('shelves')
            .insert({ id: nanoid(8), workspace_id: workspaceId, stand_id: standId, name: name || null, sort_order: sortOrder });
        if (error) throw error;
    },
});

export const updateShelfMutation = () => ({
    mutationFn: async ({ id, patch }) => {
        const { error } = await supabase()
            .from('shelves')
            .update({ ...patch, updated_at: new Date().toISOString() })
            .eq('id', id);
        if (error) throw error;
    },
});

// Deleting a shelf sets its books' shelf_id to null (db: ON DELETE SET NULL).
export const deleteShelfMutation = () => ({
    mutationFn: async id => {
        const { error } = await supabase().from('shelves').delete().eq('id', id);
        if (error) throw error;
    },
});
