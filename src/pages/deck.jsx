import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowCounterClockwiseIcon, HeartIcon, ShuffleIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Deck, DeckCards, DeckEmpty, DeckItem, swipeExitSpec } from '@/ui/deck';
import { Switch } from '@/ui/switch';
import { UserAvatar } from '@/ui/user-avatar';
import { BookCover } from '@/components/books/book-cover';
import { bookRatingsQuery, rateBookMutation } from '@/queries/ratings';
import { useAuth } from '@/providers/auth-provider';
import { useLibraryData } from '@/providers/library-provider';
import { usePageTitle } from '@/hooks/use-page-title';
import { PHOTO_SIZE } from '@/helpers/photos';
import { hashString } from '@/helpers/hash';
import { cn } from '@/helpers/utils';

const DeckBookCard = ({ book, likes, dislikes }) => (
    <DeckItem className='flex size-full flex-col gap-3 rounded-3xl bg-card p-4 shadow-xl shadow-black/15 select-none'>
        <div className='@container-[size] flex min-h-0 w-full flex-1 items-center justify-center'>
            {/* Largest 2:3 cover that fits the free area, whichever side is the limit. */}
            <BookCover book={book} size={PHOTO_SIZE.LIGHTBOX} style={{ '--cover-w': 'min(100cqw, calc(100cqh * 2 / 3))' }} className='w-(--cover-w) shrink-0' />
        </div>
        <div className='flex items-end justify-between gap-3'>
            <div className='min-w-0'>
                <p className='truncate font-merriweather text-lg'>{book.title}</p>
                <p className='truncate text-sm text-muted-foreground'>{(book.authors ?? []).join(', ') || 'Autor desconocido'}</p>
            </div>
            <div className='flex shrink-0 -space-x-2'>
                {[...likes, ...dislikes].map(rating => (
                    <span key={rating.id} className={cn('rounded-full ring-2', { 'ring-emerald-500': rating.liked, 'ring-rose-500': !rating.liked })}>
                        <UserAvatar user={rating.profiles} size='sm' />
                    </span>
                ))}
            </div>
        </div>
    </DeckItem>
);

// Swipe right = me gusta, left = no me gusta (same gesture as stuffbox's deck).
export const DeckPage = () => {
    usePageTitle('Calificar');
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const { workspaceId, books, isLoading } = useLibraryData();
    const ratingsQuery = useQuery(bookRatingsQuery(workspaceId));
    const rate = useMutation(rateBookMutation());

    const [includeRated, setIncludeRated] = useState(false);
    const [queueIds, setQueueIds] = useState(null);
    const [index, setIndex] = useState(0);
    const [exitSpec, setExitSpec] = useState(() => swipeExitSpec('left'));
    const [resetToken, setResetToken] = useState(0);
    const [history, setHistory] = useState([]);

    const ratings = ratingsQuery.data ?? [];
    const byBook = useMemo(() => {
        const map = new Map();
        ratings.forEach(rating => {
            if (!map.has(rating.book_id)) map.set(rating.book_id, { likes: [], dislikes: [] });
            map.get(rating.book_id)[rating.liked ? 'likes' : 'dislikes'].push(rating);
        });
        return map;
    }, [ratings]);
    const booksById = useMemo(() => new Map(books.map(book => [book.id, book])), [books]);
    const ready = !isLoading && !ratingsQuery.isLoading;

    const buildQueue = () => {
        const seed = Math.random().toString(36);
        const mine = new Set(ratings.filter(rating => rating.profile_id === user?.id).map(rating => rating.book_id));
        return books
            .filter(book => (book.status === 'owned' || book.status === 'lent') && (includeRated || !mine.has(book.id)))
            .sort((a, b) => hashString(seed + a.id) - hashString(seed + b.id))
            .map(book => book.id);
    };

    const reset = () => {
        setQueueIds(buildQueue());
        setIndex(0);
        setHistory([]);
        setResetToken(token => token + 1);
    };

    // Freeze the queue once data is ready so rating a book doesn't reshuffle the deck under you.
    useEffect(() => {
        if (ready && queueIds === null) reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready]);

    const queue = (queueIds ?? []).map(id => booksById.get(id)).filter(Boolean);
    const current = queue[index];

    const save = async (bookId, liked) => {
        await rate.mutateAsync({ workspaceId, bookId, profileId: user.id, liked });
        queryClient.invalidateQueries({ queryKey: ['book-ratings', workspaceId] });
    };

    const handleSwipe = (swipedIndex, direction) => {
        const book = queue[swipedIndex];
        if (!book) return;
        setHistory(items => [...items, { index: swipedIndex, bookId: book.id, direction }]);
        save(book.id, direction === 'right');
    };

    const vote = direction => {
        if (!current) return;
        setExitSpec(swipeExitSpec(direction));
        handleSwipe(index, direction);
        setIndex(index + 1);
    };

    const undo = () => {
        const last = history.at(-1);
        if (!last) return;
        setExitSpec(swipeExitSpec(last.direction));
        setHistory(items => items.slice(0, -1));
        setIndex(last.index);
        save(last.bookId, null);
    };

    return (
        <div data-block='DeckPage' className='mx-auto flex h-[calc(100dvh-5.5rem)] max-w-md flex-col gap-3 px-4 py-4 md:h-[calc(100dvh-2rem)]'>
            <header className='flex items-center justify-between gap-2'>
                <h1 className='font-merriweather text-2xl'>Calificar</h1>
                <label className='flex items-center gap-2 text-xs text-muted-foreground'>
                    Incluir ya calificados
                    <Switch
                        checked={includeRated}
                        onCheckedChange={value => {
                            setIncludeRated(value);
                            setQueueIds(null);
                            setIndex(0);
                        }}
                    />
                </label>
            </header>

            <Deck className='min-h-0 flex-1'>
                <DeckCards currentIndex={index} onCurrentIndexChange={setIndex} onSwipe={handleSwipe} exitSpec={exitSpec} resetToken={resetToken} stackSize={4} scale={0.06} className='size-full'>
                    {queue.map(book => (
                        <DeckBookCard key={book.id} book={book} likes={byBook.get(book.id)?.likes ?? []} dislikes={byBook.get(book.id)?.dislikes ?? []} />
                    ))}
                </DeckCards>
                <DeckEmpty className='rounded-3xl border-dashed'>
                    <div className='flex flex-col items-center gap-3 p-6 text-center'>
                        <p className='font-merriweather text-lg'>{queue.length === 0 ? 'No hay libros por calificar' : '¡Eso fue todo!'}</p>
                        <Button variant='outline' onClick={reset}>
                            <ShuffleIcon /> Volver a barajar
                        </Button>
                    </div>
                </DeckEmpty>
            </Deck>

            <div className='flex items-center justify-center gap-4'>
                <Button variant='outline' size='icon-lg' className='rounded-full' aria-label='Deshacer' disabled={history.length === 0} onClick={undo}>
                    <ArrowCounterClockwiseIcon />
                </Button>
                <Button variant='outline' size='icon-lg' className='size-14 rounded-full border-rose-500/50 text-rose-500 [&>svg]:size-7' aria-label='No me gusta' disabled={!current} onClick={() => vote('left')}>
                    <XIcon weight='bold' />
                </Button>
                <Button variant='outline' size='icon-lg' className='size-14 rounded-full border-emerald-500/50 text-emerald-500 [&>svg]:size-7' aria-label='Me gusta' disabled={!current} onClick={() => vote('right')}>
                    <HeartIcon weight='fill' />
                </Button>
            </div>
        </div>
    );
};
