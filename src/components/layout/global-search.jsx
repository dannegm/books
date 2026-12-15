import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { BuildingsIcon, MagnifyingGlassIcon, TagIcon, TranslateIcon, UserIcon, BooksIcon } from '@phosphor-icons/react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/dialog';
import { Highlight } from '@/ui/highlight';
import { BookCover } from '@/components/books/book-cover';
import { useLibraryData } from '@/providers/library-provider';
import { buildBookSearch } from '@/helpers/library';
import { keyCase, normalizeText } from '@/helpers/strings';
import { cn } from '@/helpers/utils';

const SearchContext = createContext({ open: () => {} });
export const useGlobalSearch = () => useContext(SearchContext);

const STATUS_HINT = { wishlist: 'Deseos', lent: 'Prestado', sold: 'Vendido', lost: 'Perdido' };
const MAX_BOOKS = 8;
const MAX_ENTITIES = 3;

// Search that works from any page: books (same weighted fuzzy index as the home, ISBN included)
// plus authors, series, tags, publishers and translators. Opens with Ctrl/Cmd+K or "/".
export const GlobalSearchProvider = ({ children }) => {
    const navigate = useNavigate();
    const { books, tagsById, authors, seriesList, tags, publishers, translators } = useLibraryData();
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const $list = useRef(null);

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

    const runBooks = useMemo(() => buildBookSearch(books, tagsById), [books, tagsById]);

    const results = useMemo(() => {
        const text = query.trim();
        if (!text) return [];
        const list = [];
        (runBooks(text) ?? []).slice(0, MAX_BOOKS).forEach(book => list.push({ kind: 'book', key: `b-${book.id}`, book, go: () => navigate({ to: '/book/$id', params: { id: book.id } }) }));
        const entities = [
            ['author', 'Autores', authors, item => ({ to: '/author/$key', params: { key: keyCase(item.name) } })],
            ['series', 'Series', seriesList, item => ({ to: '/serie/$key', params: { key: keyCase(item.name) } })],
            ['tag', 'Etiquetas', tags, item => ({ to: '/tag/$id', params: { id: item.id } })],
            ['publisher', 'Editoriales', publishers, item => ({ to: '/publisher/$id', params: { id: item.id } })],
            ['translator', 'Traductores', translators, item => ({ to: '/translator/$id', params: { id: item.id } })],
        ];
        const needle = normalizeText(text);
        entities.forEach(([kind, , items, target]) => {
            // Entities use a plain contains-match (short names, so fuzzy would only add noise).
            items
                .filter(item => normalizeText(item.name).includes(needle))
                .slice(0, MAX_ENTITIES)
                .forEach(item => list.push({ kind, key: `${kind}-${item.id}`, item, go: () => navigate(target(item)) }));
        });
        return list;
    }, [query, runBooks, authors, seriesList, tags, publishers, translators, navigate]);

    useEffect(() => setActive(0), [query]);
    useEffect(() => {
        $list.current?.querySelector('[data-active=true]')?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    const close = () => {
        setIsOpen(false);
        setQuery('');
    };
    const choose = result => {
        close();
        result?.go();
    };

    const handleKeyDown = event => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive(index => Math.min(index + 1, results.length - 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive(index => Math.max(index - 1, 0));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            choose(results[active]);
        }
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
                        <kbd className='hidden rounded border px-1.5 py-0.5 text-[0.65rem] text-muted-foreground sm:block'>Esc</kbd>
                    </div>
                    <div ref={$list} className='flex min-h-0 flex-1 flex-col overflow-y-auto p-1.5'>
                        {!query.trim() && <p className='px-3 py-8 text-center text-sm text-muted-foreground'>Escribe para buscar en toda tu biblioteca.</p>}
                        {query.trim() && results.length === 0 && <p className='px-3 py-8 text-center text-sm text-muted-foreground'>Sin resultados para “{query.trim()}”.</p>}
                        {results.map((result, index) => (
                            <button
                                key={result.key}
                                type='button'
                                data-active={index === active}
                                onMouseMove={() => setActive(index)}
                                onClick={() => choose(result)}
                                className={cn('flex items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm', { 'bg-brand/10 text-foreground': index === active })}
                            >
                                <ResultRow result={result} query={query} />
                            </button>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>
        </SearchContext.Provider>
    );
};

const ENTITY = {
    author: { label: 'Autor', icon: UserIcon },
    series: { label: 'Serie', icon: BooksIcon },
    tag: { label: 'Etiqueta', icon: TagIcon },
    publisher: { label: 'Editorial', icon: BuildingsIcon },
    translator: { label: 'Traductor', icon: TranslateIcon },
};

const ResultRow = ({ result, query }) => {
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
                {STATUS_HINT[book.status] && <span className='shrink-0 rounded-full bg-muted px-2 py-0.5 text-[0.65rem] text-muted-foreground'>{STATUS_HINT[book.status]}</span>}
            </>
        );
    }
    const meta = ENTITY[result.kind];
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
