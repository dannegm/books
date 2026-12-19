import { useEffect, useRef, useState } from 'react';
import { CheckIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/ui/input-group';
import { ScrollArea } from '@/ui/scroll-area';
import { useFocusWithoutScroll } from '@/hooks/use-focus-without-scroll';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/helpers/utils';

// A fixed height on desktop would leave a short list floating in a tall box, so it shrinks to fit (up to 14rem);
// inside a mobile Drawer a short list would make the sheet awkwardly small, so it keeps a fixed height there.
const LIST_HEIGHT = isMobile => ({
    'h-56': isMobile,
    'h-[fit-content(14rem)] max-h-56': !isMobile,
});

// Search input + keyboard-navigable list, the content of every dropdown / autocomplete (SelectSearch, ComboField, NameListInput,
// TagPicker). Arrows move the highlight, Enter picks it, the highlight follows the mouse only when it actually moves.
// Never autofocuses on mobile (useFocusWithoutScroll) so the keyboard does not cover the Drawer.
// `items`: [{ key, label, node?, selected?, dashed?, onSelect? }] — `onSelect` on an item overrides the list-level one.
// `clear`: { label, onClear } adds a first "clear" row.
export const SearchList = ({ items, onSelect, query, onQueryChange, placeholder = 'Buscar…', emptyLabel = 'Sin resultados.', clear, initialKey = null }) => {
    const focusRef = useFocusWithoutScroll();
    const isMobile = useIsMobile();
    const $list = useRef(null);
    const $input = useRef(null);
    // Mobile: the field starts read-only (focus on it can't open the keyboard) and only becomes typeable once you tap it.
    const [armed, setArmed] = useState(false);
    useEffect(() => {
        if (isMobile && document.activeElement === $input.current) $input.current.blur();
    }, [isMobile]);
    const [activeKey, setActiveKey] = useState(initialKey);

    const rows = [...(clear ? [{ key: '__clear', label: clear.label, clear: true, onSelect: clear.onClear }] : []), ...items];
    const firstReal = clear && items.length > 0 ? 1 : 0;
    const found = rows.findIndex(row => row.key === activeKey);
    const activeIndex = found === -1 ? firstReal : found;

    useEffect(() => {
        $list.current?.querySelector('[data-active=true]')?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex]);

    const pick = row => (row.onSelect ?? onSelect)?.(row);

    const handleKeyDown = event => {
        if (rows.length === 0) return;
        const move = index => {
            event.preventDefault();
            setActiveKey(rows[Math.max(0, Math.min(rows.length - 1, index))].key);
        };
        if (event.key === 'ArrowDown') move(activeIndex + 1);
        else if (event.key === 'ArrowUp') move(activeIndex - 1);
        else if (event.key === 'Enter') {
            event.preventDefault();
            pick(rows[activeIndex]);
        }
    };

    return (
        <>
            <InputGroup>
                <InputGroupAddon>
                    <MagnifyingGlassIcon />
                </InputGroupAddon>
                <InputGroupInput
                    ref={node => {
                        $input.current = node;
                        focusRef(node);
                    }}
                    readOnly={isMobile && !armed}
                    onPointerDown={() => setArmed(true)}
                    value={query}
                    onChange={event => {
                        onQueryChange(event.target.value);
                        setActiveKey(null);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    autoComplete='off'
                />
                {query && (
                    <InputGroupAddon align='inline-end'>
                        <InputGroupButton type='button' size='icon-xs' aria-label='Limpiar búsqueda' onClick={() => onQueryChange('')}>
                            <XIcon />
                        </InputGroupButton>
                    </InputGroupAddon>
                )}
            </InputGroup>
            <div className={cn(LIST_HEIGHT(isMobile))}>
                <ScrollArea className='size-full overflow-auto'>
                    <div ref={$list} className='flex flex-col gap-0.5 p-0.5'>
                        {rows.map((row, index) => (
                            <button
                                key={row.key}
                                type='button'
                                data-active={index === activeIndex}
                                onClick={() => pick(row)}
                                onMouseMove={() => setActiveKey(row.key)}
                                className={cn('flex items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors [&>svg]:size-4 [&>svg]:shrink-0', {
                                    'bg-muted': index === activeIndex,
                                    'text-muted-foreground': row.clear,
                                    'text-brand': row.dashed,
                                })}
                            >
                                {row.clear && <XIcon />}
                                {row.node ?? <span className='min-w-0 flex-1 truncate'>{row.label}</span>}
                                {row.selected && <CheckIcon className='ml-auto text-brand' />}
                            </button>
                        ))}
                        {items.length === 0 && <p className='p-4 text-center text-sm text-muted-foreground'>{emptyLabel}</p>}
                    </div>
                </ScrollArea>
            </div>
        </>
    );
};
