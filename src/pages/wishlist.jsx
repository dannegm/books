import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CaretDownIcon, HeartIcon, PlusIcon, ShoppingCartIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { BookGrid } from '@/components/library/book-grid';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/ui/collapsible';
import { AddBookMenu, DisplayModeToggle } from '@/components/library/library-header';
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
        <div data-block='WishlistPage' className='mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-6'>
            <header data-block='WishlistHeader' className='sticky top-(--app-header-h) z-20 -mx-4 flex items-center gap-2 border-b border-border/60 bg-background px-4 py-2.5'>
                <div className='min-w-0 flex-1'>
                    <h1 className='font-merriweather text-xl leading-tight font-bold'>Deseos</h1>
                    <p className='truncate text-xs text-muted-foreground'>
                        {wishlist.length > 0 ? `${wishlist.length} ${wishlist.length === 1 ? 'libro por conseguir' : 'libros por conseguir'}` : 'Lo que quieres conseguir'}
                    </p>
                </div>
                <DisplayModeToggle value={mode} onChange={setMode} />
                <AddBookMenu onManual={openNew} scanSearch={{ status: 'wishlist' }} />
            </header>

            {wishlist.length === 0 ? (
                <Empty>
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
                        <Button variant='outline' size='xs' className='w-full' onClick={() => markOwned(book)}>
                            <ShoppingCartIcon /> Ya lo tengo
                        </Button>
                    )}
                />
            )}

            {archived.length > 0 && (
                <Collapsible data-block='WishlistArchive' className='flex flex-col gap-2'>
                    <CollapsibleTrigger className='group flex items-center gap-2 border-b border-border/60 pb-2 text-left font-merriweather text-sm font-bold text-muted-foreground outline-none hover:text-foreground'>
                        Vendidos y perdidos
                        <span className='font-sans text-xs font-normal tabular-nums'>{archived.length}</span>
                        <CaretDownIcon className='ml-auto size-4 transition-transform group-data-panel-open:rotate-180' />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                        <BookGrid books={archived} mode='list' />
                    </CollapsibleContent>
                </Collapsible>
            )}
        </div>
    );
};
