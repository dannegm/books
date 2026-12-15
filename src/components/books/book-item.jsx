import { Link } from '@tanstack/react-router';
import { BookmarkSimpleIcon, BookOpenTextIcon, CheckCircleIcon } from '@phosphor-icons/react';
import { BookCover } from '@/components/books/book-cover';
import { BookSpine } from '@/components/books/book-spine';
import { Highlight } from '@/ui/highlight';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { useLibraryData } from '@/providers/library-provider';
import { TraitBadges } from '@/components/books/trait-chips';
import { cn } from '@/helpers/utils';

export const READING_STATUS = {
    want: { label: 'Quiero leerlo', icon: BookmarkSimpleIcon },
    reading: { label: 'Leyendo', icon: BookOpenTextIcon },
    read: { label: 'Leído', icon: CheckCircleIcon },
    dnf: { label: 'Abandonado', icon: CheckCircleIcon },
};

export const QuantityBadge = ({ quantity, className }) =>
    quantity > 1 ? (
        <span className={cn('rounded-full bg-foreground/80 px-1.5 py-0.5 text-[0.65rem] leading-none font-bold text-background', className)}>
            ×{quantity}
        </span>
    ) : null;

// Volume number for books that belong to a series; hovering it names the series.
export const VolumeBadge = ({ book, className }) =>
    book.series_index && (book.series_name || book.series_id) ? (
        <Tooltip>
            <TooltipTrigger
                render={<span className={cn('rounded-md bg-brand px-1.5 py-0.5 text-[0.65rem] leading-none font-bold text-brand-foreground shadow-sm ring-1 shadow-black/30 ring-black/20', className)} />}
            >
                {book.series_index}
                <span className='sr-only'>, volumen de {book.series_name ?? 'la serie'}</span>
            </TooltipTrigger>
            <TooltipContent side='bottom'>
                {book.series_name ?? 'Serie'} · vol. {book.series_index}
            </TooltipContent>
        </Tooltip>
    ) : null;

const ReadingBadge = ({ status }) => {
    const info = READING_STATUS[status];
    if (!info) return null;
    return (
        <span className='flex-center size-5 rounded-full bg-background text-brand shadow-sm ring-1 shadow-black/30 ring-black/20 [&>svg]:size-3.5'>
            <info.icon weight='fill' />
        </span>
    );
};

// One book in any of the three display modes (Portada / Lista / Espina).
export const BookItem = ({ book, mode = 'cover', query, className }) => {
    const { readingByBook } = useLibraryData();
    const status = readingByBook.get(book.id)?.status;

    if (mode === 'spine') {
        return (
            <Link to='/book/$id' params={{ id: book.id }} aria-label={book.title} className={cn('group block shrink-0 self-end', className)}>
                <BookSpine book={book} className='transition-[translate] duration-200 group-hover:-translate-y-1.5' />
            </Link>
        );
    }

    if (mode === 'list') {
        return (
            <Link
                to='/book/$id'
                params={{ id: book.id }}
                className={cn('flex items-center gap-3 border-b border-border/60 px-1 py-2.5 transition-colors hover:bg-brand/5', className)}
            >
                <div className='w-12 shrink-0'>
                    <BookCover book={book} />
                </div>
                <div className='min-w-0 flex-1'>
                    <p className='truncate font-merriweather text-sm'>
                        <Highlight text={book.title} query={query} />
                    </p>
                    <p className='truncate text-xs text-muted-foreground'>
                        <Highlight text={(book.authors ?? []).join(', ')} query={query} />
                    </p>
                    {book.series_name && (
                        <p className='truncate text-xs text-brand'>
                            {book.series_name}
                            {book.series_index ? ` · #${book.series_index}` : ''}
                        </p>
                    )}
                </div>
                <div className='flex shrink-0 items-center gap-1.5'>
                    <QuantityBadge quantity={book.quantity} />
                    <ReadingBadge status={status} />
                </div>
            </Link>
        );
    }

    return (
        <Link to='/book/$id' params={{ id: book.id }} aria-label={book.title} className={cn('group block', className)}>
            <BookCover book={book} className='transition-[translate,scale] duration-200 group-hover:-translate-y-1 group-hover:scale-[1.03] group-active:scale-[0.97]'>
                <QuantityBadge quantity={book.quantity} className='absolute top-1 right-1' />
                <VolumeBadge book={book} className='absolute top-2 left-2' />
                <TraitBadges book={book} className='absolute right-1 bottom-1' />
                {status && (
                    <span className='absolute bottom-1 left-1'>
                        <ReadingBadge status={status} />
                    </span>
                )}
            </BookCover>
        </Link>
    );
};
