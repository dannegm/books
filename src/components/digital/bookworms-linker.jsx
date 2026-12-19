import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpenTextIcon, CaretRightIcon, MagnifyingGlassIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Skeleton } from '@/ui/skeleton';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { BookCover } from '@/components/books/book-cover';
import { BookwormsMark } from '@/components/digital/bookworms-mark';
import { bookwormsBookQuery, bookwormsSearchQuery } from '@/queries/bookworms';
import { authorNames, isBookwormsEnabled, shortenQuery } from '@/services/bookworms';

// A catalog result as a book of mine, so the cover is built exactly like bookworms builds it (sprite sheet by cover_id).
const coverBook = candidate => ({
    id: String(candidate.libid),
    title: candidate.title,
    cover_source: candidate.cover_id != null ? 'bookworms' : 'none',
    cover_ref: candidate.cover_id != null ? String(candidate.cover_id) : null,
});

const Result = ({ candidate, onPick }) => {
    const details = useQuery(bookwormsBookQuery(candidate.libid));
    const serie = details.data?.serie_name ? `${details.data.serie_name}${details.data.serie_sequence ? ` · ${details.data.serie_sequence}` : ''}` : null;
    return (
        <button
            type='button'
            onClick={() => onPick(candidate)}
            className='group flex w-full items-center gap-3 rounded-xl border border-transparent p-2 text-left transition-colors hover:border-brand/25 hover:bg-brand/5 focus-visible:border-brand/40 focus-visible:outline-none'
        >
            <BookCover book={coverBook(candidate)} className='w-12 shrink-0 overflow-hidden rounded-md shadow-sm shadow-black/20' />
            <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
                <p className='line-clamp-2 font-merriweather text-sm leading-snug'>{candidate.title}</p>
                {details.isLoading ? <Skeleton className='h-3 w-24' /> : serie && <p className='animate-in truncate text-xs text-brand duration-300 fade-in-0'>{serie}</p>}
                <p className='truncate text-xs text-muted-foreground'>{authorNames(candidate).join(', ') || 'Autor desconocido'}</p>
            </div>
            <CaretRightIcon className='size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand' />
        </button>
    );
};

const Results = ({ query, onPick }) => {
    const search = useQuery(bookwormsSearchQuery(query));
    if (search.isLoading)
        return (
            <div className='flex animate-in flex-col gap-1 duration-200 fade-in-0'>
                {[0, 1, 2, 3].map(index => (
                    <div key={index} className='flex items-center gap-3 p-2'>
                        <Skeleton className='aspect-book w-12 shrink-0 rounded-md' />
                        <div className='flex flex-1 flex-col gap-2'>
                            <Skeleton className='h-3.5 w-3/4' />
                            <Skeleton className='h-3 w-1/3' />
                        </div>
                    </div>
                ))}
            </div>
        );
    if (search.isError)
        return (
            <p className='flex animate-in items-center justify-center gap-2 py-8 text-sm duration-300 fade-in-0 text-muted-foreground [&>svg]:size-4'>
                <WarningCircleIcon /> No se pudo consultar bookworms.
                <Button variant='link' size='sm' onClick={() => search.refetch()}>
                    Reintentar
                </Button>
            </p>
        );
    if ((search.data ?? []).length === 0) return <p className='animate-in py-8 duration-300 fade-in-0 text-center text-sm text-muted-foreground'>Sin coincidencias. Prueba con otra parte del título.</p>;
    return (
        <div className='flex animate-in flex-col gap-0.5 duration-300 fade-in-0 slide-in-from-bottom-1'>
            {search.data.map(candidate => (
                <Result key={candidate.libid} candidate={candidate} onPick={onPick} />
            ))}
        </div>
    );
};

// Branded entry point + search dialog to link a book with bookworms. The search only starts when asked for (opening the
// dialog) and sends just the book's main title, so it stays fast; the user picks the right edition from the list.
export const BookwormsLinker = ({ book, onLink }) => {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState('');
    const [query, setQuery] = useState('');

    if (!isBookwormsEnabled()) return null;

    const handleOpen = () => {
        const initial = shortenQuery(book.title);
        setDraft(initial);
        setQuery(initial);
        setOpen(true);
    };

    return (
        <>
            <button
                type='button'
                data-block='BookwormsLinkerButton'
                onClick={handleOpen}
                className='group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-brand/25 bg-linear-to-br from-brand/12 via-card to-card p-3.5 text-left transition-all hover:border-brand/45 hover:shadow-md hover:shadow-brand/10 focus-visible:ring-3 focus-visible:ring-brand/30 focus-visible:outline-none active:translate-y-px'
            >
                <BookOpenTextIcon aria-hidden weight='duotone' className='pointer-events-none absolute -top-3 -right-3 size-20 -rotate-12 text-brand/10 transition-transform group-hover:rotate-0' />
                <span className='relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-sm shadow-brand/30'>
                    <BookOpenTextIcon weight='duotone' className='size-5' />
                </span>
                <span className='relative flex min-w-0 flex-1 flex-col gap-0.5'>
                    <BookwormsMark className='text-lg' iconClassName='hidden' />
                    <span className='text-xs text-muted-foreground'>Vincula este libro para leerlo en línea o descargarlo.</span>
                </span>
                <CaretRightIcon className='relative size-4 shrink-0 text-brand transition-transform group-hover:translate-x-0.5' />
            </button>

            <ResponsiveDialog open={open} onOpenChange={setOpen}>
                <ResponsiveDialogContent className='sm:max-w-xl'>
                    <ResponsiveDialogHeader>
                        <ResponsiveDialogTitle render={<div />} className='flex items-center'>
                            <BookwormsMark className='text-2xl' />
                        </ResponsiveDialogTitle>
                        <ResponsiveDialogDescription>Elige la edición correcta para ofrecer la lectura y la descarga digital.</ResponsiveDialogDescription>
                    </ResponsiveDialogHeader>
                    <form
                        onSubmit={event => {
                            event.preventDefault();
                            setQuery(shortenQuery(draft));
                        }}
                        className='flex gap-2 px-4 sm:px-0'
                    >
                        <Input value={draft} onChange={event => setDraft(event.target.value)} placeholder='Título o ID de bookworms' />
                        <Button type='submit' variant='outline' size='icon' aria-label='Buscar' className='transition-colors hover:border-brand/40 hover:text-brand'>
                            <MagnifyingGlassIcon />
                        </Button>
                    </form>
                    <div className='flex max-h-[55svh] min-h-40 flex-col overflow-y-auto px-2 pb-4 sm:max-h-[60vh] sm:px-0 sm:pb-0'>
                        <Results
                            key={query}
                            query={query}
                            onPick={candidate => {
                                onLink(candidate);
                                setOpen(false);
                            }}
                        />
                    </div>
                </ResponsiveDialogContent>
            </ResponsiveDialog>
        </>
    );
};
