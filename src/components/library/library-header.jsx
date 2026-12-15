import { CaretDownIcon, FunnelIcon, ListBulletsIcon, MagnifyingGlassIcon, PlusIcon, RowsIcon, SquaresFourIcon, XIcon, BarcodeIcon, PencilSimpleLineIcon } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { ResponsiveDropdownMenu, ResponsiveDropdownMenuContent, ResponsiveDropdownMenuItem, ResponsiveDropdownMenuTrigger } from '@/ui/responsive-dropdown-menu';
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from '@/ui/responsive-popover';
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
            'relative flex h-9 flex-1 items-center justify-center gap-0.5 rounded-lg border border-transparent px-2 text-sm font-medium text-foreground/60 transition-all outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
            { 'surface-raised text-foreground': active },
            className,
        )}
        {...props}
    >
        {children}
    </button>
);

// Tabs: Stands / Libros / Autores / Más (Series, Tags, Editoriales, Traductores). "Más" takes the label of
// the chosen view while one of them is active. Recessed track, raised thumb.
export const ViewTabs = ({ view, onChange }) => {
    const isMore = MORE_VIEWS.includes(view);
    return (
        <div role='tablist' data-block='ViewTabs' className='surface-inset flex gap-0.5 rounded-xl p-0.75'>
            {MAIN_VIEWS.map(value => (
                <TabButton key={value} active={view === value} onClick={() => onChange(value)}>
                    {VIEW_LABEL[value]}
                </TabButton>
            ))}
            <ResponsiveDropdownMenu>
                <ResponsiveDropdownMenuTrigger render={<TabButton active={isMore} />}>
                    {isMore ? VIEW_LABEL[view] : 'Más'}
                    <CaretDownIcon className='size-3' />
                </ResponsiveDropdownMenuTrigger>
                <ResponsiveDropdownMenuContent align='end'>
                    {MORE_VIEWS.map(value => (
                        <ResponsiveDropdownMenuItem key={value} onClick={() => onChange(value)} className={cn({ 'text-brand': view === value })}>
                            {VIEW_LABEL[value]}
                        </ResponsiveDropdownMenuItem>
                    ))}
                </ResponsiveDropdownMenuContent>
            </ResponsiveDropdownMenu>
        </div>
    );
};

export const DisplayModeToggle = ({ value, onChange }) => (
    <div data-block='DisplayModeToggle' className='surface-inset flex rounded-xl p-0.5'>
        {DISPLAY_MODES.map(mode => (
            <Tooltip key={mode.value}>
                <TooltipTrigger
                    render={
                        <button
                            type='button'
                            aria-label={mode.label}
                            onClick={() => onChange(mode.value)}
                            className={cn('flex-center size-8 rounded-lg border border-transparent text-foreground/60 transition-all hover:text-foreground [&>svg]:size-4', {
                                'surface-raised text-foreground': value === mode.value,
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
            className='surface-inset h-10 rounded-xl border-transparent bg-transparent pr-9 pl-9 focus-visible:bg-background'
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
    <ResponsiveDropdownMenu>
        <ResponsiveDropdownMenuTrigger render={<Button size='icon' className='btn-raised size-10 rounded-xl bg-brand text-brand-foreground hover:bg-brand/90' aria-label='Agregar libro' />}>
            <PlusIcon weight='bold' />
        </ResponsiveDropdownMenuTrigger>
        <ResponsiveDropdownMenuContent align='end'>
            <ResponsiveDropdownMenuItem render={<Link to='/scan' />}>
                <BarcodeIcon /> Escanear ISBN
            </ResponsiveDropdownMenuItem>
            <ResponsiveDropdownMenuItem onClick={onManual}>
                <PencilSimpleLineIcon /> Agregar a mano
            </ResponsiveDropdownMenuItem>
        </ResponsiveDropdownMenuContent>
    </ResponsiveDropdownMenu>
);

// Etiquetas filter: one compact button (with the active tag) that opens a popover on desktop / drawer on mobile.
export const TagFilterBar = ({ tags, value, onChange }) => {
    if (tags.length === 0) return null;
    const active = tags.find(tag => tag.id === value);
    return (
        <ResponsivePopover>
            <ResponsivePopoverTrigger
                render={
                    <Button variant='outline' size='icon' aria-label='Filtrar por etiqueta' className={cn('relative size-10 rounded-xl', { 'border-brand/50 text-brand': active })} />
                }
            >
                <FunnelIcon weight={active ? 'fill' : 'regular'} />
                {active && <span className='absolute -top-1 -right-1 size-2.5 rounded-full bg-brand ring-2 ring-background' />}
            </ResponsivePopoverTrigger>
            <ResponsivePopoverContent align='end' className='w-80 gap-3'>
                <div className='flex items-center justify-between'>
                    <p className='font-merriweather text-sm'>Etiquetas</p>
                    {active && (
                        <Button variant='ghost' size='xs' onClick={() => onChange(null)}>
                            <XIcon /> Quitar
                        </Button>
                    )}
                </div>
                <div className='flex max-h-72 flex-wrap gap-1.5 overflow-y-auto'>
                    {tags.map(tag => (
                        <button
                            key={tag.id}
                            type='button'
                            onClick={() => onChange(value === tag.id ? null : tag.id)}
                            className={cn('rounded-full border px-3 py-1.5 text-xs transition-colors', {
                                'border-brand bg-brand/10 text-brand': value === tag.id,
                                'border-border text-muted-foreground hover:bg-muted': value !== tag.id,
                            })}
                        >
                            {tag.name}
                        </button>
                    ))}
                </div>
            </ResponsivePopoverContent>
        </ResponsivePopover>
    );
};
