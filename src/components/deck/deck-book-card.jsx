import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { InfoIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { DeckItem } from '@/ui/deck';
import { BookCover } from '@/components/books/book-cover';
import { DeckBookInfo } from '@/components/deck/deck-book-info';
import { RatingAvatarStack } from '@/components/deck/rating-avatar-stack';
import { PHOTO_SIZE } from '@/helpers/photos';
import { cn } from '@/helpers/utils';

// The card is just the cover; everything else lives behind the info button.
// DeckCards clones its top (draggable) child to inject a className: it must be forwarded to the DeckItem,
// or the drag-driven classes it adds are silently dropped.
const ACTION = 'flex size-9 items-center justify-center rounded-full border border-border bg-background/90 text-foreground transition-colors hover:bg-background [&>svg]:size-4';

export const DeckBookCard = ({ book, likes, dislikes, className }) => {
    const [infoOpen, setInfoOpen] = useState(false);
    // The card sits inside DeckCards' drag gesture: without stopping propagation a tap would arm the drag.
    const stop = { onPointerDown: event => event.stopPropagation(), onClick: event => event.stopPropagation() };

    return (
        <DeckItem
            data-block='DeckBookCard'
            className={cn(
                'relative size-full border-0 bg-transparent p-0 shadow-none select-none',
                className,
                // Pinned last: DeckCards' own hardcoded radius on the top card would otherwise win the merge.
                'rounded-none',
            )}
        >
            <div className='@container-[size] flex size-full items-center justify-center'>
                {/* Largest 2:3 cover that fits the free area, whichever side is the limit. */}
                <div style={{ '--cover-w': 'min(100cqw, calc(100cqh * 2 / 3))' }} className='relative w-(--cover-w) shrink-0'>
                    <BookCover book={book} size={PHOTO_SIZE.LIGHTBOX} />
                    <div className='absolute top-2 right-2 z-10 flex flex-col gap-1.5'>
                        <button type='button' aria-label='Información del libro' onClick={event => { event.stopPropagation(); setInfoOpen(true); }} onPointerDown={stop.onPointerDown} className={ACTION}>
                            <InfoIcon weight='bold' />
                        </button>
                        <Link to='/book/$id/edit' params={{ id: book.id }} aria-label='Editar' {...stop} className={ACTION}>
                            <PencilSimpleIcon weight='bold' />
                        </Link>
                    </div>
                    <div className='pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between p-1'>
                        <div className='pointer-events-auto'>
                            <RatingAvatarStack ratings={dislikes} tone='dislike' />
                        </div>
                        <div className='pointer-events-auto'>
                            <RatingAvatarStack ratings={likes} tone='like' />
                        </div>
                    </div>
                </div>
            </div>
            <DeckBookInfo book={book} open={infoOpen} onOpenChange={setInfoOpen} />
        </DeckItem>
    );
};
