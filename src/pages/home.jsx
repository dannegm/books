import { useMemo, useState } from 'react';
import { parseAsString, parseAsStringLiteral, useQueryState } from 'nuqs';
import { BooksIcon, GearSixIcon, MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { useNavigate } from '@tanstack/react-router';
import { LibraryView } from '@/components/library/library-view';
import { StatsPanel } from '@/components/library/stats-panel';
import { CatalogView } from '@/components/library/catalog-view';
import { TagsManagerDialog } from '@/components/settings/tags-manager-dialog';
import { LibraryLoading } from '@/components/library/loading-states';
import { StandsView } from '@/components/stands/stands-view';
import { AddBookMenu, DisplayModeToggle, SearchBox, TagFilterBar, ViewTabs } from '@/components/library/library-header';
import { useLibraryData } from '@/providers/library-provider';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { buildBookSearch } from '@/helpers/library';

const VIEWS = ['books', 'authors', 'stands', 'series', 'tags', 'publishers', 'translators'];
const HEADER_OFFSET = 180; // sticky global header (3.5rem) + the home's own toolbar

export const HomePage = () => {
    const [manageTagsOpen, setManageTagsOpen] = useState(false);
    usePageTitle('Libros');
    const { books, tags, tagsById, isLoading, isError, refetch } = useLibraryData();
    const [view, setView] = useQueryState('view', parseAsStringLiteral(VIEWS).withDefault('stands'));
    const [query, setQuery] = useQueryState('q', parseAsString.withDefault('').withOptions({ throttleMs: 150 }));
    const [tagFilter, setTagFilter] = useQueryState('tag', parseAsString);
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const navigate = useNavigate();
    const openNew = () => navigate({ to: '/book/new' });

    // The shelf shows what you own (owned + lent); wishlist and archived live elsewhere.
    const libraryBooks = useMemo(() => {
        const base = books.filter(book => book.status === 'owned' || book.status === 'lent');
        return tagFilter ? base.filter(book => book.book_tags?.some(row => row.tag_id === tagFilter)) : base;
    }, [books, tagFilter]);

    const runSearch = useMemo(() => buildBookSearch(libraryBooks, tagsById), [libraryBooks, tagsById]);
    const matched = useMemo(() => runSearch(query), [runSearch, query]);

    const hasAnyBooks = books.some(book => book.status === 'owned' || book.status === 'lent');

    const renderBody = () => {
        if (isLoading) return <LibraryLoading view={view} />;
        if (isError) {
            return (
                <Empty className='mt-6 border'>
                    <EmptyHeader>
                        <EmptyTitle>No se pudo cargar tu biblioteca</EmptyTitle>
                        <EmptyDescription>Revisa tu conexión e inténtalo de nuevo.</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button onClick={refetch}>Reintentar</Button>
                    </EmptyContent>
                </Empty>
            );
        }
        if (!hasAnyBooks && view !== 'stands') {
            return (
                <Empty className='mt-6 border'>
                    <EmptyHeader>
                        <EmptyMedia variant='icon'>
                            <BooksIcon />
                        </EmptyMedia>
                        <EmptyTitle className='font-merriweather'>Tu estantería está vacía</EmptyTitle>
                        <EmptyDescription>Escanea el ISBN de un libro o agrégalo a mano para empezar.</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button onClick={openNew}>
                            <PlusIcon /> Agregar libro
                        </Button>
                    </EmptyContent>
                </Empty>
            );
        }
        if (view === 'publishers' || view === 'translators') return <CatalogView kind={view} books={libraryBooks} query={query} />;
        if (matched && matched.length === 0) {
            return (
                <Empty className='mt-6 border'>
                    <EmptyHeader>
                        <EmptyMedia variant='icon'>
                            <MagnifyingGlassIcon />
                        </EmptyMedia>
                        <EmptyTitle>Sin resultados</EmptyTitle>
                        <EmptyDescription>“{query}”</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button variant='outline' onClick={() => setQuery(null)}>
                            Limpiar búsqueda
                        </Button>
                    </EmptyContent>
                </Empty>
            );
        }
        if (view === 'stands') return <StandsView books={matched ?? libraryBooks} mode={mode} />;
        return <LibraryView view={view} books={libraryBooks} matched={matched} query={query} mode={mode} tags={tags} scrollPaddingStart={HEADER_OFFSET} />;
    };

    return (
        <div data-block='HomePage' className='mx-auto flex max-w-5xl flex-col px-4'>
            {!query && <StatsPanel />}
            <header data-block='HomeToolbar' className='engraved sticky top-(--app-header-h) z-20 -mx-4 flex flex-col gap-2 bg-background/90 px-4 pt-3 pb-2.5 backdrop-blur-md'>
                <div className='flex items-center gap-2'>
                    <SearchBox value={query} onChange={value => setQuery(value || null)} />
                    <TagFilterBar tags={tags} value={tagFilter} onChange={setTagFilter} />
                    <AddBookMenu onManual={openNew} />
                </div>
                <div className='flex items-center gap-2'>
                    <div className='min-w-0 flex-1'>
                        <ViewTabs view={view} onChange={setView} />
                    </div>
                    {view === 'tags' ? (
                        <Button variant='outline' className='h-10 rounded-xl' onClick={() => setManageTagsOpen(true)}>
                            <GearSixIcon /> Administrar
                        </Button>
                    ) : (
                        <DisplayModeToggle value={mode} onChange={setMode} />
                    )}
                </div>
            </header>
            {renderBody()}
            <TagsManagerDialog open={manageTagsOpen} onOpenChange={setManageTagsOpen} />
        </div>
    );
};
