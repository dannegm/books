import { Link } from '@tanstack/react-router';
import { CaretRightIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { BookItem } from '@/components/books/book-item';
import { Button } from '@/ui/button';
import { Plank, StandFrame, useStandSkin } from '@/components/stands/stand-frame';
import { getBookScale } from '@/helpers/book-shape';
import { sortByShelfOrder } from '@/helpers/library';
import { cn } from '@/helpers/utils';

// One repisa: a horizontally scrolling row of books (vertical scroll stays with the page) resting on a plank.
export const ShelfRow = ({ title, books, mode, className }) => {
    const skin = useStandSkin();
    return (
        <div data-block='ShelfRow' className={cn('flex flex-col', { 'gap-1.5': !skin }, className)}>
            {title && !skin && <p className='px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase'>{title}</p>}
            <div aria-label={title} className={cn('flex touch-pan-x touch-pan-y items-end gap-1.5 overflow-x-auto overflow-y-hidden px-1 pt-2 [scrollbar-width:none]', { 'min-h-28 px-3 pt-5': skin })}>
                {books.length === 0 && <p className='self-center rounded-full bg-background/75 px-3 py-1 text-xs text-muted-foreground italic'>Repisa vacía</p>}
                {books.map(book => (
                    <div key={book.id} style={{ '--book-w': `${5 * getBookScale(book)}rem` }} className={cn('shrink-0', { 'w-(--book-w)': mode !== 'spine', 'pb-2': mode !== 'spine' && !skin, 'rounded-[2px] shadow-[0_0.2rem_0.35rem_rgb(0_0_0/0.35)]': skin })}>
                        <BookItem book={book} mode={mode === 'spine' ? 'spine' : 'cover'} />
                    </div>
                ))}
            </div>
            <Plank />
        </div>
    );
};

export const shelfLabel = (shelf, index) => shelf.name || `Repisa ${index + 1}`;

export const StandSection = ({ stand, shelves, booksByShelf, mode, showEdit = true }) => {
    const total = shelves.reduce((sum, shelf) => sum + (booksByShelf.get(shelf.id)?.length ?? 0), 0);
    return (
        <section data-block='StandSection' className='flex flex-col gap-2'>
            <header className='flex items-center justify-between gap-2'>
                <Link to='/stand/$id' params={{ id: stand.id }} className='group flex min-w-0 items-center gap-2'>
                    <h2 className='truncate font-merriweather text-lg'>{stand.name}</h2>
                    <span className='text-xs text-muted-foreground'>{total}</span>
                    <CaretRightIcon className='size-4 text-muted-foreground transition-transform group-hover:translate-x-1' />
                </Link>
                {showEdit && (
                    <Button variant='ghost' size='icon-sm' render={<Link to='/stand/$id' params={{ id: stand.id }} search={{ edit: 1 }} />} nativeButton={false} aria-label='Editar librero'>
                        <PencilSimpleIcon />
                    </Button>
                )}
            </header>
            <StandFrame style={stand.style}>
                {shelves.map((shelf, index) => (
                    <ShelfRow key={shelf.id} title={shelfLabel(shelf, index)} books={sortByShelfOrder(booksByShelf.get(shelf.id) ?? [])} mode={mode} />
                ))}
            </StandFrame>
        </section>
    );
};
