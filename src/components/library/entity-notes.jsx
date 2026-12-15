import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Input } from '@/ui/input';
import { Textarea } from '@/ui/textarea';
import { updateAuthorMutation, updateSeriesMutation } from '@/queries/catalogs';
import { useLibraryData } from '@/providers/library-provider';

const CONFIG = {
    authors: { mutation: updateAuthorMutation, placeholder: 'Notas sobre el autor: estilo, qué leer primero, qué evitar…' },
    series: { mutation: updateSeriesMutation, placeholder: 'Notas sobre la serie: orden de lectura, qué tomos faltan…' },
};

// Notes (+ one extra field) for an author or a series entry, saved on blur.
export const EntityNotes = ({ table, entity }) => {
    const { workspaceId } = useLibraryData();
    const queryClient = useQueryClient();
    const config = CONFIG[table];
    const update = useMutation(config.mutation());
    const [notes, setNotes] = useState(null);

    if (!entity) return null;

    const save = async patch => {
        await update.mutateAsync({ id: entity.id, patch });
        await queryClient.invalidateQueries({ queryKey: [table, workspaceId] });
    };

    return (
        <div data-block='EntityNotes' className='flex flex-col gap-2'>
            {table === 'authors' && (
                <Input key={`c-${entity.updated_at}`} defaultValue={entity.country ?? ''} placeholder='País' onBlur={event => event.target.value !== (entity.country ?? '') && save({ country: event.target.value || null })} />
            )}
            {table === 'series' && (
                <Input
                    key={`t-${entity.updated_at}`}
                    type='number'
                    min='1'
                    defaultValue={entity.total_volumes ?? ''}
                    placeholder='Total de tomos de la serie'
                    onBlur={event => String(event.target.value) !== String(entity.total_volumes ?? '') && save({ total_volumes: event.target.value ? Number(event.target.value) : null })}
                />
            )}
            <Textarea
                key={`n-${entity.updated_at}`}
                rows={3}
                value={notes ?? entity.notes ?? ''}
                placeholder={config.placeholder}
                onChange={event => setNotes(event.target.value)}
                onBlur={() => notes !== null && notes !== (entity.notes ?? '') && save({ notes: notes || null })}
            />
        </div>
    );
};
