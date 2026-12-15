import { useMemo, useState } from 'react';
import { PlusIcon, StackIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { ShelfRow, StandSection } from '@/components/stands/stand-sections';
import { StandFormDialog } from '@/components/stands/stand-form-dialog';
import { useLibraryData } from '@/providers/library-provider';
import { sortByShelfOrder } from '@/helpers/library';

export const groupBooksByShelf = books => {
    const map = new Map();
    books.forEach(book => {
        const key = book.shelf_id ?? '__none';
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(book);
    });
    return map;
};

// Stands tab: a vertical stack of stands; each repisa is a horizontally scrolling row,
// then a final "Sin ubicar" row. No A–Z rail here.
export const StandsView = ({ books, mode }) => {
    const { stands, shelves } = useLibraryData();
    const [createOpen, setCreateOpen] = useState(false);
    const booksByShelf = useMemo(() => groupBooksByShelf(books), [books]);
    const unplaced = booksByShelf.get('__none') ?? [];

    return (
        <div data-block='StandsView' className='flex flex-col gap-4'>
            {stands.length === 0 && (
                <Empty className='border'>
                    <EmptyHeader>
                        <EmptyMedia variant='icon'>
                            <StackIcon />
                        </EmptyMedia>
                        <EmptyTitle className='font-merriweather'>Aún no tienes libreros</EmptyTitle>
                        <EmptyDescription>Crea un librero con sus repisas para acomodar tus libros visualmente.</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button onClick={() => setCreateOpen(true)}>
                            <PlusIcon /> Crear librero
                        </Button>
                    </EmptyContent>
                </Empty>
            )}
            {stands.map(stand => (
                <StandSection key={stand.id} stand={stand} shelves={shelves.filter(shelf => shelf.stand_id === stand.id)} booksByShelf={booksByShelf} mode={mode} />
            ))}
            {unplaced.length > 0 && (
                <section className='flex flex-col gap-2 rounded-2xl border border-dashed border-border p-3'>
                    <ShelfRow title='Sin ubicar' books={sortByShelfOrder(unplaced)} mode={mode} />
                </section>
            )}
            {stands.length > 0 && (
                <Button variant='outline' className='self-start' onClick={() => setCreateOpen(true)}>
                    <PlusIcon /> Nuevo librero
                </Button>
            )}
            <StandFormDialog open={createOpen} onOpenChange={setCreateOpen} />
        </div>
    );
};
