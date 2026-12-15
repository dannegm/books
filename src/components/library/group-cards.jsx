import { Link } from '@tanstack/react-router';
import { BookOpenIcon, CaretRightIcon } from '@phosphor-icons/react';
import { AuthorAvatar } from '@/components/authors/author-avatar';
import { Highlight } from '@/ui/highlight';
import { cn } from '@/helpers/utils';

export const CountPill = ({ count, className }) => (
    <span className={cn('inline-flex items-center gap-1 rounded-full border border-brand/15 bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand tabular-nums [&>svg]:size-3', className)}>
        <BookOpenIcon weight='fill' />
        {count} {count === 1 ? 'libro' : 'libros'}
    </span>
);

// Autores: rounded-2xl card, avatar, count pill (bookworms' AuthorCard).
export const AuthorCard = ({ author, query }) => (
    <Link
        to='/author/$key'
        params={{ key: author.key }}
        className='surface-paper-link flex min-w-0 flex-col items-center gap-3 rounded-2xl p-4 text-center'
    >
        <AuthorAvatar name={author.name} className='size-20 shadow-md shadow-black/15 ring-2 ring-background' />
        <p className='line-clamp-2 font-merriweather text-sm leading-snug'>
            <Highlight text={author.name} query={query} />
        </p>
        <CountPill count={author.books.length} />
    </Link>
);

// Series: numbered hairline row (bookworms' SerieRow).
export const SerieRow = ({ serie, index, query }) => {
    const isLoose = serie.key === '__none';
    return (
        <Link
            to='/serie/$key'
            params={{ key: serie.key }}
            className='group flex items-center gap-4 rounded-xl border-b border-border/60 px-1 py-3 transition-colors hover:bg-brand/5'
        >
            <span className='w-10 shrink-0 text-right font-merriweather text-2xl text-brand/30 tabular-nums transition-colors group-hover:text-brand/60'>{String(index + 1).padStart(2, '0')}</span>
            <div className='min-w-0 flex-1'>
                <p className={cn('truncate font-merriweather', { 'text-muted-foreground italic': isLoose })}>
                    <Highlight text={serie.name} query={query} />
                </p>
                <CountPill count={serie.books.length} className='mt-1' />
            </div>
            <CaretRightIcon className='mr-1 size-4 text-muted-foreground transition-transform group-hover:translate-x-1' />
        </Link>
    );
};

// Tags: card with a "grow" brand bar proportional to the book count (bookworms' SerieCard).
export const TagCard = ({ tag, maxCount, query }) => {
    const isLoose = tag.key === '__none';
    return (
        <Link
            to='/tag/$id'
            params={{ id: tag.key }}
            className='surface-paper-link group flex min-w-0 flex-col gap-2.5 rounded-2xl p-4'
        >
            <p className={cn('truncate font-merriweather', { 'text-muted-foreground italic': isLoose })}>
                <Highlight text={tag.name} query={query} />
            </p>
            <div className='surface-inset h-1.5 w-full overflow-hidden rounded-full'>
                <div style={{ '--grow': `${Math.max(8, (tag.books.length / maxCount) * 100)}%` }} className='h-full w-(--grow) rounded-full bg-brand transition-[width]' />
            </div>
            <CountPill count={tag.books.length} className='self-start' />
        </Link>
    );
};
