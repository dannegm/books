import { Breadcrumbs, HOME_CRUMB } from '@/components/layout/breadcrumbs';
import { useRouter, useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { Button } from '@/ui/button';
import { Skeleton } from '@/ui/skeleton';
import { BookFormSheet } from '@/components/books/book-form-sheet';
import { useLibraryData } from '@/providers/library-provider';
import { usePageTitle } from '@/hooks/use-page-title';

// Editing / adding a book is a full page (not a modal). Cancel goes back; saving lands on the book.
const useLeave = () => {
    const router = useRouter();
    const navigate = useNavigate();
    return {
        back: fallback => (router.history.canGoBack() ? router.history.back() : navigate(fallback)),
        toBook: id => navigate({ to: '/book/$id', params: { id }, replace: true }),
    };
};

export const BookEditPage = () => {
    usePageTitle('Editar libro');
    const { id } = useParams({ strict: false });
    const { booksById, isLoading } = useLibraryData();
    const { back } = useLeave();
    const book = booksById.get(id);

    if (isLoading) {
        return (
            <div className='mx-auto flex max-w-2xl flex-col gap-4 p-4'>
                <Skeleton className='h-8 w-48' />
                <Skeleton className='h-64 w-full rounded-2xl' />
            </div>
        );
    }
    if (!book) {
        return (
            <div className='mx-auto flex max-w-2xl flex-col items-center gap-3 p-10 text-center'>
                <p className='font-merriweather text-lg'>No encontramos este libro</p>
                <Button variant='outline' onClick={() => back({ to: '/' })}>
                    Volver
                </Button>
            </div>
        );
    }

    return (
        <>
            <div className='mx-auto max-w-2xl px-4'>
                <Breadcrumbs trail={[HOME_CRUMB, { label: book.title, to: '/book/$id', params: { id } }, { label: 'Editar' }]} />
            </div>
            <BookFormSheet
                key={book.id}
                page
                initial={book}
                initialTagIds={(book.book_tags ?? []).map(row => row.tag_id)}
                onCancel={() => back({ to: '/book/$id', params: { id } })}
                onSaved={() => back({ to: '/book/$id', params: { id } })}
            />
        </>
    );
};

export const BookNewPage = () => {
    usePageTitle('Nuevo libro');
    const { status } = useSearch({ strict: false });
    const { back, toBook } = useLeave();

    return (
        <>
            <div className='mx-auto max-w-2xl px-4'>
                <Breadcrumbs trail={[HOME_CRUMB, { label: 'Nuevo libro' }]} />
            </div>
            <BookFormSheet page initial={status ? { status } : {}} onCancel={() => back({ to: '/' })} onSaved={({ id }) => toBook(id)} />
        </>
    );
};
