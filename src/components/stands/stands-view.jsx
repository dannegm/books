import { useMemo, useState } from 'react';
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { CaretDownIcon, PlusIcon, StackIcon } from '@phosphor-icons/react';
import { BookItem } from '@/components/books/book-item';
import { Button } from '@/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { ShelfRow, StandSection, TraySection } from '@/components/stands/stand-sections';
import { StandFormDialog } from '@/components/stands/stand-form-dialog';
import { useLibraryData } from '@/providers/library-provider';
import { DropFeedbackProvider, PlacedProvider, bookDropCollision, dragClickGuard, useDropFeedbackState, usePlacedState } from '@/components/stands/drop-feedback';
import { useSettings } from '@/hooks/use-settings';
import { useEdgeAutoScroll } from '@/hooks/use-edge-autoscroll';
import { TRAY, useBookMoves } from '@/hooks/use-book-moves';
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
    const { stands, shelves, books: allBooks } = useLibraryData();
    const [createOpen, setCreateOpen] = useState(false);
    const [activeId, setActiveId] = useState(null);
    const [collapsedIds, setCollapsedIds] = useSettings('collapsedStands', []);
    const allCollapsed = stands.length > 0 && stands.every(stand => collapsedIds.includes(stand.id));
    const booksByShelf = useMemo(() => groupBooksByShelf(books), [books]);
    const unplaced = booksByShelf.get('__none') ?? [];

    // Ordering is always computed against the full library (a search may hide siblings of the drop spot).
    const owned = useMemo(() => allBooks.filter(book => book.status === 'owned' || book.status === 'lent'), [allBooks]);
    const byContainer = useMemo(() => {
        const map = new Map([[TRAY, []], ...shelves.map(shelf => [shelf.id, []])]);
        owned.forEach(book => map.get(book.shelf_id ?? TRAY)?.push(book));
        map.forEach((list, key) => map.set(key, sortByShelfOrder(list)));
        return map;
    }, [owned, shelves]);
    const { moveTo, resolveDrop } = useBookMoves(byContainer);
    useEdgeAutoScroll(Boolean(activeId));
    const { placedId, markPlaced } = usePlacedState();
    const { feedback, track, clear } = useDropFeedbackState({ resolveDrop, owned, mode });

    // Mouse: short drag. Touch: ~250 ms long-press so scrolling the shelf still works.
    const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }));

    const handleDragEnd = ({ active, over }) => {
        dragClickGuard.end();
        setActiveId(null);
        clear();
        if (!over) return;
        const drop = resolveDrop(active, over, [active.id], owned);
        if (!drop) return;
        markPlaced(String(active.id));
        moveTo([active.id], drop.containerId, drop.index);
    };
    const activeBook = activeId ? owned.find(book => book.id === activeId) : null;

    return (
        <DndContext autoScroll={false} sensors={sensors} collisionDetection={bookDropCollision} onDragStart={({ active }) => {
            dragClickGuard.start();
            setActiveId(String(active.id));
        }} onDragMove={track} onDragEnd={handleDragEnd} onDragCancel={() => {
            dragClickGuard.end();
            setActiveId(null);
            clear();
        }}>
        <DropFeedbackProvider value={feedback}>
        <PlacedProvider value={placedId}>
        <div data-block='StandsView' data-dragging={Boolean(activeId)} className='group/dnd flex flex-col gap-4'>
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
                <StandSection key={stand.id} stand={stand} shelves={shelves.filter(shelf => shelf.stand_id === stand.id)} booksByShelf={booksByShelf} mode={mode} draggable collapsible />
            ))}
            {(unplaced.length > 0 || stands.length > 0) && (
                <TraySection containerId={TRAY} className='flex flex-col gap-2 rounded-2xl border border-dashed border-border p-3'>
                    <ShelfRow title='Sin ubicar' showCount placeholders externalDrop books={sortByShelfOrder(unplaced)} mode={mode} containerId={TRAY} />
                </TraySection>
            )}
            {stands.length > 0 && (
                <div className='flex flex-wrap items-center gap-2'>
                    <Button variant='outline' onClick={() => setCreateOpen(true)}>
                        <PlusIcon /> Nuevo librero
                    </Button>
                    {stands.length > 1 && (
                        <Button variant='ghost' onClick={() => setCollapsedIds(allCollapsed ? [] : stands.map(stand => stand.id))}>
                            <CaretDownIcon className={allCollapsed ? '-rotate-90' : ''} /> {allCollapsed ? 'Expandir todos' : 'Colapsar todos'}
                        </Button>
                    )}
                </div>
            )}
            <StandFormDialog open={createOpen} onOpenChange={setCreateOpen} />
        </div>
        <DragOverlay dropAnimation={placedId ? null : undefined}>
            {activeBook && (
                <div className={mode === 'spine' ? '-rotate-3 [--cover-radius:0.125rem]' : 'w-20 -rotate-3 scale-110 [--cover-radius:0.125rem]'}>
                    <BookItem book={activeBook} mode={mode === 'spine' ? 'spine' : 'cover'} className='pointer-events-none shadow-2xl shadow-black/40' />
                </div>
            )}
        </DragOverlay>
        </PlacedProvider>
        </DropFeedbackProvider>
        </DndContext>
    );
};
