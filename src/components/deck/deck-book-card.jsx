import { Link } from '@tanstack/react-router';
import { BooksIcon, PencilSimpleIcon, StackIcon } from '@phosphor-icons/react';
import { DeckItem } from '@/ui/deck';
import { BookCover } from '@/components/books/book-cover';
import { RatingAvatarStack } from '@/components/deck/rating-avatar-stack';
import { useLibraryData } from '@/providers/library-provider';
import { PHOTO_SIZE } from '@/helpers/photos';
import { cn } from '@/helpers/utils';

// DeckCards clones its top (draggable) child to inject a className: it must be forwarded to the DeckItem,
// or the drag-driven classes it adds are silently dropped.
export const DeckBookCard = ({ book, likes, dislikes, className, showLocation = true }) => {
    const { tagsById, shelvesById, standsById } = useLibraryData();
    const tags = (book.book_tags ?? []).map(row => tagsById.get(row.tag_id)).filter(Boolean).slice(0, 3);
    const shelf = book.shelf_id ? shelvesById.get(book.shelf_id) : null;
    const stand = shelf ? standsById.get(shelf.stand_id) : null;

    return (
        <DeckItem
            data-block='DeckBookCard'
            className={cn(
                'relative flex size-full flex-col gap-3 overflow-hidden border-border/40 bg-card p-4 shadow-xl shadow-black/15 ring-1 ring-foreground/5 select-none',
                className,
                // Pinned last: DeckCards' own hardcoded radius on the top card would otherwise win the merge.
                'rounded-3xl',
            )}
        >
            <div className='@container-[size] relative flex min-h-0 w-full flex-1 items-center justify-center'>
                {/* Largest 2:3 cover that fits the free area, whichever side is the limit. */}
                <BookCover book={book} size={PHOTO_SIZE.LIGHTBOX} style={{ '--cover-w': 'min(100cqw, calc(100cqh * 2 / 3))' }} className='w-(--cover-w) shrink-0' />
                <Link
                    to='/book/$id/edit'
                    params={{ id: book.id }}
                    aria-label='Editar'
                    // The card sits inside DeckCards' drag gesture: without stopping propagation a tap would arm the drag.
                    onPointerDown={event => event.stopPropagation()}
                    onClick={event => event.stopPropagation()}
                    className='absolute top-1 right-1 z-10 flex size-8 items-center justify-center rounded-full bg-background/80 text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-background [&>svg]:size-4'
                >
                    <PencilSimpleIcon weight='bold' />
                </Link>
                <div className='pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between'>
                    <div className='pointer-events-auto'>
                        <RatingAvatarStack ratings={dislikes} tone='dislike' />
                    </div>
                    <div className='pointer-events-auto'>
                        <RatingAvatarStack ratings={likes} tone='like' />
                    </div>
                </div>
            </div>

            <div className='flex flex-col gap-1.5'>
                <div className='min-w-0'>
                    <p className='truncate font-merriweather text-lg leading-tight'>{book.title}</p>
                    <p className='truncate text-sm text-muted-foreground'>{(book.authors ?? []).join(', ') || 'Autor desconocido'}</p>
                </div>
                <div className='flex flex-wrap items-center gap-1.5 text-xs'>
                    {book.series_name && (
                        <span className='inline-flex max-w-full items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 font-medium text-brand [&>svg]:size-3'>
                            <BooksIcon />
                            <span className='truncate'>
                                {book.series_name}
                                {book.series_index ? ` · #${book.series_index}` : ''}
                            </span>
                        </span>
                    )}
                    {tags.map(tag => (
                        <span key={tag.id} className='max-w-[40%] truncate rounded-full bg-muted px-2 py-0.5 text-muted-foreground'>
                            {tag.name}
                        </span>
                    ))}
                    {showLocation && (
                        <span className='inline-flex min-w-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-muted-foreground [&>svg]:size-3'>
                            <StackIcon />
                            <span className='truncate'>{shelf ? `${stand?.name ?? 'Librero'} · ${shelf.name || 'Repisa'}` : 'Sin ubicar'}</span>
                        </span>
                    )}
                    {book.quantity > 1 && <span className='ml-auto text-muted-foreground'>×{book.quantity}</span>}
                </div>
            </div>
        </DeckItem>
    );
};
