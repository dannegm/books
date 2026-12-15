import { Link } from '@tanstack/react-router';
import { BookOpenIcon, CaretRightIcon } from '@phosphor-icons/react';
import { BookCover } from '@/components/books/book-cover';
import { AuthorAvatar } from '@/components/authors/author-avatar';
import { Highlight } from '@/ui/highlight';
import { cn } from '@/helpers/utils';

export const CountPill = ({ count, className }) => (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand tabular-nums [&>svg]:size-3', className)}>
        <BookOpenIcon weight='fill' />
        {count} {count === 1 ? 'libro' : 'libros'}
    </span>
);

// Autores: horizontal card (avatar, name, count). Same anatomy as the author skeleton.
export const AuthorCard = ({ author, query }) => (
    <Link
        to='/author/$key'
        params={{ key: author.key }}
        className='surface-paper-link flex min-w-0 items-center gap-3 rounded-2xl p-3'
    >
        <AuthorAvatar name={author.name} className='size-14 shrink-0' />
        <div className='flex min-w-0 flex-1 flex-col items-start gap-1.5'>
            <p className='line-clamp-2 font-merriweather text-sm leading-snug'>
                <Highlight text={author.name} query={query} />
            </p>
            <CountPill count={author.books.length} />
        </div>
    </Link>
);

const byVolume = (a, b) => (a.series_index ?? 999) - (b.series_index ?? 999);

// Series: numbered hairline row with a strip of the first covers (md+) and the count.
export const SerieRow = ({ serie, index, query }) => {
    const isLoose = serie.key === '__none';
    const preview = [...serie.books].sort(byVolume).slice(0, 6);
    return (
        <Link
            to='/serie/$key'
            params={{ key: serie.key }}
            className='group flex items-center gap-3 rounded-xl border-b border-border/60 px-1 py-3 transition-colors hover:bg-brand/5 sm:gap-4'
        >
            <span className='w-8 shrink-0 text-right font-merriweather text-xl text-brand/40 tabular-nums transition-colors group-hover:text-brand sm:w-10 sm:text-2xl'>{String(index + 1).padStart(2, '0')}</span>
            <div className='min-w-0 flex-1'>
                <p className={cn('truncate font-merriweather', { 'text-muted-foreground italic': isLoose })}>
                    <Highlight text={serie.name} query={query} />
                </p>
                <CountPill count={serie.books.length} className='mt-1' />
            </div>
            <div className='hidden shrink-0 gap-1.5 md:flex'>
                {preview.map(book => (
                    <div key={book.id} className='w-9'>
                        <BookCover book={book} />
                    </div>
                ))}
            </div>
            <CaretRightIcon className='size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
        </Link>
    );
};

// Tags: compact tile, name + count.
export const TagCard = ({ tag, query }) => {
    const isLoose = tag.key === '__none';
    return (
        <Link
            to='/tag/$id'
            params={{ id: tag.key }}
            className='surface-paper-link group flex min-w-0 flex-col gap-2 rounded-2xl p-3.5'
        >
            <p className={cn('truncate font-merriweather text-sm', { 'text-muted-foreground italic': isLoose })}>
                <Highlight text={tag.name} query={query} />
            </p>
            <CountPill count={tag.books.length} className='self-start' />
        </Link>
    );
};
