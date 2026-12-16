import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { QuantityBadge, VolumeBadge } from '@/components/books/book-item';
import { TraitBadges } from '@/components/books/trait-chips';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { ArrowRightIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/dialog';
import { Highlight } from '@/ui/highlight';
import { Kbd, KbdGroup } from '@/ui/kbd';
import { BookCover } from '@/components/books/book-cover';
import { ENTITY_KINDS, useLibrarySearch } from '@/hooks/use-library-search';
import { cn } from '@/helpers/utils';

const SearchContext = createContext({ open: () => {} });
export const useGlobalSearch = () => useContext(SearchContext);

const STATUS_HINT = { wishlist: 'Deseos', lent: 'Prestado', sold: 'Vendido', lost: 'Perdido' };
const MAX_BOOKS = 8;
const MAX_ENTITIES = 3;
const IS_MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform ?? navigator.userAgent);
const MOD = IS_MAC ? '⌘' : 'Ctrl';

// Search that works from any page: books (same weighted fuzzy index as the home, ISBN included)
// plus authors, series, tags, publishers and translators. Opens with Ctrl/Cmd+K or "/".
// The first row ("Ver todos los resultados" → /search?q=) is selected by default, so ↵ goes to the full results;
// the quick results below are only reached with the arrows. ⌘/Ctrl+↵ (or ⌘/Ctrl+click) opens the selection in a new tab.
export const GlobalSearchProvider = ({ children }) => {
    const navigate = useNavigate();
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const $list = useRef(null);
    const found = useLibrarySearch(query, { maxBooks: MAX_BOOKS, maxEntities: MAX_ENTITIES });

    useEffect(() => {
        const handleKey = event => {
            const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName) || event.target?.isContentEditable;
            if ((event.key === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey)) {
                event.preventDefault();
                setIsOpen(true);
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    // Every row has a real href (so ⌘-click / middle-click / "open in new tab" work) and a `to` for in-app navigation.
    const results = useMemo(() => {
        if (!found.text) return [];
        const withHref = row => ({ ...row, href: router.buildLocation({ to: row.to, params: row.params, search: row.search }).href });
        const total = found.totalBooks + Object.values(found.entities).reduce((sum, entry) => sum + entry.total, 0);
        // Always first, and the default selection: the full results page. The quick results below are only picked with the arrows.
        const list = [withHref({ kind: 'all', key: 'all', total, to: '/search', search: { q: found.text } })];
        found.books.forEach(book => list.push(withHref({ kind: 'book', key: `b-${book.id}`, book, to: '/book/$id', params: { id: book.id } })));
        Object.entries(found.entities).forEach(([kind, { items }]) => {
            items.forEach(item => list.push(withHref({ kind, key: `${kind}-${item.id}`, item, ...ENTITY_KINDS[kind].target(item) })));
        });
        return list;
    }, [found, router]);

    // Hover only selects on a real pointer move: the browser also fires synthetic mousemoves when rows appear under a
    // resting cursor, which used to steal the selection (landing on the last row) before you touched anything.
    useEffect(() => setActive(0), [query]);
    useEffect(() => {
        $list.current?.querySelector('[data-active=true]')?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    const close = () => {
        setIsOpen(false);
        setQuery('');
    };
    const choose = result => {
        if (!result) return;
        close();
        navigate({ to: result.to, params: result.params, search: result.search });
    };
    const openInNewTab = result => result && window.open(result.href, '_blank', 'noopener');

    const handleKeyDown = event => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive(index => Math.min(index + 1, results.length - 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive(index => Math.max(index - 1, 0));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (!found.text) return;
            if (event.shiftKey) return choose(results[0]);
            // The results-page row is index 0 and selected by default, so a bare Enter always goes to the full results.
            const target = results[active] ?? results[0];
            if (event.metaKey || event.ctrlKey) openInNewTab(target);
            else choose(target);
        }
    };

    // Plain click navigates in-app; modified clicks (⌘/Ctrl/Shift, middle button) are left to the browser (new tab / window).
    const handleClick = (event, result) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        choose(result);
    };

    return (
        <SearchContext.Provider value={{ open: () => setIsOpen(true) }}>
            {children}
            <Dialog open={isOpen} onOpenChange={value => (value ? setIsOpen(true) : close())}>
                <DialogContent showCloseButton={false} data-block='GlobalSearch' className='top-[12%] max-h-[75dvh] translate-y-0 gap-0 p-0 sm:max-w-xl'>
                    <DialogTitle className='sr-only'>Buscar</DialogTitle>
                    <DialogDescription className='sr-only'>Busca libros, autores, series, etiquetas, editoriales y traductores.</DialogDescription>
                    <div className='flex items-center gap-2 border-b px-3'>
                        <MagnifyingGlassIcon className='size-4 shrink-0 text-muted-foreground' />
                        <input
                            autoFocus
                            value={query}
                            onChange={event => setQuery(event.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder='Buscar título, autor, serie, ISBN…'
                            enterKeyHint='search'
                            className='h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground'
                        />
                        <Kbd className='max-sm:hidden'>esc</Kbd>
                    </div>
                    <div ref={$list} className='flex min-h-0 flex-1 flex-col overflow-y-auto p-1.5'>
                        {!found.text && <p className='px-3 py-8 text-center text-sm text-muted-foreground'>Escribe para buscar en toda tu biblioteca.</p>}
                        {results.map((result, index) => (
                            <a
                                key={result.key}
                                href={result.href}
                                data-active={index === active}
                                onMouseMove={event => (event.movementX || event.movementY) && active !== index && setActive(index)}
                                onClick={event => handleClick(event, result)}
                                className={cn('flex items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm outline-none', {
                                    'bg-brand/15 text-foreground ring-1 ring-brand/30': index === active,
                                    'mb-1 border-b border-border/60 pb-3': result.kind === 'all' && results.length > 1,
                                })}
                            >
                                <ResultRow result={result} query={query} />
                                {index === active && <Kbd className='ml-auto shrink-0 max-sm:hidden'>↵</Kbd>}
                            </a>
                        ))}
                    </div>
                    <div className='flex items-center gap-4 border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground max-sm:hidden'>
                        <KbdGroup>
                            <Kbd>↑</Kbd>
                            <Kbd>↓</Kbd> navegar
                        </KbdGroup>
                        <KbdGroup>
                            <Kbd>↵</Kbd> abrir selección
                        </KbdGroup>
                        <KbdGroup>
                            <Kbd>{MOD}</Kbd>
                            <Kbd>↵</Kbd> nueva pestaña
                        </KbdGroup>
                        <KbdGroup>
                            <Kbd>⇧</Kbd>
                            <Kbd>↵</Kbd> todos los resultados
                        </KbdGroup>
                        <KbdGroup className='ml-auto'>
                            <Kbd>esc</Kbd> cerrar
                        </KbdGroup>
                    </div>
                </DialogContent>
            </Dialog>
        </SearchContext.Provider>
    );
};

export const ResultRow = ({ result, query }) => {
    if (result.kind === 'all') {
        return (
            <>
                <span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&>svg]:size-4'>
                    <ArrowRightIcon />
                </span>
                <p className='min-w-0 flex-1 truncate'>
                    Ver todos los resultados para “{query.trim()}”
                    {result.total > 0 && <span className='text-muted-foreground'> · {result.total}</span>}
                </p>
            </>
        );
    }
    if (result.kind === 'book') {
        const { book } = result;
        return (
            <>
                <div className='w-8 shrink-0'>
                    <BookCover book={book} />
                </div>
                <div className='min-w-0 flex-1'>
                    <p className='truncate font-merriweather text-sm'>
                        <Highlight text={book.title} query={query} />
                    </p>
                    <p className='truncate text-xs text-muted-foreground'>{[(book.authors ?? []).join(', '), book.series_name].filter(Boolean).join(' · ')}</p>
                </div>
                <div className='flex shrink-0 items-center gap-1'>
                    <TraitBadges book={book} className='flex-row' />
                    <VolumeBadge book={book} />
                    <QuantityBadge quantity={book.quantity} />
                    {STATUS_HINT[book.status] && <span className='rounded-full bg-muted px-2 py-0.5 text-[0.65rem] text-muted-foreground'>{STATUS_HINT[book.status]}</span>}
                </div>
            </>
        );
    }
    const meta = ENTITY_KINDS[result.kind];
    return (
        <>
            <span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand [&>svg]:size-4'>
                <meta.icon />
            </span>
            <p className='min-w-0 flex-1 truncate'>
                <Highlight text={result.item.name} query={query} />
            </p>
            <span className='shrink-0 text-[0.65rem] text-muted-foreground'>{meta.label}</span>
        </>
    );
};

// Trigger styled as a search field (sidebar) or a slim bar (mobile top).
export const SearchTrigger = ({ className, compact = false }) => {
    const { open } = useGlobalSearch();
    if (compact) {
        return (
            <button type='button' aria-label='Buscar' onClick={open} className={cn('flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent [&>svg]:size-5', className)}>
                <MagnifyingGlassIcon />
            </button>
        );
    }
    return (
        <button type='button' onClick={open} className={cn('surface-inset field-inset flex h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-sm text-muted-foreground transition-colors hover:bg-muted', className)}>
            <MagnifyingGlassIcon className='size-4 shrink-0' />
            <span className='flex-1 truncate'>Buscar en la biblioteca…</span>
            <kbd className='surface-raised hidden rounded-md px-1.5 py-0.5 font-sans text-[0.65rem] md:block'>⌘K</kbd>
        </button>
    );
};
