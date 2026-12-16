import { useMemo, useState } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from '@/ui/responsive-popover';
import { SearchList } from '@/ui/search-list';
import { Button } from '@/ui/button';
import { normalizeText } from '@/helpers/strings';
import { cn } from '@/helpers/utils';

// "Pick one from a list": a trigger button that opens a searchable, arrow-navigable list — Popover on desktop, Drawer
// (no autofocus, so no keyboard) on mobile. Modeled on pinia/stuffbox's SelectSearch. `options`: [{ value, label, icon? }].
// `clearLabel` adds a first row that sets the value to ''. Unknown values (not in `options`) show as plain text.
export const SelectSearch = ({
    options,
    value,
    onChange,
    getKey = option => option.value,
    getLabel = option => option.label,
    renderOption,
    icon: Icon,
    clearLabel,
    placeholder = 'Elegir…',
    searchPlaceholder = 'Buscar…',
    emptyLabel = 'Sin resultados.',
    triggerClassName,
    contentClassName,
}) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');

    const selected = options.find(option => getKey(option) === value);

    const items = useMemo(() => {
        const q = normalizeText(query).trim();
        return options
            .filter(option => !q || normalizeText(getLabel(option)).includes(q))
            .map(option => ({
                key: getKey(option),
                option,
                label: getLabel(option),
                selected: getKey(option) === value,
                node: renderOption ? (
                    renderOption(option)
                ) : (
                    <>
                        {option.icon && <option.icon />}
                        <span className='min-w-0 flex-1 truncate'>{getLabel(option)}</span>
                    </>
                ),
            }));
    }, [options, query, value, getKey, getLabel, renderOption]);

    const close = () => {
        setOpen(false);
        setQuery('');
    };

    return (
        <ResponsivePopover
            open={open}
            onOpenChange={next => {
                setOpen(next);
                if (!next) setQuery('');
            }}
        >
            <ResponsivePopoverTrigger
                render={<Button type='button' variant='outline' className={cn('w-full justify-between font-normal', { 'text-muted-foreground': !selected && !value }, triggerClassName)} />}
            >
                <span className='flex min-w-0 items-center gap-2'>
                    {Icon && <Icon className='text-muted-foreground' />}
                    <span className='truncate'>{selected ? getLabel(selected) : value || placeholder}</span>
                </span>
                <CaretDownIcon className='text-muted-foreground' />
            </ResponsivePopoverTrigger>
            <ResponsivePopoverContent className={cn('w-64 gap-2 p-2', contentClassName)} align='start'>
                <SearchList
                    items={items}
                    query={query}
                    onQueryChange={setQuery}
                    placeholder={searchPlaceholder}
                    emptyLabel={emptyLabel}
                    initialKey={selected ? getKey(selected) : null}
                    clear={clearLabel && value ? { label: clearLabel, onClear: () => { onChange(''); close(); } } : undefined}
                    onSelect={row => {
                        onChange(row.key);
                        close();
                    }}
                />
            </ResponsivePopoverContent>
        </ResponsivePopover>
    );
};
