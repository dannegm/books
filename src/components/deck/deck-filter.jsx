import { FunnelSimpleIcon, XIcon } from '@phosphor-icons/react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { useLibraryData } from '@/providers/library-provider';
import { describeFilter } from '@/helpers/deck';
import { cn } from '@/helpers/utils';

// Scopes the deck to one librero, one repisa or "sin ubicar" (the books counterpart of stuffbox's
// location filter). `value`: null | 'none' | 'stand:ID' | 'shelf:ID'.
export const DeckFilter = ({ value, onChange, className }) => {
    const { stands, shelves, standsById, shelvesById } = useLibraryData();
    const hasSelection = Boolean(value);

    return (
        <div data-block='DeckFilter' className={cn('flex h-9 min-w-0 items-center gap-1 rounded-md border border-input px-2.5 text-sm shadow-xs transition-colors', { 'border-brand/40 bg-brand/5': hasSelection }, className)}>
            <DropdownMenu>
                <DropdownMenuTrigger render={<button type='button' className='flex min-w-0 flex-1 items-center gap-1.5 text-left [&>svg]:size-4 [&>svg]:shrink-0' />}>
                    <FunnelSimpleIcon className={cn({ 'text-brand': hasSelection, 'text-muted-foreground': !hasSelection })} />
                    <span className={cn('min-w-0 flex-1 truncate', { 'text-muted-foreground': !hasSelection })}>{describeFilter(value, standsById, shelvesById)}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='max-h-80 w-64 overflow-y-auto'>
                    <DropdownMenuRadioGroup value={value ?? 'all'} onValueChange={next => onChange(next === 'all' ? null : next)}>
                        <DropdownMenuRadioItem value='all'>Toda la biblioteca</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value='none'>Sin ubicar</DropdownMenuRadioItem>
                        {stands.map(stand => (
                            <DropdownMenuGroup key={stand.id}>
                                <DropdownMenuSeparator />
                                <DropdownMenuLabel>{stand.name}</DropdownMenuLabel>
                                <DropdownMenuRadioItem value={`stand:${stand.id}`}>Todo el librero</DropdownMenuRadioItem>
                                {shelves
                                    .filter(shelf => shelf.stand_id === stand.id)
                                    .sort((a, b) => a.sort_order - b.sort_order)
                                    .map((shelf, index) => (
                                        <DropdownMenuRadioItem key={shelf.id} value={`shelf:${shelf.id}`}>
                                            {shelf.name || `Repisa ${index + 1}`}
                                        </DropdownMenuRadioItem>
                                    ))}
                            </DropdownMenuGroup>
                        ))}
                    </DropdownMenuRadioGroup>
                </DropdownMenuContent>
            </DropdownMenu>
            {hasSelection && (
                <button type='button' aria-label='Quitar filtro' onClick={() => onChange(null)} className='flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground'>
                    <XIcon className='size-3.5' />
                </button>
            )}
        </div>
    );
};
