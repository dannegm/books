import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUUpLeftIcon, ClockCounterClockwiseIcon, ShuffleIcon, ThumbsDownIcon, ThumbsUpIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Deck, DeckCards, DeckEmpty, swipeExitSpec } from '@/ui/deck';
import { Skeleton } from '@/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { DeckBookCard } from '@/components/deck/deck-book-card';
import { DeckFilter } from '@/components/deck/deck-filter';
import { RatedBooksDialog } from '@/components/deck/rated-books-dialog';
import { bookRatingsQuery, deleteBookRatingMutation, rateBookMutation } from '@/queries/ratings';
import { DECK_FILTER_KEY, workspaceSettingQuery } from '@/queries/workspace-settings';
import { useAuth } from '@/providers/auth-provider';
import { useLibraryData } from '@/providers/library-provider';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { buildDeckQueue, filterBooks } from '@/helpers/deck';

// How many cards of the shuffled queue are handed to <DeckCards> at once: the full queue can be hundreds
// of books and the stack only ever shows `stackSize` of them.
const PAGE_SIZE = 10;

// A skip slides straight down tilting randomly: distinct from a like/dislike so it reads as "for later".
const skipExitSpec = () => ({ axis: 'y', sign: 1, rotate: (Math.random() < 0.5 ? -1 : 1) * 25 });

const Loading = () => (
    <div data-block='DeckLoading' className='flex flex-1 flex-col gap-4 p-4'>
        <Skeleton className='h-4 w-32 rounded' />
        <div className='mx-auto flex w-full max-w-sm flex-1 items-center justify-center'>
            <Skeleton className='aspect-2/3 w-full rounded-3xl' />
        </div>
    </div>
);

// Swipe right = me gusta, left = no me gusta, skip = para después (same gesture/behavior as stuffbox's Cards).
export const DeckPage = () => {
    usePageTitle('Calificar');
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const { workspaceId, books, shelves, isLoading } = useLibraryData();
    const [debug] = useSettings('debug', false);
    const ratingsQuery = useQuery(bookRatingsQuery(workspaceId));
    const defaultFilter = useQuery(workspaceSettingQuery(workspaceId, DECK_FILTER_KEY));

    const [filter, setFilter] = useState(null);
    const [filterReady, setFilterReady] = useState(false);
    const $appliedDefault = useRef(false);
    const [queue, setQueue] = useState(null);
    const [loadedCount, setLoadedCount] = useState(PAGE_SIZE);
    const [index, setIndex] = useState(0);
    const [exitSpec, setExitSpec] = useState(() => swipeExitSpec('left'));
    const [resetToken, setResetToken] = useState(0);
    const [historyOpen, setHistoryOpen] = useState(false);
    // Every rate/skip of this session, oldest first: { index, ratingId, exitSpec } (ratingId null for a skip
    // or debug vote). Undo pops from the end, so the whole session can be walked back one step at a time.
    const [actions, setActions] = useState([]);

    const rate = useMutation(rateBookMutation({ onSuccess: () => queryClient.invalidateQueries({ queryKey: ['book-ratings', workspaceId] }) }));
    const removeRating = useMutation(deleteBookRatingMutation({ onSuccess: () => queryClient.invalidateQueries({ queryKey: ['book-ratings', workspaceId] }) }));

    // The workspace's default filter is applied exactly once per visit: changing it afterwards is local.
    useEffect(() => {
        if ($appliedDefault.current || defaultFilter.isPending) return;
        $appliedDefault.current = true;
        setFilter(defaultFilter.data ?? null);
        setFilterReady(true);
    }, [defaultFilter.isPending, defaultFilter.data]);

    const ratings = ratingsQuery.data ?? [];
    const ratingsByBook = useMemo(() => {
        const map = new Map();
        ratings.forEach(rating => {
            if (!map.has(rating.book_id)) map.set(rating.book_id, { likes: [], dislikes: [] });
            map.get(rating.book_id)[rating.liked ? 'likes' : 'dislikes'].push(rating);
        });
        return map;
    }, [ratings]);
    const mine = useMemo(() => ratings.filter(rating => rating.profile_id === user?.id), [ratings, user]);
    const ratedIds = useMemo(() => new Set(mine.map(rating => rating.book_id)), [mine]);

    const owned = useMemo(() => books.filter(book => book.status === 'owned' || book.status === 'lent'), [books]);
    const scoped = useMemo(() => filterBooks(owned, filter, shelves), [owned, filter, shelves]);
    const booksById = useMemo(() => new Map(books.map(book => [book.id, book])), [books]);
    const unrated = useMemo(() => scoped.filter(book => !ratedIds.has(book.id)), [scoped, ratedIds]);
    const ratedItems = useMemo(() => mine.map(rating => ({ rating, book: booksById.get(rating.book_id) })).filter(item => item.book), [mine, booksById]);

    const ready = !isLoading && !ratingsQuery.isLoading && filterReady && Boolean(user);

    // Built once when data first arrives: rebuilding on every refetch (each vote invalidates the ratings)
    // would reshuffle the deck under the card being looked at.
    useEffect(() => {
        if (queue || !ready) return;
        setQueue(buildDeckQueue(scoped, ratedIds));
        setLoadedCount(PAGE_SIZE);
    }, [queue, ready, scoped, ratedIds]);

    // Reveals the next page when the stack is about to reach the edge of what is loaded (stackSize ahead).
    useEffect(() => {
        if (queue && index + 4 >= loadedCount && loadedCount < queue.length) setLoadedCount(count => Math.min(count + PAGE_SIZE, queue.length));
    }, [index, queue, loadedCount]);

    const resetDeck = (nextQueue = null) => {
        setQueue(nextQueue);
        setLoadedCount(PAGE_SIZE);
        setIndex(0);
        setActions([]);
        setResetToken(token => token + 1);
    };

    const handleFilterChange = next => {
        setFilter(next);
        resetDeck(null);
    };

    const rateBook = (book, liked, atIndex, spec) => {
        // Debug mode: poke at swipes/animations without polluting book_ratings with throwaway votes.
        if (debug) return setActions(items => [...items, { index: atIndex, ratingId: null, exitSpec: spec }]);
        rate.mutate(
            { workspaceId, bookId: book.id, profileId: user.id, liked },
            { onSuccess: data => setActions(items => [...items, { index: atIndex, ratingId: data.id, exitSpec: spec }]) },
        );
    };

    const handleSwipe = (swipedIndex, direction) => {
        const book = queue?.[swipedIndex];
        if (book) rateBook(book, direction === 'right', swipedIndex, swipeExitSpec(direction));
    };

    const vote = liked => {
        const book = queue?.[index];
        if (!book) return;
        const spec = swipeExitSpec(liked ? 'right' : 'left');
        rateBook(book, liked, index, spec);
        setExitSpec(spec);
        setIndex(value => value + 1);
    };

    // No rating written: moves past a book you are not sure about without it counting as rated, so it
    // resurfaces on the next reshuffle instead of being lost.
    const skip = () => {
        if (!queue?.[index]) return;
        const spec = skipExitSpec();
        setActions(items => [...items, { index, ratingId: null, exitSpec: spec }]);
        setExitSpec(spec);
        setIndex(value => value + 1);
    };

    // Takes back the last rate/skip: deletes the vote it wrote (if any) and rewinds the pointer, which is
    // exactly "put it back on top of the deck" since the queue is a static array.
    const undo = () => {
        const last = actions.at(-1);
        if (!last) return;
        if (last.ratingId) removeRating.mutate(last.ratingId);
        setExitSpec(last.exitSpec);
        setIndex(last.index);
        setActions(items => items.slice(0, -1));
    };

    // Space = skip, Cmd/Ctrl+Z = undo; ignored in the history dialog and while typing in any field.
    useEffect(() => {
        if (historyOpen) return;
        const handleKeyDown = event => {
            const target = event.target;
            if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable) return;
            if (event.code === 'Space') {
                event.preventDefault();
                skip();
            } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
                event.preventDefault();
                undo();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    });

    if (!ready || !queue) return <Loading />;

    const visibleQueue = queue.slice(0, loadedCount);
    const isExhausted = index >= queue.length;

    return (
        <div data-block='DeckPage' className='flex h-[calc(100dvh-var(--app-header-h)-4.5rem-env(safe-area-inset-bottom))] flex-col gap-3 overflow-hidden px-4 py-3 md:h-[calc(100dvh-var(--app-header-h)-1rem)]'>
            <header data-block='DeckHeader' className='flex items-center gap-2'>
                <DeckFilter value={filter} onChange={handleFilterChange} className='h-9 min-w-0 flex-1 sm:w-64 sm:flex-none' />
                <div className='ml-auto flex shrink-0 items-center gap-2'>
                    <Tooltip>
                        <TooltipTrigger render={<Button variant='outline' size='icon' className='size-9 rounded-xl' disabled={actions.length === 0} onClick={undo} />}>
                            <ArrowUUpLeftIcon />
                            <span className='sr-only'>Deshacer</span>
                        </TooltipTrigger>
                        <TooltipContent side='bottom'>Deshacer (⌘Z)</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger render={<Button variant='outline' size='icon' className='size-9 rounded-xl' onClick={() => setHistoryOpen(true)} />}>
                            <ClockCounterClockwiseIcon />
                            <span className='sr-only'>Historial</span>
                        </TooltipTrigger>
                        <TooltipContent side='bottom'>Historial</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger render={<Button variant='outline' size='icon' className='size-9 rounded-xl' onClick={() => resetDeck(buildDeckQueue(scoped, ratedIds))} />}>
                            <ShuffleIcon />
                            <span className='sr-only'>Barajar de nuevo</span>
                        </TooltipTrigger>
                        <TooltipContent side='bottom'>Barajar de nuevo ({unrated.length} sin calificar)</TooltipContent>
                    </Tooltip>
                </div>
            </header>

            {debug && (
                <div data-block='DeckDebugCounts' className='rounded-lg border border-dashed bg-muted/50 px-3 py-2 text-xs text-muted-foreground'>
                    {scoped.length} traídos · {unrated.length} sin calificar · {scoped.length - unrated.length} calificados · cola: {queue.length} · cargados: {loadedCount} · modo debug: no se guarda nada
                </div>
            )}

            <div className='mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col gap-3'>
            <Deck className='min-h-0 flex-1'>
                <DeckCards currentIndex={index} onCurrentIndexChange={setIndex} onSwipe={handleSwipe} exitSpec={exitSpec} resetToken={resetToken} stackSize={4} scale={0.06} className='size-full'>
                    {visibleQueue.map(book => (
                        <DeckBookCard key={book.id} book={book} likes={ratingsByBook.get(book.id)?.likes ?? []} dislikes={ratingsByBook.get(book.id)?.dislikes ?? []} />
                    ))}
                </DeckCards>
                {isExhausted && (
                    <DeckEmpty className='rounded-3xl border-dashed'>
                        <div className='flex flex-col items-center gap-3 p-6 text-center'>
                            <p className='font-merriweather text-lg'>{queue.length === 0 ? 'No hay libros por calificar' : 'Ya no hay más por calificar'}</p>
                            <Button variant='outline' onClick={() => resetDeck(buildDeckQueue(scoped, ratedIds))}>
                                <ShuffleIcon /> Empezar de nuevo
                            </Button>
                        </div>
                    </DeckEmpty>
                )}
            </Deck>

            <div data-block='DeckControls' className='flex items-center gap-3 pb-1'>
                <Button variant='outline' disabled={isExhausted} onClick={() => vote(false)} className='h-12 flex-1 rounded-full border-rose-500/30 text-rose-500 hover:bg-rose-500/10 [&>svg]:size-5'>
                    <ThumbsDownIcon weight='bold' /> NOPE
                </Button>
                <Button variant='outline' disabled={isExhausted} onClick={skip} className='h-12 flex-1 rounded-full text-muted-foreground hover:bg-muted [&>svg]:size-5'>
                    <ShuffleIcon weight='bold' /> SKIP
                </Button>
                <Button variant='outline' disabled={isExhausted} onClick={() => vote(true)} className='h-12 flex-1 rounded-full border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10 [&>svg]:size-5'>
                    <ThumbsUpIcon weight='bold' /> YUP
                </Button>
            </div>
            </div>

            <RatedBooksDialog
                open={historyOpen}
                onOpenChange={setHistoryOpen}
                ratedItems={ratedItems}
                unrated={unrated}
                workspaceId={workspaceId}
                profileId={user.id}
                onClearAll={() => resetDeck(null)}
            />
        </div>
    );
};
