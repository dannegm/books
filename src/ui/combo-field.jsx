import { useMemo, useState } from 'react';
import { CaretDownIcon, PlusIcon } from '@phosphor-icons/react';
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from '@/ui/responsive-popover';
import { SearchList } from '@/ui/search-list';
import { Button } from '@/ui/button';
import { normalizeText } from '@/helpers/strings';
import { fuzzyFilter } from '@/helpers/fuzzy-search';
import { cn } from '@/helpers/utils';

// Free-text value with suggestions (series, publisher): same trigger + searchable list as SelectSearch, plus a
// "Crear «…»" row when what you typed is not in `options` yet. `options`: string[]. `onChange(text)`; '' clears.
export const ComboField = ({ value, onChange, options, icon: Icon, placeholder = 'Elegir…', searchPlaceholder = 'Buscar o crear…', clearLabel = 'Quitar', triggerClassName }) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');

    const items = useMemo(() => {
        const q = normalizeText(query).trim();
        const list = fuzzyFilter(options, query, name => name).map(name => ({ key: name, label: name, selected: normalizeText(name) === normalizeText(value ?? '') }));
        const typed = query.trim();
        const exists = options.some(name => normalizeText(name) === q);
        if (typed && !exists) list.push({ key: '__create', label: typed, dashed: true, node: (
            <>
                <PlusIcon />
                <span className='min-w-0 flex-1 truncate'>Crear “{typed}”</span>
            </>
        ) });
        return list;
    }, [options, query, value]);

    const close = () => {
        setOpen(false);
        setQuery('');
    };

    return (
        <ResponsivePopover open={open} onOpenChange={next => { setOpen(next); if (!next) setQuery(''); }}>
            <ResponsivePopoverTrigger render={<Button type='button' variant='outline' className={cn('w-full justify-between font-normal', { 'text-muted-foreground': !value }, triggerClassName)} />}>
                <span className='flex min-w-0 items-center gap-2'>
                    {Icon && <Icon className='text-muted-foreground' />}
                    <span className='truncate'>{value || placeholder}</span>
                </span>
                <CaretDownIcon className='text-muted-foreground' />
            </ResponsivePopoverTrigger>
            <ResponsivePopoverContent className='w-64 gap-2 p-2' align='start'>
                <SearchList
                    items={items}
                    query={query}
                    onQueryChange={setQuery}
                    placeholder={searchPlaceholder}
                    initialKey={value || null}
                    clear={value ? { label: clearLabel, onClear: () => { onChange(''); close(); } } : undefined}
                    onSelect={row => {
                        onChange(row.key === '__create' ? row.label : row.key);
                        close();
                    }}
                />
            </ResponsivePopoverContent>
        </ResponsivePopover>
    );
};
