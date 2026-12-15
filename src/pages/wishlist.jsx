import { Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BarcodeIcon, HeartIcon, PencilSimpleLineIcon, PlusIcon, ShoppingCartIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { BookGrid } from '@/components/library/book-grid';
import { DisplayModeToggle } from '@/components/library/library-header';
import { updateBookMutation } from '@/queries/books';
import { useLibraryData } from '@/providers/library-provider';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { sortBooksByTitle } from '@/helpers/library';

export const WishlistPage = () => {
    usePageTitle('Deseos');
    const queryClient = useQueryClient();
    const { workspaceId, books } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const navigate = useNavigate();
    const openNew = () => navigate({ to: '/book/new', search: { status: 'wishlist' } });
    const update = useMutation(updateBookMutation());

    const wishlist = sortBooksByTitle(books.filter(book => book.status === 'wishlist'));
    const archived = sortBooksByTitle(books.filter(book => book.status === 'sold' || book.status === 'lost'));

    const markOwned = async book => {
        await update.mutateAsync({ id: book.id, patch: { status: 'owned' } });
        await queryClient.invalidateQueries({ queryKey: ['books', workspaceId] });
        toast.success(`“${book.title}” ya está en tu biblioteca`);
    };

    return (
        <div data-block='WishlistPage' className='mx-auto flex max-w-5xl flex-col gap-6 px-4 py-4'>
            <header data-block='WishlistHeader' className='engraved flex items-center justify-between gap-2 pb-3'>
                <div className='flex items-baseline gap-2'>
                    <h1 className='text-emboss font-merriweather text-2xl font-bold'>Deseos</h1>
                    {wishlist.length > 0 && <span className='font-merriweather text-sm text-muted-foreground tabular-nums'>{wishlist.length}</span>}
                </div>
                <div className='flex items-center gap-2'>
                    <DisplayModeToggle value={mode} onChange={setMode} />
                    <Button variant='outline' className='h-10 rounded-xl' aria-label='Escanear' render={<Link to='/scan' search={{ status: 'wishlist' }} />} nativeButton={false}>
                        <BarcodeIcon /> <span className='hidden sm:inline'>Escanear</span>
                    </Button>
                    <Button className='h-10 rounded-xl' aria-label='A mano' onClick={openNew}>
                        <PencilSimpleLineIcon /> <span className='hidden sm:inline'>A mano</span>
                    </Button>
                </div>
            </header>

            {wishlist.length === 0 ? (
                <Empty className='border'>
                    <EmptyHeader>
                        <EmptyMedia variant='icon'>
                            <HeartIcon />
                        </EmptyMedia>
                        <EmptyTitle>Nada en tu lista de deseos</EmptyTitle>
                        <EmptyDescription>Escanea o agrega libros que quieres conseguir.</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button onClick={openNew}>
                            <PlusIcon /> Agregar
                        </Button>
                    </EmptyContent>
                </Empty>
            ) : (
                <BookGrid
                    books={wishlist}
                    mode={mode}
                    renderExtra={book => (
                        <Button variant='outline' size='xs' onClick={() => markOwned(book)}>
                            <ShoppingCartIcon /> Ya lo tengo
                        </Button>
                    )}
                />
            )}

            {archived.length > 0 && (
                <section className='flex flex-col gap-2'>
                    <h2 className='engraved pb-2 font-merriweather text-sm font-bold text-muted-foreground'>Vendidos y perdidos</h2>
                    <BookGrid books={archived} mode='list' />
                </section>
            )}

        </div>
    );
};
