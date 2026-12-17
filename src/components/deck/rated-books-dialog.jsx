import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MagnifyingGlassIcon, ThumbsDownIcon, ThumbsUpIcon, TrashIcon, WarningIcon } from '@phosphor-icons/react';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { BookCover } from '@/components/books/book-cover';
import { deleteAllBookRatingsMutation, deleteBookRatingMutation, rateBookMutation } from '@/queries/ratings';
import { useConfirm } from '@/hooks/use-confirm';
import { buildBookSearch } from '@/helpers/library';
import { useLibraryData } from '@/providers/library-provider';
import { cn } from '@/helpers/utils';

const TABS = { rated: 'Calificados', unrated: 'Sin calificar' };

const Row = ({ book, children }) => (
    <div data-block='RatedBookRow' className='flex items-center gap-3 rounded-lg border p-2.5'>
        <div className='w-9 shrink-0'>
            <BookCover book={book} />
        </div>
        <Link to='/book/$id' params={{ id: book.id }} className='min-w-0 flex-1 hover:underline'>
            <p className='truncate text-sm font-medium'>{book.title}</p>
            <p className='truncate text-xs text-muted-foreground'>{(book.authors ?? []).join(', ')}</p>
        </Link>
        {children}
    </div>
);

// History of the deck: what I already rated (change or remove a vote) and what is still unrated
// (rate straight from the list), plus the "start over" danger zone.
// `ratedItems`: [{ rating, book }] (mine); `unrated`: books I have not rated within the deck's filter.
export const RatedBooksDialog = ({ open, onOpenChange, ratedItems, unrated, workspaceId, profileId, onClearAll, onChanged }) => {
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { tagsById } = useLibraryData();
    const [tab, setTab] = useState('rated');
    const [search, setSearch] = useState('');

    const refresh = () => {
        queryClient.invalidateQueries({ queryKey: ['book-ratings', workspaceId] });
        onChanged?.();
    };
    const remove = useMutation(deleteBookRatingMutation({ onSuccess: refresh }));
    const rate = useMutation(rateBookMutation({ onSuccess: refresh }));
    const clearAll = useMutation(
        deleteAllBookRatingsMutation({
            onSuccess: () => {
                refresh();
                onOpenChange(false);
                onClearAll?.();
            },
        }),
    );

    const handleClearAll = async () => {
        onOpenChange(false);
        const ok = await confirm({
            title: '¿Eliminar todas tus calificaciones?',
            description: 'Se borran todos tus likes y dislikes en esta biblioteca y la baraja vuelve a empezar de cero. No se puede deshacer.',
            confirmLabel: 'Eliminar todo',
            variant: 'destructive',
            confirmText: 'eliminar',
        });
        if (ok) clearAll.mutate({ workspaceId, profileId });
    };

    const ratedBooks = useMemo(() => ratedItems.map(item => item.book), [ratedItems]);
    const ratingByBook = useMemo(() => new Map(ratedItems.map(item => [item.book.id, item.rating])), [ratedItems]);
    const list = tab === 'rated' ? ratedBooks : unrated;
    const runSearch = useMemo(() => buildBookSearch(list, tagsById), [list, tagsById]);
    const shown = search.trim() ? (runSearch(search) ?? list) : list;

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='RatedBooksDialog'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle>Historial</ResponsiveDialogTitle>
                    <ResponsiveDialogDescription>Cambia o quita lo que ya calificaste, o califica desde aquí lo que falta.</ResponsiveDialogDescription>
                </ResponsiveDialogHeader>
                <div className='flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4 sm:px-0 sm:pb-0'>
                    <div className='grid grid-cols-2 gap-1 rounded-lg bg-muted p-1'>
                        {Object.entries(TABS).map(([key, label]) => (
                            <button
                                key={key}
                                type='button'
                                onClick={() => setTab(key)}
                                className={cn('rounded-md px-3 py-1.5 text-sm transition-colors', { 'bg-background font-medium shadow-xs': tab === key, 'text-muted-foreground': tab !== key })}
                            >
                                {label} <span className='text-xs text-muted-foreground'>{key === 'rated' ? ratedBooks.length : unrated.length}</span>
                            </button>
                        ))}
                    </div>
                    <div className='relative'>
                        <MagnifyingGlassIcon className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
                        <Input value={search} onChange={event => setSearch(event.target.value)} placeholder='Buscar…' className='pl-9' />
                    </div>
                    <div className='flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto'>
                        {shown.length === 0 && <p className='py-6 text-center text-sm text-muted-foreground'>{tab === 'rated' ? 'Nada calificado todavía.' : 'No queda nada por calificar.'}</p>}
                        {shown.map(book => {
                            const rating = ratingByBook.get(book.id);
                            return (
                                <Row key={book.id} book={book}>
                                    {tab === 'rated' ? (
                                        <>
                                            <Button
                                                variant='ghost'
                                                size='icon-sm'
                                                aria-label={rating?.liked ? 'Cambiar a no me gusta' : 'Cambiar a me gusta'}
                                                disabled={rate.isPending}
                                                onClick={() => rate.mutate({ workspaceId, bookId: book.id, profileId, liked: !rating?.liked })}
                                                className={cn('[&>svg]:size-4', { 'text-emerald-600': rating?.liked, 'text-rose-600': !rating?.liked })}
                                            >
                                                {rating?.liked ? <ThumbsUpIcon weight='fill' /> : <ThumbsDownIcon weight='fill' />}
                                            </Button>
                                            <Button variant='ghost' size='icon-sm' aria-label='Quitar calificación' disabled={remove.isPending} onClick={() => remove.mutate(rating.id)}>
                                                <TrashIcon />
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <Button variant='outline' size='icon-sm' aria-label='No me gusta' disabled={rate.isPending} onClick={() => rate.mutate({ workspaceId, bookId: book.id, profileId, liked: false })} className='border-rose-500/40 text-rose-500 [&>svg]:size-4'>
                                                <ThumbsDownIcon weight='bold' />
                                            </Button>
                                            <Button variant='outline' size='icon-sm' aria-label='Me gusta' disabled={rate.isPending} onClick={() => rate.mutate({ workspaceId, bookId: book.id, profileId, liked: true })} className='border-emerald-500/40 text-emerald-500 [&>svg]:size-4'>
                                                <ThumbsUpIcon weight='bold' />
                                            </Button>
                                        </>
                                    )}
                                </Row>
                            );
                        })}
                        {ratedBooks.length > 0 && tab === 'rated' && !search.trim() && (
                            <div data-block='DeckDangerZone' className='mt-2 flex flex-col gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3'>
                                <p className='flex items-center gap-1.5 text-xs font-medium text-destructive [&>svg]:size-4'>
                                    <WarningIcon weight='fill' /> Zona de peligro
                                </p>
                                <Button variant='destructive' disabled={clearAll.isPending} onClick={handleClearAll}>
                                    {clearAll.isPending ? <Spinner /> : <TrashIcon />} Eliminar todo y empezar de nuevo
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};
