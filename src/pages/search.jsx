import { Link } from '@tanstack/react-router';
import { parseAsString, useQueryState } from 'nuqs';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { Highlight } from '@/ui/highlight';
import { BookGrid } from '@/components/library/book-grid';
import { DisplayModeToggle, SearchBox } from '@/components/library/library-header';
import { ENTITY_KINDS, useLibrarySearch } from '@/hooks/use-library-search';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';

const Section = ({ title, count, children }) => (
    <section data-block='SearchSection' className='flex flex-col gap-3'>
        <h2 className='flex items-baseline gap-2 font-merriweather text-lg font-bold'>
            {title}
            <span className='rounded-full bg-muted px-2 py-0.5 font-sans text-xs font-normal text-muted-foreground tabular-nums'>{count}</span>
        </h2>
        {children}
    </section>
);

const EntityRow = ({ kind, item, query }) => {
    const meta = ENTITY_KINDS[kind];
    const target = meta.target(item);
    return (
        <Link to={target.to} params={target.params} className='flex items-center gap-3 rounded-2xl bg-muted/25 px-3 py-2.5 transition-colors hover:bg-muted/55'>
            <span className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand [&>svg]:size-4.5'>
                <meta.icon />
            </span>
            <span className='min-w-0 flex-1 truncate font-merriweather text-sm'>
                <Highlight text={item.name} query={query} />
            </span>
            <span className='shrink-0 text-xs text-muted-foreground'>{meta.label}</span>
        </Link>
    );
};

// Full results for a query (/search?q=): every matching book plus authors, series, tags, publishers and translators.
// Reached from the ⌘K palette (last row / ⇧↵ / Enter when nothing matches).
export const SearchPage = () => {
    const [query, setQuery] = useQueryState('q', parseAsString.withDefault('').withOptions({ throttleMs: 150, history: 'replace' }));
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const found = useLibrarySearch(query);
    usePageTitle(found.text ? `Buscar: ${found.text}` : 'Buscar');

    const kinds = Object.keys(ENTITY_KINDS).filter(kind => found.entities[kind].total > 0);
    const total = found.totalBooks + kinds.reduce((sum, kind) => sum + found.entities[kind].total, 0);

    return (
        <div data-block='SearchPage' className='mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-8'>
            <header data-block='SearchHeader' className='sticky top-(--app-header-h) z-20 -mx-4 flex items-center gap-2 border-b border-border/60 bg-background px-4 py-2'>
                <SearchBox value={query} onChange={value => setQuery(value || null)} />
                <DisplayModeToggle value={mode} onChange={setMode} />
            </header>

            {!found.text && (
                <Empty>
                    <EmptyHeader>
                        <EmptyMedia variant='icon'>
                            <MagnifyingGlassIcon />
                        </EmptyMedia>
                        <EmptyTitle className='font-merriweather'>Busca en tu biblioteca</EmptyTitle>
                        <EmptyDescription>Escribe un título, autor, serie, etiqueta o ISBN.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}

            {found.text && total === 0 && (
                <Empty className='border'>
                    <EmptyHeader>
                        <EmptyMedia variant='icon'>
                            <MagnifyingGlassIcon />
                        </EmptyMedia>
                        <EmptyTitle className='font-merriweather'>Sin resultados</EmptyTitle>
                        <EmptyDescription>Nada coincide con “{found.text}”. Prueba con otra palabra o revisa la ortografía.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}

            {found.text && total > 0 && (
                <p className='-mb-2 text-sm text-muted-foreground'>
                    {total} {total === 1 ? 'resultado' : 'resultados'} para “{found.text}”
                </p>
            )}

            {found.books.length > 0 && (
                <Section title='Libros' count={found.totalBooks}>
                    <BookGrid books={found.books} mode={mode} query={found.text} />
                </Section>
            )}

            {kinds.map(kind => (
                <Section key={kind} title={ENTITY_KINDS[kind].plural} count={found.entities[kind].total}>
                    <div className='grid gap-2 sm:grid-cols-2 lg:grid-cols-3'>
                        {found.entities[kind].items.map(item => (
                            <EntityRow key={item.id} kind={kind} item={item} query={found.text} />
                        ))}
                    </div>
                </Section>
            ))}
        </div>
    );
};
