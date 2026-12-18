import { useMemo, useState } from 'react';
import { PlusIcon, XIcon } from '@phosphor-icons/react';
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from '@/ui/responsive-popover';
import { SearchList } from '@/ui/search-list';
import { normalizeText } from '@/helpers/strings';
import { fuzzyFilter } from '@/helpers/fuzzy-search';
import { cn } from '@/helpers/utils';

const splitNames = text => text.split(/[,;]/).map(name => name.trim()).filter(Boolean);

// Several names (authors, translators) as removable chips plus a searchable list of the catalog to add more (popover on
// desktop, drawer without autofocus on mobile); what you type that is not in the catalog can be created as a new name.
// `value` stays the plain "A, B" string the form saves from. "Quitar todos" clears the field.
export const NameListInput = ({ value, onChange, icon: Icon, entries = [], placeholder = 'Añadir' }) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const names = splitNames(value);
    const emit = list => onChange(list.join(', '));

    const items = useMemo(() => {
        const q = normalizeText(query).trim();
        const chosen = new Set(names.map(normalizeText));
        const list = fuzzyFilter(
            entries.filter(item => !chosen.has(normalizeText(item.name))),
            query,
            item => item.name,
        ).map(item => ({ key: item.id, label: item.name }));
        const typed = query.trim();
        if (typed && !chosen.has(q) && !entries.some(item => normalizeText(item.name) === q)) {
            list.push({ key: '__create', label: typed, dashed: true, node: (
                <>
                    <PlusIcon />
                    <span className='min-w-0 flex-1 truncate'>Crear “{typed}”</span>
                </>
            ) });
        }
        return list;
    }, [entries, query, value]);

    const close = () => {
        setOpen(false);
        setQuery('');
    };

    return (
        <div data-block='NameListInput' className='flex flex-wrap items-center gap-1.5'>
            {names.map(name => (
                <button
                    key={name}
                    type='button'
                    onClick={() => emit(names.filter(item => item !== name))}
                    className='flex items-center gap-1 rounded-full border border-brand bg-brand/10 px-2.5 py-1 text-xs text-brand transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-3'
                >
                    {name}
                    <XIcon />
                </button>
            ))}
            <ResponsivePopover open={open} onOpenChange={next => { setOpen(next); if (!next) setQuery(''); }}>
                <ResponsivePopoverTrigger
                    render={<button type='button' className={cn('flex items-center gap-1 rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-3.5')} />}
                >
                    {Icon && <Icon />}
                    {names.length === 0 ? placeholder : <PlusIcon />}
                </ResponsivePopoverTrigger>
                <ResponsivePopoverContent className='w-64 gap-2 p-2' align='start'>
                    <SearchList
                        items={items}
                        query={query}
                        onQueryChange={setQuery}
                        placeholder='Buscar o crear…'
                        clear={names.length > 0 ? { label: 'Quitar todos', onClear: () => { emit([]); close(); } } : undefined}
                        onSelect={row => {
                            emit([...names, row.label]);
                            close();
                        }}
                    />
                </ResponsivePopoverContent>
            </ResponsivePopover>
        </div>
    );
};
