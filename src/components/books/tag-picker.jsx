import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PlusIcon, XIcon } from '@phosphor-icons/react';
import { Input } from '@/ui/input';
import { createTagMutation } from '@/queries/tags';
import { useLibraryData } from '@/providers/library-provider';
import { normalizeText } from '@/helpers/strings';
import { cn } from '@/helpers/utils';

const KIND_LABEL = { genre: 'Género', type: 'Tipo', other: 'Otras' };

const Chip = ({ active, dashed, onClick, children }) => (
    <button
        type='button'
        onClick={onClick}
        className={cn('flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors [&>svg]:size-3', {
            'border-brand bg-brand/10 text-brand': active,
            'border-border text-muted-foreground hover:bg-muted': !active && !dashed,
            'border-dashed border-brand/50 text-brand hover:bg-brand/10': dashed,
        })}
    >
        {children}
    </button>
);

// Free-form workspace tags grouped by kind. `suggestions` (Open Library subjects) only
// ever create a tag on tap — never automatically.
export const TagPicker = ({ value, onChange, suggestions = [] }) => {
    const { workspaceId, tags, tagsById } = useLibraryData();
    const queryClient = useQueryClient();
    const [text, setText] = useState('');
    const create = useMutation(createTagMutation());

    const toggle = id => onChange(value.includes(id) ? value.filter(item => item !== id) : [...value, id]);

    const handleCreate = async (name, kind = 'other') => {
        const clean = name.trim();
        if (!clean) return;
        const existing = tags.find(tag => normalizeText(tag.name) === normalizeText(clean));
        if (existing) {
            if (!value.includes(existing.id)) onChange([...value, existing.id]);
        } else {
            const tag = await create.mutateAsync({ workspaceId, name: clean, kind });
            await queryClient.invalidateQueries({ queryKey: ['tags', workspaceId] });
            onChange([...value, tag.id]);
        }
        setText('');
    };

    const q = normalizeText(text);
    const visible = tags.filter(tag => !q || normalizeText(tag.name).includes(q));
    const pendingSuggestions = suggestions.filter(name => !tags.some(tag => normalizeText(tag.name) === normalizeText(name))).slice(0, 8);

    return (
        <div data-block='TagPicker' className='flex flex-col gap-2'>
            {value.length > 0 && (
                <div className='flex flex-wrap gap-1.5'>
                    {value.map(id => (
                        <Chip key={id} active onClick={() => toggle(id)}>
                            {tagsById.get(id)?.name}
                            <XIcon />
                        </Chip>
                    ))}
                </div>
            )}
            <Input
                value={text}
                onChange={event => setText(event.target.value)}
                onKeyDown={event => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        handleCreate(text);
                    }
                }}
                placeholder='Buscar o crear etiqueta (Enter)'
            />
            {['genre', 'type', 'other'].map(kind => {
                const list = visible.filter(tag => tag.kind === kind && !value.includes(tag.id));
                if (list.length === 0) return null;
                return (
                    <div key={kind} className='flex flex-col gap-1'>
                        <span className='text-[0.65rem] font-medium tracking-wide text-muted-foreground uppercase'>{KIND_LABEL[kind]}</span>
                        <div className='flex flex-wrap gap-1.5'>
                            {list.map(tag => (
                                <Chip key={tag.id} onClick={() => toggle(tag.id)}>
                                    {tag.name}
                                </Chip>
                            ))}
                        </div>
                    </div>
                );
            })}
            {text.trim() && !tags.some(tag => normalizeText(tag.name) === q) && (
                <div className='flex flex-wrap gap-1.5'>
                    <Chip dashed onClick={() => handleCreate(text)}>
                        <PlusIcon /> Crear “{text.trim()}”
                    </Chip>
                    {['genre', 'type'].map(kind => (
                        <Chip key={kind} dashed onClick={() => handleCreate(text, kind)}>
                            <PlusIcon /> como {KIND_LABEL[kind].toLowerCase()}
                        </Chip>
                    ))}
                </div>
            )}
            {pendingSuggestions.length > 0 && (
                <div className='flex flex-col gap-1'>
                    <span className='text-[0.65rem] font-medium tracking-wide text-muted-foreground uppercase'>Sugeridas (Open Library)</span>
                    <div className='flex flex-wrap gap-1.5'>
                        {pendingSuggestions.map(name => (
                            <Chip key={name} dashed onClick={() => handleCreate(name, 'genre')}>
                                <PlusIcon /> {name}
                            </Chip>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
