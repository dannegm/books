import { CaretDownIcon, ListBulletsIcon, MagnifyingGlassIcon, PlusIcon, RowsIcon, SquaresFourIcon, XIcon, BarcodeIcon, PencilSimpleLineIcon } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { cn } from '@/helpers/utils';

export const VIEW_LABEL = { books: 'Libros', authors: 'Autores', stands: 'Stands', series: 'Series', tags: 'Tags', publishers: 'Editoriales', translators: 'Traductores' };
const MAIN_VIEWS = ['stands', 'books', 'authors'];
const MORE_VIEWS = ['series', 'tags', 'publishers', 'translators'];

export const DISPLAY_MODES = [
    { value: 'cover', label: 'Portada', icon: SquaresFourIcon },
    { value: 'list', label: 'Lista', icon: ListBulletsIcon },
    { value: 'spine', label: 'Espina', icon: RowsIcon },
];

const TabButton = ({ active, className, children, ...props }) => (
    <button
        type='button'
        role='tab'
        aria-selected={active}
        className={cn(
            'relative flex h-11 flex-1 items-center justify-center rounded-md text-sm font-medium text-foreground/60 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
            { 'bg-background text-foreground shadow-sm shadow-black/10': active },
            className,
        )}
        {...props}
    >
        {children}
    </button>
);

// Tabs: Stands / Libros / Autores / Más (Series, Tags, Editoriales, Traductores). "Más" takes the label of
// the chosen view while one of them is active.
export const ViewTabs = ({ view, onChange }) => {
    const isMore = MORE_VIEWS.includes(view);
    return (
        <div role='tablist' className='flex rounded-lg bg-muted p-0.75'>
            {MAIN_VIEWS.map(value => (
                <TabButton key={value} active={view === value} onClick={() => onChange(value)}>
                    {VIEW_LABEL[value]}
                </TabButton>
            ))}
            <DropdownMenu>
                <DropdownMenuTrigger render={<TabButton active={isMore} />}>
                    {isMore ? VIEW_LABEL[view] : 'Más'}
                    <CaretDownIcon className='ml-1 size-3' />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                    {MORE_VIEWS.map(value => (
                        <DropdownMenuItem key={value} onClick={() => onChange(value)}>
                            {VIEW_LABEL[value]}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
};

export const DisplayModeToggle = ({ value, onChange }) => (
    <div className='flex rounded-lg bg-muted p-0.5'>
        {DISPLAY_MODES.map(mode => (
            <Tooltip key={mode.value}>
                <TooltipTrigger
                    render={
                        <button
                            type='button'
                            aria-label={mode.label}
                            onClick={() => onChange(mode.value)}
                            className={cn('flex-center size-8 rounded-md text-foreground/60 transition-colors [&>svg]:size-4', {
                                'bg-background text-foreground shadow-sm shadow-black/10': value === mode.value,
                            })}
                        />
                    }
                >
                    <mode.icon />
                </TooltipTrigger>
                <TooltipContent>{mode.label}</TooltipContent>
            </Tooltip>
        ))}
    </div>
);

export const SearchBox = ({ value, onChange }) => (
    <div className='relative flex-1'>
        <MagnifyingGlassIcon className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
        <Input
            value={value}
            onChange={event => onChange(event.target.value)}
            placeholder='Buscar título, autor, serie, ISBN…'
            className='h-10 rounded-xl pr-9 pl-9'
            enterKeyHint='search'
        />
        {value && (
            <button type='button' aria-label='Limpiar búsqueda' onClick={() => onChange('')} className='absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted [&>svg]:size-4'>
                <XIcon />
            </button>
        )}
    </div>
);

export const AddBookMenu = ({ onManual }) => (
    <DropdownMenu>
        <DropdownMenuTrigger render={<Button size='icon' className='size-10 rounded-xl bg-brand text-brand-foreground hover:bg-brand/90' aria-label='Agregar libro' />}>
            <PlusIcon weight='bold' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
            <DropdownMenuItem render={<Link to='/scan' />}>
                <BarcodeIcon /> Escanear ISBN
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onManual}>
                <PencilSimpleLineIcon /> Agregar a mano
            </DropdownMenuItem>
        </DropdownMenuContent>
    </DropdownMenu>
);

export const TagFilterBar = ({ tags, value, onChange }) => {
    if (tags.length === 0) return null;
    return (
        <div className='flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]'>
            {tags.map(tag => (
                <button
                    key={tag.id}
                    type='button'
                    onClick={() => onChange(value === tag.id ? null : tag.id)}
                    className={cn('shrink-0 rounded-full border px-2.5 py-1 text-xs transition-colors', {
                        'border-brand bg-brand/10 text-brand': value === tag.id,
                        'border-border text-muted-foreground hover:bg-muted': value !== tag.id,
                    })}
                >
                    {tag.name}
                </button>
            ))}
        </div>
    );
};
