import { BookItem } from '@/components/books/book-item';
import { cn } from '@/helpers/utils';

// Non-virtualized grid for small collections (author / serie / tag pages, wishlist, trays).
export const BookGrid = ({ books, mode = 'cover', query, className, renderExtra }) => {
    if (mode === 'list') {
        return (
            <div className={cn('grid gap-x-8 lg:grid-cols-2', className)}>
                {books.map(book => (
                    <div key={book.id} className='flex min-w-0 items-center gap-2 border-b border-border/60'>
                        <BookItem book={book} mode='list' query={query} className='min-w-0 flex-1 border-b-0' />
                        {renderExtra && <div className='shrink-0'>{renderExtra(book)}</div>}
                    </div>
                ))}
            </div>
        );
    }
    if (mode === 'spine') {
        return (
            <div className={cn('flex flex-wrap items-end gap-1 border-b border-border pt-3', className)}>
                {books.map(book => (
                    <BookItem key={book.id} book={book} mode='spine' />
                ))}
            </div>
        );
    }
    return (
        <div className={cn('grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8', className)}>
            {books.map(book => (
                <div key={book.id} className='flex min-w-0 flex-col gap-1'>
                    <BookItem book={book} mode='cover' query={query} />
                    {renderExtra?.(book)}
                </div>
            ))}
        </div>
    );
};
