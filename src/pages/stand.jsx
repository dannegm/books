import { useMemo, useState } from 'react';
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DotsThreeVerticalIcon, PaletteIcon, PencilSimpleIcon, SlidersHorizontalIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { BookItem } from '@/components/books/book-item';
import { DropFeedbackProvider, PlacedProvider, bookDropCollision, dragClickGuard, useDropFeedbackState, usePlacedState } from '@/components/stands/drop-feedback';
import { useEdgeAutoScroll } from '@/hooks/use-edge-autoscroll';
import { TRAY, useBookMoves } from '@/hooks/use-book-moves';
import { sortByShelfOrder } from '@/helpers/library';
import { ResponsiveDropdownMenu, ResponsiveDropdownMenuContent, ResponsiveDropdownMenuItem, ResponsiveDropdownMenuSeparator, ResponsiveDropdownMenuTrigger } from '@/ui/responsive-dropdown-menu';
import { homeTab } from '@/components/layout/breadcrumbs';
import { PageHeader } from '@/components/layout/page-header';
import { DisplayModeToggle } from '@/components/library/library-header';
import { StandSection } from '@/components/stands/stand-sections';
import { groupBooksByShelf } from '@/components/stands/stands-view';
import { StandFormDialog } from '@/components/stands/stand-form-dialog';
import { deleteStandMutation } from '@/queries/stands';
import { useLibraryData } from '@/providers/library-provider';
import { useConfirm } from '@/hooks/use-confirm';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';

// Stand detail (/stand/$id). The visual editor lives on its own page (/stand/$id/edit) and so does the design (/stand/$id/design).
export const StandPage = () => {
    const { id } = useParams({ strict: false });
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { workspaceId, books, shelves, standsById, isLoading } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const [renameOpen, setRenameOpen] = useState(false);
    const remove = useMutation(deleteStandMutation());
    const [activeId, setActiveId] = useState(null);

    // Reordering here works like the home's Stands tab: drag a book within or between this stand's repisas.
    const owned = useMemo(() => books.filter(book => book.status === 'owned' || book.status === 'lent'), [books]);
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

    const stand = standsById.get(id);
    usePageTitle(stand?.name);

    if (!stand) {
        return (
            <div className='mx-auto max-w-3xl px-4'>
                <PageHeader title={isLoading ? 'Cargando…' : 'Librero no encontrado'} />
            </div>
        );
    }

    const standShelves = shelves.filter(shelf => shelf.stand_id === id).sort((a, b) => a.sort_order - b.sort_order);
    const shelfIds = new Set(standShelves.map(shelf => shelf.id));
    const bookCount = owned.filter(book => shelfIds.has(book.shelf_id)).length;
    const summary = `${bookCount} ${bookCount === 1 ? 'libro' : 'libros'} · ${standShelves.length} ${standShelves.length === 1 ? 'repisa' : 'repisas'}`;

    const handleDelete = async () => {
        const ok = await confirm({
            title: 'Eliminar librero',
            description: 'Se eliminan sus repisas; los libros pasan a “Sin ubicar”, ninguno se borra.',
            confirmLabel: 'Eliminar',
            variant: 'destructive',
            confirmText: stand.name,
        });
        if (!ok) return;
        await remove.mutateAsync(id);
        await Promise.all(['stands', 'shelves', 'books'].map(key => queryClient.invalidateQueries({ queryKey: [key, workspaceId] })));
        toast.success('Librero eliminado');
        navigate({ to: '/', search: { view: 'stands' }, replace: true });
    };

    return (
        <div data-block='StandPage' className='mx-auto flex max-w-5xl flex-col gap-3 px-4 pb-10'>
            <PageHeader
                trail={[homeTab('Stands', 'stands'), { label: stand.name }]}
                title={stand.name}
                subtitle={[summary, stand.description].filter(Boolean).join(' · ')}
                actions={
                    <>
                        <DisplayModeToggle value={mode} onChange={setMode} exclude={['list']} />
                        <Button className='h-10 rounded-xl max-sm:w-10 max-sm:px-0' aria-label='Acomodar' render={<Link to='/stand/$id/edit' params={{ id }} />} nativeButton={false}>
                            <SlidersHorizontalIcon /> <span className='max-sm:sr-only'>Acomodar</span>
                        </Button>
                        <ResponsiveDropdownMenu>
                            <ResponsiveDropdownMenuTrigger render={<Button variant='outline' size='icon' className='size-10 rounded-xl' aria-label='Más acciones' />}>
                                <DotsThreeVerticalIcon weight='bold' />
                            </ResponsiveDropdownMenuTrigger>
                            <ResponsiveDropdownMenuContent align='end'>
                                <ResponsiveDropdownMenuItem render={<Link to='/stand/$id/design' params={{ id }} />}>
                                    <PaletteIcon /> Diseño
                                </ResponsiveDropdownMenuItem>
                                <ResponsiveDropdownMenuItem onClick={() => setRenameOpen(true)}>
                                    <PencilSimpleIcon /> Renombrar
                                </ResponsiveDropdownMenuItem>
                                <ResponsiveDropdownMenuSeparator />
                                <ResponsiveDropdownMenuItem variant='destructive' onClick={handleDelete}>
                                    <TrashIcon /> Eliminar librero
                                </ResponsiveDropdownMenuItem>
                            </ResponsiveDropdownMenuContent>
                        </ResponsiveDropdownMenu>
                    </>
                }
            />
            <DndContext
                autoScroll={false}
                sensors={sensors}
                collisionDetection={bookDropCollision}
                onDragStart={({ active }) => {
                    dragClickGuard.start();
                    setActiveId(String(active.id));
                }}
                onDragMove={track}
                onDragEnd={handleDragEnd}
                onDragCancel={() => {
                    dragClickGuard.end();
                    setActiveId(null);
                    clear();
                }}
            >
                <DropFeedbackProvider value={feedback}>
                    <PlacedProvider value={placedId}>
                        <div data-dragging={Boolean(activeId)} className='group/dnd'>
                            <StandSection stand={stand} shelves={standShelves} booksByShelf={groupBooksByShelf(owned)} mode={mode} showHeader={false} draggable />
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
            <StandFormDialog open={renameOpen} onOpenChange={setRenameOpen} stand={stand} />
        </div>
    );
};
