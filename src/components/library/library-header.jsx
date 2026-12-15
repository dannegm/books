import { BookIcon, CaretDownIcon, GearSixIcon, ColumnsIcon, FunnelIcon, ListBulletsIcon, MagnifyingGlassIcon, PlusIcon, XIcon, BarcodeIcon, PencilSimpleLineIcon } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { ResponsiveDropdownMenu, ResponsiveDropdownMenuContent, ResponsiveDropdownMenuItem, ResponsiveDropdownMenuTrigger } from '@/ui/responsive-dropdown-menu';
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from '@/ui/responsive-popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { cn } from '@/helpers/utils';

export const VIEW_LABEL = { books: 'Libros', authors: 'Autores', stands: 'Stands', series: 'Series', tags: 'Tags', publishers: 'Editoriales', translators: 'Traductores' };
const MAIN_VIEWS = ['stands', 'books', 'authors'];
const MORE_VIEWS = ['series', 'publishers', 'translators'];

export const DISPLAY_MODES = [
    { value: 'cover', label: 'Portada', icon: BookIcon },
    { value: 'list', label: 'Lista', icon: ListBulletsIcon },
    { value: 'spine', label: 'Espina', icon: ColumnsIcon },
];

const TabButton = ({ active, className, children, ...props }) => (
    <button
        type='button'
        role='tab'
        aria-selected={active}
        className={cn(
            'relative flex h-9 flex-1 items-center justify-center gap-0.5 rounded-lg border border-transparent px-2 text-sm font-medium text-foreground/60 transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 lg:flex-none lg:px-3.5',
            { 'border-border bg-background text-foreground': active },
            className,
        )}
        {...props}
    >
        {children}
    </button>
);

// Tabs: Stands / Libros / Autores / Más (Series, Tags, Editoriales, Traductores). "Más" takes the label of
// the chosen view while one of them is active. Flat muted track, outlined active segment.
export const ViewTabs = ({ view, onChange, className }) => {
    const isMore = MORE_VIEWS.includes(view);
    return (
        <div role='tablist' data-block='ViewTabs' className={cn('flex gap-0.5 overflow-x-auto rounded-xl bg-muted/60 p-0.5 no-scrollbar [scrollbar-width:none] [&>*]:shrink-0', className)}>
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

// `exclude`: modes that make no sense where it is shown (stands have no list view). A selected excluded mode falls back to the first one left.
export const DisplayModeToggle = ({ value, onChange, className, exclude = [] }) => {
    const modes = DISPLAY_MODES.filter(mode => !exclude.includes(mode.value));
    const current = modes.some(mode => mode.value === value) ? value : modes[0].value;
    return (
    <div data-block='DisplayModeToggle' className={cn('flex rounded-xl bg-muted/60 p-0.5', className)}>
        {modes.map(mode => (
            <Tooltip key={mode.value}>
                <TooltipTrigger
                    render={
                        <button
                            type='button'
                            aria-label={mode.label}
                            aria-pressed={current === mode.value}
                            onClick={() => onChange(mode.value)}
                            className={cn('flex-center size-9 rounded-lg border border-transparent text-foreground/60 transition-colors hover:text-foreground [&>svg]:size-4', {
                                'border-border bg-background text-foreground': current === mode.value,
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
};

export const SearchBox = ({ value, onChange, className, placeholder = 'Buscar título, autor, serie, ISBN…' }) => (
    <div className={cn('relative min-w-0 flex-1', className)}>
        <MagnifyingGlassIcon className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
        <Input
            value={value}
            onChange={event => onChange(event.target.value)}
            placeholder={placeholder}
            className='h-10 rounded-xl border-transparent bg-muted/60 pr-9 pl-9 focus-visible:bg-background'
            enterKeyHint='search'
        />
        {value && (
            <button type='button' aria-label='Limpiar búsqueda' onClick={() => onChange('')} className='absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted [&>svg]:size-4'>
                <XIcon />
            </button>
        )}
    </div>
);

// Primary action: icon-only on mobile, icon + label from lg. `scanSearch` lets other pages (Deseos) preset the status.
export const AddBookMenu = ({ onManual, scanSearch, className, label = 'Agregar' }) => (
    <ResponsiveDropdownMenu>
        <ResponsiveDropdownMenuTrigger render={<Button aria-label='Agregar libro' className={cn('h-10 rounded-xl bg-brand px-0 text-brand-foreground hover:bg-brand/90 max-lg:w-10 lg:px-3.5', className)} />}>
            <PlusIcon weight='bold' />
            <span className='hidden lg:inline'>{label}</span>
        </ResponsiveDropdownMenuTrigger>
        <ResponsiveDropdownMenuContent align='end'>
            <ResponsiveDropdownMenuItem render={<Link to='/scan' search={scanSearch} />}>
                <BarcodeIcon /> Escanear ISBN
            </ResponsiveDropdownMenuItem>
            <ResponsiveDropdownMenuItem onClick={onManual}>
                <PencilSimpleLineIcon /> Agregar a mano
            </ResponsiveDropdownMenuItem>
        </ResponsiveDropdownMenuContent>
    </ResponsiveDropdownMenu>
);

// Result count + removable chips for whatever is narrowing the list (search, tag).
export const ActiveFilters = ({ count, query, tag, onClearQuery, onClearTag }) => {
    if (!query && !tag) return null;
    return (
        <div data-block='ActiveFilters' className='flex flex-wrap items-center gap-2 pt-3 text-sm'>
            <span className='text-muted-foreground tabular-nums'>
                {count} {count === 1 ? 'resultado' : 'resultados'}
            </span>
            {query && (
                <Button variant='outline' size='xs' className='max-w-48 rounded-full' onClick={onClearQuery}>
                    <span className='truncate'>“{query}”</span>
                    <XIcon />
                </Button>
            )}
            {tag && (
                <Button variant='outline' size='xs' className='max-w-48 rounded-full border-brand/40 text-brand' onClick={onClearTag}>
                    <span className='truncate'>{tag.name}</span>
                    <XIcon />
                </Button>
            )}
        </div>
    );
};

// Etiquetas filter: one compact button (with the active tag) that opens a popover on desktop / drawer on mobile.
export const TagFilterBar = ({ tags, value, onChange, onManage, className }) => {
    if (tags.length === 0) return null;
    const active = tags.find(tag => tag.id === value);
    return (
        <ResponsivePopover>
            <ResponsivePopoverTrigger
                render={
                    <Button variant='outline' size='icon' aria-label='Filtrar por etiqueta' className={cn('relative size-10 rounded-xl', { 'border-brand/50 text-brand': active }, className)} />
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
                {onManage && (
                    <Button variant='ghost' size='sm' className='self-start text-muted-foreground' onClick={onManage}>
                        <GearSixIcon /> Administrar etiquetas
                    </Button>
                )}
            </ResponsivePopoverContent>
        </ResponsivePopover>
    );
};
