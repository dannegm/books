import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    DndContext,
    DragOverlay,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    closestCenter,
    closestCorners,
    defaultDropAnimationSideEffects,
    useDroppable,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, horizontalListSortingStrategy, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { toast } from 'sonner';
import { CheckCircleIcon, DotsSixVerticalIcon, MagnifyingGlassIcon, PlusIcon, TrashIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { BookCover } from '@/components/books/book-cover';
import { BookSpine } from '@/components/books/book-spine';
import { QuantityBadge } from '@/components/books/book-item';
import { shelfLabel } from '@/components/stands/stand-sections';
import { Plank, StandFrame } from '@/components/stands/stand-frame';
import { moveBooksMutation } from '@/queries/books';
import { createShelfMutation, deleteShelfMutation, updateShelfMutation } from '@/queries/stands';
import { useLibraryData } from '@/providers/library-provider';
import { useConfirm } from '@/hooks/use-confirm';
import { planMove, sortByShelfOrder } from '@/helpers/library';
import { normalizeText } from '@/helpers/strings';
import { cn } from '@/helpers/utils';

const TRAY = '__tray';
const containerOf = book => book.shelf_id ?? TRAY;

const SORT_TRANSITION = { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };

const DROP_ANIMATION = {
    duration: 280,
    easing: 'cubic-bezier(0.18, 1.1, 0.3, 1)',
    sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } }),
};

// The book lifted by the pointer: bigger, slightly tilted, with a deeper shadow.
const LiftedBook = ({ book, mode }) => (
    <div className='-rotate-3 scale-110 rounded-md shadow-2xl shadow-black/40 transition-transform'>
        <EditBook book={book} mode={mode} />
    </div>
);

const EditBook = ({ book, mode, selected, dragging }) => (
    <div className={cn('relative shrink-0 rounded-md transition-[box-shadow,opacity,transform] duration-200', { 'w-20': mode !== 'spine', 'ring-2 ring-brand ring-offset-2 ring-offset-background': selected, 'opacity-40': dragging })}>
        {mode === 'spine' ? (
            <BookSpine book={book} />
        ) : (
            <BookCover book={book}>
                <QuantityBadge quantity={book.quantity} className='absolute top-1 right-1' />
            </BookCover>
        )}
        {selected && (
            <span className='absolute -top-2 -left-2 flex size-5 items-center justify-center rounded-full bg-brand text-brand-foreground [&>svg]:size-4'>
                <CheckCircleIcon weight='fill' />
            </span>
        )}
    </div>
);

const SortableBook = ({ book, mode, selected, onToggle }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: book.id, data: { type: 'book' }, transition: SORT_TRANSITION });
    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className='shrink-0 cursor-grab touch-manipulation select-none active:cursor-grabbing'
            onClick={() => onToggle(book.id)}
            {...attributes}
            {...listeners}
        >
            <EditBook book={book} mode={mode} selected={selected} dragging={isDragging} />
        </div>
    );
};

// A repisa that can be reordered by its handle (drag, or keyboard via the handle's focus).
const ShelfBlock = ({ shelf, children, header }) => {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id: `shelf:${shelf.id}`,
        data: { type: 'shelf' },
        transition: SORT_TRANSITION,
    });
    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={cn('relative flex flex-col', { 'z-30 scale-[1.01] opacity-90 drop-shadow-2xl': isDragging })}
        >
            <div className='flex items-center gap-1 px-2 pt-1'>
                <button
                    ref={setActivatorNodeRef}
                    type='button'
                    aria-label='Reordenar repisa'
                    className='flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md bg-background/75 text-muted-foreground active:cursor-grabbing [&>svg]:size-5'
                    {...attributes}
                    {...listeners}
                >
                    <DotsSixVerticalIcon weight='bold' />
                </button>
                {header}
            </div>
            {children}
        </div>
    );
};

const GapButton = ({ onClick }) => (
    <button type='button' onClick={onClick} className='flex h-16 w-5 shrink-0 items-center justify-center self-center rounded-md border border-dashed border-brand/60 bg-brand/10 text-brand [&>svg]:size-3' aria-label='Mover aquí'>
        <PlusIcon weight='bold' />
    </button>
);

// One droppable repisa (or the tray): sortable books + optional "mover aquí" gaps for the tap fallback.
const Container = ({ id, books, mode, selection, onToggle, onMoveHere, wrap, selecting }) => {
    const { setNodeRef, isOver } = useDroppable({ id: `drop:${id}`, data: { type: 'container' } });
    return (
        <SortableContext items={books.map(book => book.id)} strategy={wrap ? rectSortingStrategy : horizontalListSortingStrategy}>
            <div
                ref={setNodeRef}
                className={cn('flex min-h-24 items-end gap-1.5 px-1 pt-2', {
                    'flex-wrap overflow-y-auto': wrap,
                    'touch-pan-x overflow-x-auto overflow-y-hidden pb-0': !wrap,
                    'bg-brand/10 shadow-[inset_0_0_0_2px_var(--color-brand)]': isOver, 'transition-colors duration-200': true,
                })}
            >
                {selecting && <GapButton onClick={() => onMoveHere(id, 0)} />}
                {books.map((book, index) => (
                    <div key={book.id} className='flex items-end gap-1.5'>
                        <SortableBook book={book} mode={mode} selected={selection.has(book.id)} onToggle={onToggle} />
                        {selecting && <GapButton onClick={() => onMoveHere(id, index + 1)} />}
                    </div>
                ))}
                {books.length === 0 && !selecting && <p className='self-center py-4 text-sm text-muted-foreground italic'>Arrastra libros aquí</p>}
            </div>
        </SortableContext>
    );
};

// Visual editor (/stand/$id?edit=1): drag within/across shelves and from the "Sin ubicar" tray.
// Touch uses a ~250 ms long-press so scrolling still works; mobile fallback: tap to select
// (multi) then tap a "mover aquí" gap. Optimistic via TanStack Query with rollback.
export const StandEditor = ({ stand, mode }) => {
    const { workspaceId, books, shelves } = useLibraryData();
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const [activeId, setActiveId] = useState(null);
    const [selection, setSelection] = useState(new Set());
    const [trayQuery, setTrayQuery] = useState('');

    const move = useMutation(moveBooksMutation());
    const createShelf = useMutation(createShelfMutation());
    const updateShelf = useMutation(updateShelfMutation());
    const deleteShelf = useMutation(deleteShelfMutation());

    const standShelves = useMemo(() => shelves.filter(shelf => shelf.stand_id === stand.id).sort((a, b) => a.sort_order - b.sort_order), [shelves, stand.id]);

    const owned = useMemo(() => books.filter(book => book.status === 'owned' || book.status === 'lent'), [books]);
    const byContainer = useMemo(() => {
        const map = new Map([[TRAY, []], ...standShelves.map(shelf => [shelf.id, []])]);
        owned.forEach(book => {
            const key = containerOf(book);
            if (map.has(key)) map.get(key).push(book);
        });
        map.forEach((list, key) => map.set(key, sortByShelfOrder(list)));
        return map;
    }, [owned, standShelves]);

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const refreshKey = ['books', workspaceId];

    const applyMoves = async updates => {
        const previous = queryClient.getQueryData(refreshKey);
        const byId = new Map(updates.map(update => [update.id, update]));
        queryClient.setQueryData(refreshKey, current => current.map(book => (byId.has(book.id) ? { ...book, ...byId.get(book.id) } : book)));
        try {
            await move.mutateAsync(updates);
        } catch {
            queryClient.setQueryData(refreshKey, previous);
            toast.error('No se pudo mover; se deshizo el cambio');
        } finally {
            queryClient.invalidateQueries({ queryKey: refreshKey });
        }
    };

    const moveTo = (movedIds, containerId, index) => {
        const siblings = (byContainer.get(containerId) ?? []).filter(book => !movedIds.includes(book.id));
        const shelfId = containerId === TRAY ? null : containerId;
        const updates = planMove({ movedIds, siblings, index: Math.min(index, siblings.length), shelfId });
        return applyMoves(updates);
    };

    const handleToggle = id =>
        setSelection(current => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const handleMoveHere = async (containerId, index) => {
        const ordered = [...selection];
        // index counts positions in the list that still contains the selected books
        const list = byContainer.get(containerId) ?? [];
        const removedBefore = list.slice(0, index).filter(book => selection.has(book.id)).length;
        await moveTo(ordered, containerId, index - removedBefore);
        setSelection(new Set());
    };

    const collisionDetection = args => {
        const isShelf = String(args.active.id).startsWith('shelf:');
        const containers = args.droppableContainers.filter(container => (container.data.current?.type === 'shelf') === isShelf);
        return (isShelf ? closestCenter : closestCorners)({ ...args, droppableContainers: containers });
    };

    const handleShelfDragEnd = async (active, over) => {
        const activeShelf = String(active.id).slice(6);
        const overShelf = String(over.id).slice(6);
        if (activeShelf === overShelf) return;
        const ids = standShelves.map(shelf => shelf.id);
        const next = arrayMove(ids, ids.indexOf(activeShelf), ids.indexOf(overShelf));
        const orderById = new Map(next.map((shelfId, index) => [shelfId, index + 1]));
        const key = ['shelves', workspaceId];
        const previous = queryClient.getQueryData(key);
        queryClient.setQueryData(key, current => current.map(shelf => (orderById.has(shelf.id) ? { ...shelf, sort_order: orderById.get(shelf.id) } : shelf)));
        try {
            await Promise.all(next.map((shelfId, index) => updateShelf.mutateAsync({ id: shelfId, patch: { sort_order: index + 1 } })));
        } catch {
            queryClient.setQueryData(key, previous);
            toast.error('No se pudo reordenar; se deshizo el cambio');
        } finally {
            queryClient.invalidateQueries({ queryKey: key });
        }
    };

    const handleDragEnd = ({ active, over }) => {
        setActiveId(null);
        if (!over) return;
        if (String(active.id).startsWith('shelf:')) return handleShelfDragEnd(active, over);
        const movedIds = selection.has(active.id) && selection.size > 1 ? [...selection] : [active.id];

        let containerId;
        let index;
        const overId = String(over.id);
        if (overId.startsWith('drop:')) {
            containerId = overId.slice(5);
            index = byContainer.get(containerId)?.length ?? 0;
        } else {
            const overBook = owned.find(book => book.id === overId);
            if (!overBook) return;
            containerId = containerOf(overBook);
            const list = (byContainer.get(containerId) ?? []).filter(book => !movedIds.includes(book.id));
            const overIndex = list.findIndex(book => book.id === overId);
            const translated = active.rect.current.translated;
            const isAfter = translated && translated.left + translated.width / 2 > over.rect.left + over.rect.width / 2;
            index = overIndex + (isAfter ? 1 : 0);
        }
        if (!byContainer.has(containerId)) return;
        moveTo(movedIds, containerId, index);
        setSelection(new Set());
    };

    const handleAddShelf = async () => {
        await createShelf.mutateAsync({ workspaceId, standId: stand.id, sortOrder: (standShelves.at(-1)?.sort_order ?? 0) + 1 });
        queryClient.invalidateQueries({ queryKey: ['shelves', workspaceId] });
    };

    const handleDeleteShelf = async shelf => {
        const count = byContainer.get(shelf.id)?.length ?? 0;
        const ok = await confirm({
            title: 'Eliminar repisa',
            description: count > 0 ? `Sus ${count} libros pasarán a “Sin ubicar”; ningún libro se elimina.` : 'La repisa está vacía.',
            confirmLabel: 'Eliminar',
            variant: 'destructive',
        });
        if (!ok) return;
        await deleteShelf.mutateAsync(shelf.id);
        queryClient.invalidateQueries({ queryKey: ['shelves', workspaceId] });
        queryClient.invalidateQueries({ queryKey: refreshKey });
    };

    const trayBooks = (byContainer.get(TRAY) ?? []).filter(book => {
        const q = normalizeText(trayQuery.trim());
        return !q || normalizeText(`${book.title} ${(book.authors ?? []).join(' ')}`).includes(q);
    });
    const activeType = activeId?.startsWith('shelf:') ? 'shelf' : 'book';
    const activeBook = activeId && activeType === 'book' ? owned.find(book => book.id === activeId) : null;
    const selecting = selection.size > 0;

    return (
        <div data-block='StandEditor' className='flex flex-col gap-4'>
            {selecting && (
                <div className='sticky top-14 z-20 flex items-center justify-between gap-2 rounded-xl bg-brand px-3 py-2 text-sm text-brand-foreground shadow-md'>
                    <span>
                        {selection.size} {selection.size === 1 ? 'seleccionado' : 'seleccionados'} · toca un “+” para moverlos ahí
                    </span>
                    <Button size='xs' variant='secondary' onClick={() => setSelection(new Set())}>
                        <XIcon /> Cancelar
                    </Button>
                </div>
            )}
            <DndContext sensors={sensors} collisionDetection={collisionDetection} onDragStart={({ active }) => setActiveId(String(active.id))} onDragEnd={handleDragEnd} onDragCancel={() => setActiveId(null)}>
                <StandFrame style={stand.style}>
                    <SortableContext items={standShelves.map(shelf => `shelf:${shelf.id}`)} strategy={verticalListSortingStrategy}>
                        {standShelves.map((shelf, index) => (
                            <ShelfBlock
                                key={shelf.id}
                                shelf={shelf}
                                header={
                                    <>
                                        <Input
                                            defaultValue={shelf.name ?? ''}
                                            placeholder={shelfLabel(shelf, index)}
                                            onBlur={event => {
                                                const value = event.target.value.trim() || null;
                                                if (value !== (shelf.name ?? null)) updateShelf.mutate({ id: shelf.id, patch: { name: value } }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shelves', workspaceId] }) });
                                            }}
                                            className='h-8 border-transparent bg-background/75 px-2 text-xs font-medium tracking-wide text-muted-foreground uppercase shadow-none focus-visible:bg-background'
                                        />
                                        <Button variant='ghost' size='icon-xs' aria-label='Eliminar repisa' onClick={() => handleDeleteShelf(shelf)}>
                                            <TrashIcon />
                                        </Button>
                                    </>
                                }
                            >
                                <Container id={shelf.id} books={byContainer.get(shelf.id) ?? []} mode={mode} selection={selection} onToggle={handleToggle} onMoveHere={handleMoveHere} selecting={selecting} />
                                <Plank />
                            </ShelfBlock>
                        ))}
                    </SortableContext>
                </StandFrame>
                <Button variant='outline' size='sm' className='self-start' onClick={handleAddShelf} disabled={createShelf.isPending}>
                    <PlusIcon /> Agregar repisa
                </Button>

                <section className='flex flex-col gap-2 rounded-2xl border border-dashed border-border p-3'>
                    <div className='flex items-center justify-between gap-3'>
                        <h2 className='font-merriweather text-sm'>Sin ubicar</h2>
                        <div className='relative max-w-56 flex-1'>
                            <MagnifyingGlassIcon className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground' />
                            <Input value={trayQuery} onChange={event => setTrayQuery(event.target.value)} placeholder='Buscar…' className='h-8 pl-8' />
                        </div>
                    </div>
                    <Container id={TRAY} wrap books={trayBooks} mode={mode} selection={selection} onToggle={handleToggle} onMoveHere={handleMoveHere} selecting={selecting} />
                </section>

                <DragOverlay dropAnimation={DROP_ANIMATION}>{activeBook ? <LiftedBook book={activeBook} mode={mode} /> : null}</DragOverlay>
            </DndContext>
        </div>
    );
};
