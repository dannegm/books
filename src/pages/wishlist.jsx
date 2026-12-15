import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BarcodeIcon, HeartIcon, PencilSimpleLineIcon, ShoppingCartIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { BookFormSheet } from '@/components/books/book-form-sheet';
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
    const [addOpen, setAddOpen] = useState(false);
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
            <header className='flex items-center justify-between gap-2'>
                <h1 className='font-merriweather text-2xl'>Deseos</h1>
                <div className='flex items-center gap-2'>
                    <DisplayModeToggle value={mode} onChange={setMode} />
                    <Button variant='outline' size='sm' render={<Link to='/scan' search={{ status: 'wishlist' }} />} nativeButton={false}>
                        <BarcodeIcon /> Escanear
                    </Button>
                    <Button size='sm' onClick={() => setAddOpen(true)}>
                        <PencilSimpleLineIcon /> A mano
                    </Button>
                </div>
            </header>

            {wishlist.length === 0 ? (
                <Empty className='border'>
                    <EmptyHeader>
                        <EmptyMedia variant='icon'>
                            <HeartIcon />
                        </EmptyMedia>
                        <EmptyTitle className='font-merriweather'>Nada en tu lista de deseos</EmptyTitle>
                        <EmptyDescription>Escanea o agrega los libros que quieres conseguir.</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button onClick={() => setAddOpen(true)}>Agregar</Button>
                    </EmptyContent>
                </Empty>
            ) : (
                <BookGrid
                    books={wishlist}
                    mode={mode}
                    renderExtra={book => (
                        <Button variant='secondary' size='xs' onClick={() => markOwned(book)}>
                            <ShoppingCartIcon /> Ya lo tengo
                        </Button>
                    )}
                />
            )}

            {archived.length > 0 && (
                <section className='flex flex-col gap-2'>
                    <h2 className='font-merriweather text-sm text-muted-foreground'>Vendidos y perdidos</h2>
                    <BookGrid books={archived} mode='list' />
                </section>
            )}

            <BookFormSheet open={addOpen} onOpenChange={setAddOpen} initial={{ status: 'wishlist' }} />
        </div>
    );
};
