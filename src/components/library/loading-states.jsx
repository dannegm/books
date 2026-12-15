import { Skeleton } from '@/ui/skeleton';

const repeat = (count, render) => Array.from({ length: count }, (_, index) => render(index));

// Content-shaped placeholders: each one mirrors the layout of the view it stands in for.

const COVER_GRID = 'grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8';

export const BookGridSkeleton = ({ count = 12, className }) => (
    <div data-block='BookGridSkeleton' className={className ?? COVER_GRID}>
        {repeat(count, index => (
            <Skeleton key={index} className='aspect-book w-full rounded-lg' />
        ))}
    </div>
);

const ShelfSkeleton = ({ books }) => (
    <div className='flex flex-col gap-1.5'>
        <Skeleton className='h-3 w-24' />
        <div className='flex items-end gap-1.5 overflow-hidden px-1 pt-2'>
            {repeat(books, index => (
                <Skeleton key={index} className='aspect-book w-20 shrink-0 rounded-sm' />
            ))}
        </div>
        <Skeleton className='h-2 w-full rounded-full' />
    </div>
);

// Stands tab: a stand heading and its repisas (a row of covers resting on a plank).
export const StandsSkeleton = () => (
    <div data-block='StandsSkeleton' className='flex flex-col gap-6 pt-4'>
        <div className='flex flex-col gap-4'>
            <Skeleton className='h-6 w-40' />
            <ShelfSkeleton books={8} />
            <ShelfSkeleton books={6} />
        </div>
        <div className='flex flex-col gap-2 rounded-2xl border border-dashed border-border p-3'>
            <ShelfSkeleton books={5} />
        </div>
    </div>
);

// Autores: avatar cards.
export const AuthorsSkeleton = () => (
    <div data-block='AuthorsSkeleton' className='grid grid-cols-1 gap-3 pt-4 min-[30rem]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
        {repeat(12, index => (
            <div key={index} className='flex items-center gap-3 surface-paper rounded-2xl p-3'>
                <Skeleton className='size-14 shrink-0 rounded-full' />
                <div className='flex flex-1 flex-col gap-2'>
                    <Skeleton className='h-4 w-3/4' />
                    <Skeleton className='h-3 w-1/3' />
                </div>
            </div>
        ))}
    </div>
);

// Series: numbered rows with a strip of small covers.
export const SeriesSkeleton = () => (
    <div data-block='SeriesSkeleton' className='flex flex-col gap-4 pt-4'>
        {repeat(4, index => (
            <div key={index} className='flex flex-col gap-2 border-b border-border/60 pb-4'>
                <Skeleton className='h-5 w-48' />
                <div className='flex gap-2 overflow-hidden'>
                    {repeat(6, cover => (
                        <Skeleton key={cover} className='aspect-book w-16 shrink-0 rounded-md' />
                    ))}
                </div>
            </div>
        ))}
    </div>
);

// Tags: compact tiles with a name, a bar and a count pill.
export const CardsSkeleton = () => (
    <div data-block='CardsSkeleton' className='grid grid-cols-2 gap-3 pt-4 min-[30rem]:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'>
        {repeat(10, index => (
            <div key={index} className='flex flex-col gap-3 surface-paper rounded-2xl p-3.5'>
                <Skeleton className='h-4 w-2/3' />
                <Skeleton className='h-1 w-full rounded-full' />
                <Skeleton className='h-5 w-16 rounded-full' />
            </div>
        ))}
    </div>
);

// Editoriales, traductores: single-line rows.
export const RowsSkeleton = () => (
    <div data-block='RowsSkeleton' className='grid gap-2 pt-4 md:grid-cols-2'>
        {repeat(8, index => (
            <Skeleton key={index} className='h-12 w-full rounded-xl' />
        ))}
    </div>
);

const SKELETONS = {
    books: () => <BookGridSkeleton className={`${COVER_GRID} pt-4`} />,
    authors: AuthorsSkeleton,
    stands: StandsSkeleton,
    series: SeriesSkeleton,
    tags: CardsSkeleton,
    publishers: RowsSkeleton,
    translators: RowsSkeleton,
};

// The home body while the library loads: matches the selected tab.
export const LibraryLoading = ({ view }) => {
    const Skeletons = SKELETONS[view] ?? SKELETONS.books;
    return <Skeletons />;
};

// Book detail: hero sheet (cover + title block), then the two columns of sections.
export const BookDetailSkeleton = () => (
    <div data-block='BookDetailSkeleton' className='mx-auto flex max-w-4xl flex-col gap-4 px-4 pt-6'>
        <div className='surface-paper flex flex-col gap-5 rounded-3xl p-5 sm:flex-row sm:p-7'>
            <Skeleton className='aspect-book mx-auto w-40 shrink-0 rounded-md sm:mx-0 sm:w-52' />
            <div className='flex flex-1 flex-col items-center gap-3 pt-2 sm:items-start'>
                <Skeleton className='h-8 w-3/4' />
                <Skeleton className='h-4 w-1/2' />
                <Skeleton className='h-6 w-28 rounded-full' />
                <div className='flex gap-2 pt-2'>
                    <Skeleton className='h-6 w-16 rounded-full' />
                    <Skeleton className='h-6 w-20 rounded-full' />
                </div>
            </div>
        </div>
        <div className='grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'>
            <div className='flex flex-col gap-4'>
                <Skeleton className='h-28 w-full rounded-2xl' />
                <Skeleton className='h-40 w-full rounded-2xl' />
            </div>
            <div className='flex flex-col gap-4'>
                <Skeleton className='h-32 w-full rounded-2xl' />
                <Skeleton className='h-24 w-full rounded-2xl' />
            </div>
        </div>
    </div>
);
