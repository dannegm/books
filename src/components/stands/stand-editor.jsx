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
import { CaretDownIcon, CheckIcon, DotsSixVerticalIcon, MagnifyingGlassIcon, PlusIcon, TrashIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { ScrollArea } from '@/ui/scroll-area';
import { BookCover } from '@/components/books/book-cover';
import { BookSpine } from '@/components/books/book-spine';
import { QuantityBadge, VolumeBadge } from '@/components/books/book-item';
import { BookSilhouettes, ScrollArrows, TraySection, shelfLabel } from '@/components/stands/stand-sections';
import { Plank, StandFrame, StandSearch } from '@/components/stands/stand-frame';
import { DIM_OTHERS, DropFeedbackProvider, ghostRoomStyle, PlacedProvider, useIsPlaced, usePlacedState, dragClickGuard, DropGap, ShelfGlow, bookDropCollision, gapShiftStyle, useDropFeedback, useDropFeedbackState } from '@/components/stands/drop-feedback';
import { createShelfMutation, deleteShelfMutation, updateShelfMutation } from '@/queries/stands';
import { useLibraryData } from '@/providers/library-provider';
import { useConfirm } from '@/hooks/use-confirm';
import { useEdgeAutoScroll } from '@/hooks/use-edge-autoscroll';
import { TRAY, containerOf, useBookMoves } from '@/hooks/use-book-moves';
import { buildBookSearch, sortByShelfOrder } from '@/helpers/library';
import { normalizeText } from '@/helpers/strings';
import { attachScrollFade } from '@/helpers/scroll-fade';
import { cn } from '@/helpers/utils';

const SORT_TRANSITION = { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };

const DROP_ANIMATION = {
    duration: 280,
    easing: 'cubic-bezier(0.18, 1.1, 0.3, 1)',
    sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } }),
};

// The book lifted by the pointer: bigger, slightly tilted, with a deeper shadow.
const LiftedBook = ({ book, mode }) => (
    <div className='-rotate-3 scale-110 rounded-xs [--cover-radius:0.125rem] shadow-2xl shadow-black/40 transition-transform'>
        <EditBook book={book} mode={mode} />
    </div>
);

const EditBook = ({ book, mode, selected, dragging, dimmed }) => (
    <div className={cn('relative shrink-0 rounded-xs [--cover-radius:0.125rem] transition-[box-shadow,opacity,transform] duration-200', { 'w-20': mode !== 'spine', 'scale-95': selected, 'opacity-40': dragging, 'opacity-25 grayscale': dimmed && !dragging })}>
        {mode === 'spine' ? (
            <BookSpine book={book} />
        ) : (
            <BookCover book={book}>
                <QuantityBadge quantity={book.quantity} className='absolute top-1 right-1' />
                <VolumeBadge book={book} className='absolute top-2 left-2' />
            </BookCover>
        )}
        {selected && (
            <>
                <span aria-hidden className='pointer-events-none absolute inset-0 rounded-[inherit] bg-brand/35' />
                <span className='absolute top-1 left-1 flex size-6 items-center justify-center rounded-full bg-brand text-brand-foreground shadow-md shadow-black/40 ring-2 ring-background [&>svg]:size-4'>
                    <CheckIcon weight='bold' />
                    <span className='sr-only'>Seleccionado</span>
                </span>
            </>
        )}
    </div>
);

const SortableBook = ({ book, mode, selected, onToggle, shift, dimmed }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: book.id, data: { type: 'book' }, transition: SORT_TRANSITION });
    const placed = useIsPlaced(book.id);
    return (
        <div
            ref={setNodeRef}
            style={{ ...shift, ...(transform ? { transform: CSS.Translate.toString(transform), transition } : {}) }}
            className={cn('shrink-0 cursor-grab touch-manipulation select-none [-webkit-touch-callout:none] active:cursor-grabbing [&_img]:pointer-events-none [&_img]:[-webkit-touch-callout:none]', { 'animate-book-place': placed })}
            onContextMenu={event => event.preventDefault()}
            onClick={() => onToggle(book.id)}
            {...attributes}
            {...listeners}
        >
            <EditBook book={book} mode={mode} selected={selected} dragging={isDragging} dimmed={dimmed} />
        </div>
    );
};

// A repisa that can be reordered by its handle (drag, or keyboard via the handle's focus).
const ShelfBlock = ({ shelf, children, header, collapsed, onToggleCollapse }) => {
    const { isTarget } = useDropFeedback(shelf.id);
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
            <ShelfGlow active={isTarget} />
            <div className='relative z-30 px-3 pt-2 pb-1'>
                <div className='flex items-center gap-0.5 rounded-xl bg-background/85 p-1 shadow-sm ring-1 ring-black/10 backdrop-blur-sm'>
                    <button
                        ref={setActivatorNodeRef}
                        type='button'
                        aria-label='Reordenar repisa'
                        className='flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-foreground/60 transition-colors hover:bg-muted hover:text-foreground active:cursor-grabbing [&>svg]:size-4'
                        {...attributes}
                        {...listeners}
                    >
                        <DotsSixVerticalIcon weight='bold' />
                    </button>
                    <button
                        type='button'
                        aria-label={collapsed ? 'Expandir repisa' : 'Colapsar repisa'}
                        aria-expanded={!collapsed}
                        onClick={onToggleCollapse}
                        className='flex size-7 shrink-0 items-center justify-center rounded-lg text-foreground/60 transition-colors hover:bg-muted hover:text-foreground [&>svg]:size-4 [&>svg]:transition-transform'
                    >
                        <CaretDownIcon weight='bold' className={cn({ '-rotate-90': collapsed })} />
                    </button>
                    {header}
                </div>
            </div>
            {children}
        </div>
    );
};

// Replaces the search field (same slot, same height) while books are selected.
const SelectionBar = ({ count, onCancel }) => (
    <div data-block='SelectionBar' className='flex h-10 items-center justify-between gap-2 rounded-xl bg-brand pr-1.5 pl-3 text-sm text-brand-foreground shadow-sm shadow-black/20 ring-1 ring-white/20'>
        <span className='flex min-w-0 items-center gap-2'>
            <CheckIcon weight='bold' className='size-4 shrink-0' />
            <span className='truncate'>
                <strong className='font-semibold'>{count}</strong> {count === 1 ? 'seleccionado' : 'seleccionados'}
                <span className='max-sm:hidden'> · toca un “+” para moverlos ahí</span>
            </span>
        </span>
        <Button size='xs' variant='secondary' onClick={onCancel}>
            <XIcon /> Cancelar
        </Button>
    </div>
);

const GapButton = ({ onClick }) => (
    <button type='button' onClick={onClick} className='flex h-16 w-5 shrink-0 items-center justify-center self-center rounded-md border border-dashed border-brand/60 bg-brand/10 text-brand [&>svg]:size-3' aria-label='Mover aquí'>
        <PlusIcon weight='bold' />
    </button>
);

// A collapsed repisa still accepts drops (appended at the end) so you can park books in it while others are hidden.
const CollapsedShelf = ({ id, count, onExpand }) => {
    const { setNodeRef, isOver } = useDroppable({ id: `drop:${id}`, data: { type: 'container' } });
    const { isTarget } = useDropFeedback(id);
    return (
        <button
            ref={setNodeRef}
            type='button'
            onClick={onExpand}
            className={cn('mx-3 mt-1 mb-2 flex h-9 items-center justify-between rounded-lg bg-background/80 px-3 text-xs text-foreground/80 ring-1 ring-black/10 transition-colors duration-200', {
                'bg-brand/20 text-brand ring-2 ring-brand': isOver || isTarget,
            })}
        >
            <span>
                {count} {count === 1 ? 'libro' : 'libros'} · oculta
            </span>
            <span className='font-medium text-brand'>Mostrar</span>
        </button>
    );
};

// One droppable repisa (or the tray): sortable books + optional "mover aquí" gaps for the tap fallback.
const Container = ({ id, books, mode, selection, onToggle, onMoveHere, wrap, selecting, external = false, matchedIds = null, filtered = false }) => {
    // `external`: a parent box (TraySection) is the drop target, so this one only lays out the books.
    const { setNodeRef, isOver } = useDroppable({ id: `drop:${id}`, data: { type: 'container' }, disabled: external });
    const feedback = useDropFeedback(id);
    const content = (
        <>
            {selecting && <GapButton onClick={() => onMoveHere(id, 0)} />}
            {books.map((book, index) => (
                <div key={book.id} className='flex items-end gap-1.5'>
                    {feedback.cross && feedback.index === index && <DropGap />}
                    <SortableBook book={book} mode={mode} selected={selection.has(book.id)} onToggle={onToggle} shift={gapShiftStyle(feedback, index)} dimmed={Boolean(matchedIds) && !matchedIds.has(book.id)} />
                    {selecting && <GapButton onClick={() => onMoveHere(id, index + 1)} />}
                </div>
            ))}
            {feedback.cross && feedback.index >= books.length && <DropGap inFlow={books.length === 0} />}
            {books.length === 0 && !selecting && !feedback.cross && (id === TRAY ? <BookSilhouettes mode={mode} /> : <p className='mx-auto self-center rounded-full bg-black/25 px-3 py-1.5 text-sm font-medium text-white/90 shadow-sm ring-1 shadow-black/20 ring-white/15 backdrop-blur-sm'>{filtered ? 'Sin coincidencias' : 'Arrastra libros aquí'}</p>)}
        </>
    );
    const feedbackClass = { [DIM_OTHERS]: true, 'opacity-100!': isOver || feedback.isTarget, 'transition-[background-color,box-shadow] duration-200': true };
    return (
        <SortableContext items={books.map(book => book.id)} strategy={wrap ? rectSortingStrategy : horizontalListSortingStrategy}>
            {wrap ? (
                <div ref={setNodeRef} style={ghostRoomStyle(feedback)} className={cn('flex min-h-32 flex-wrap items-end gap-1.5 overflow-y-auto px-1 pt-2', feedbackClass)}>
                    {content}
                </div>
            ) : (
                // Horizontal repisa: shadcn ScrollArea (overlay thumb) + edge fade + jump arrows; the ScrollArea is the droppable.
                <div data-scroll-host className='group/row relative'>
                    <ScrollArea ref={setNodeRef} horizontal thumbClassName='bg-black/40' viewportClassName='scroll-fade' style={ghostRoomStyle(feedback)} className={cn('touch-pan-x', feedbackClass)}>
                        <div
                            ref={node => {
                                const viewport = node?.closest('[data-slot="scroll-area-viewport"]');
                                if (!viewport) return;
                                viewport.dataset.scroller = '';
                                viewport.dataset.scrollItems = '';
                                return attachScrollFade(viewport);
                            }}
                            className={cn('flex min-h-32 w-max min-w-full items-end gap-1.5 px-3 pt-2', { 'pt-8': books.length === 0 && feedback.cross })}
                        >
                            {content}
                        </div>
                    </ScrollArea>
                    <ScrollArrows />
                </div>
            )}
        </SortableContext>
    );
};

// Visual editor (page /stand/$id/edit): drag within/across shelves and from the "Sin ubicar" tray.
// Touch uses a ~250 ms long-press so scrolling still works; mobile fallback: tap to select
// (multi) then tap a "mover aquí" gap. Optimistic via TanStack Query with rollback.
export const StandEditor = ({ stand, mode, toolbarEnd }) => {
    const { workspaceId, books, shelves, tagsById } = useLibraryData();
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const [activeId, setActiveId] = useState(null);
    const [selection, setSelection] = useState(new Set());
    const [trayQuery, setTrayQuery] = useState('');
    const [query, setQuery] = useState('');
    const [showAll, setShowAll] = useState(true);
    const [showShelves, setShowShelves] = useState(true);
    const [collapsed, setCollapsed] = useState(new Set());
    const toggleCollapsed = id =>
        setCollapsed(current => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const createShelf = useMutation(createShelfMutation());
    const updateShelf = useMutation(updateShelfMutation());
    const deleteShelf = useMutation(deleteShelfMutation());

    const standShelves = useMemo(() => shelves.filter(shelf => shelf.stand_id === stand.id).sort((a, b) => a.sort_order - b.sort_order), [shelves, stand.id]);

    const owned = useMemo(() => books.filter(book => book.status === 'owned' || book.status === 'lent'), [books]);
    const byContainer = useMemo(() => {
        const map = new Map([[TRAY, []], ...shelves.map(shelf => [shelf.id, []])]);
        owned.forEach(book => {
            const key = containerOf(book);
            if (map.has(key)) map.get(key).push(book);
        });
        map.forEach((list, key) => map.set(key, sortByShelfOrder(list)));
        return map;
    }, [owned, shelves]);

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const refreshKey = ['books', workspaceId];

    const { moveTo, resolveDrop } = useBookMoves(byContainer);
    useEdgeAutoScroll(Boolean(activeId));
    const { placedId, markPlaced } = usePlacedState();
    const { feedback, track, clear } = useDropFeedbackState({ resolveDrop, owned, mode, fixedRem: 5 });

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
        return isShelf ? closestCenter({ ...args, droppableContainers: containers }) : bookDropCollision({ ...args, droppableContainers: containers });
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
        dragClickGuard.end();
        setActiveId(null);
        clear();
        if (!over) return;
        if (String(active.id).startsWith('shelf:')) return handleShelfDragEnd(active, over);
        const movedIds = selection.has(active.id) && selection.size > 1 ? [...selection] : [active.id];

        const drop = resolveDrop(active, over, movedIds, owned);
        if (!drop) return;
        const { containerId, index } = drop;
        markPlaced(String(active.id));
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
            confirmText: 'eliminar',
        });
        if (!ok) return;
        await deleteShelf.mutateAsync(shelf.id);
        queryClient.invalidateQueries({ queryKey: ['shelves', workspaceId] });
        queryClient.invalidateQueries({ queryKey: refreshKey });
    };

    // Fuzzy search over this stand's books: matches stay lit, the rest are dimmed (never hidden, so drag indexes stay correct).
    const standBooks = useMemo(() => standShelves.flatMap(shelf => byContainer.get(shelf.id) ?? []), [standShelves, byContainer]);
    const runSearch = useMemo(() => buildBookSearch(standBooks, tagsById), [standBooks, tagsById]);
    const matchedIds = useMemo(() => {
        const found = runSearch(query);
        return found ? new Set(found.map(book => book.id)) : null;
    }, [runSearch, query]);

    // With repisas off, shelves without a match are not rendered (dragging between the visible ones still works).
    const visibleShelves = showShelves || !matchedIds ? standShelves : standShelves.filter(shelf => (byContainer.get(shelf.id) ?? []).some(book => matchedIds.has(book.id)));

    const trayBooks = (byContainer.get(TRAY) ?? []).filter(book => {
        const q = normalizeText(trayQuery.trim());
        return !q || normalizeText(`${book.title} ${(book.authors ?? []).join(' ')}`).includes(q);
    });
    const activeType = activeId?.startsWith('shelf:') ? 'shelf' : 'book';
    const activeBook = activeId && activeType === 'book' ? owned.find(book => book.id === activeId) : null;
    const selecting = selection.size > 0;

    return (
        <div data-block='StandEditor' data-dragging={Boolean(activeId) && !activeId.startsWith('shelf:')} className='group/dnd flex flex-col gap-4'>
            <div data-block='EditorToolbar' className='flex flex-wrap items-center gap-2'>
                <Button variant='outline' onClick={handleAddShelf} disabled={createShelf.isPending}>
                    <PlusIcon /> Agregar repisa
                </Button>
                {standShelves.length > 1 && (
                    <Button variant='ghost' onClick={() => setCollapsed(collapsed.size === standShelves.length ? new Set() : new Set(standShelves.map(shelf => shelf.id)))}>
                        <CaretDownIcon className={cn({ '-rotate-90': collapsed.size !== standShelves.length })} />
                        {collapsed.size === standShelves.length ? 'Expandir todas' : 'Colapsar todas'}
                    </Button>
                )}
                {toolbarEnd && <div className='ml-auto'>{toolbarEnd}</div>}
            </div>
            <DndContext autoScroll={false} sensors={sensors} collisionDetection={collisionDetection} onDragStart={({ active }) => {
                    dragClickGuard.start();
                    setActiveId(String(active.id));
                }} onDragMove={track} onDragEnd={handleDragEnd} onDragCancel={() => {
                    dragClickGuard.end();
                    setActiveId(null);
                    clear();
                }}>
                <DropFeedbackProvider value={feedback}>
                <PlacedProvider value={placedId}>
                <StandFrame style={stand.style} header={selecting ? <SelectionBar count={selection.size} onCancel={() => setSelection(new Set())} /> : <StandSearch value={query} onChange={setQuery} name={stand.name} showAll={showAll} onToggleShowAll={() => setShowAll(value => !value)} showShelves={showShelves} onToggleShelves={() => setShowShelves(value => !value)} />}>
                    <SortableContext items={visibleShelves.map(shelf => `shelf:${shelf.id}`)} strategy={verticalListSortingStrategy}>
                        {visibleShelves.map(shelf => (
                            <ShelfBlock
                                key={shelf.id}
                                shelf={shelf}
                                collapsed={collapsed.has(shelf.id)}
                                onToggleCollapse={() => toggleCollapsed(shelf.id)}
                                header={
                                    <>
                                        <Input
                                            defaultValue={shelf.name ?? ''}
                                            placeholder={shelfLabel(shelf, standShelves.indexOf(shelf))}
                                            onBlur={event => {
                                                const value = event.target.value.trim() || null;
                                                if (value !== (shelf.name ?? null)) updateShelf.mutate({ id: shelf.id, patch: { name: value } }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shelves', workspaceId] }) });
                                            }}
                                            className='h-7 min-w-0 flex-1 border-transparent bg-transparent px-2 text-xs font-semibold tracking-wide text-foreground/80 uppercase shadow-none placeholder:text-foreground/60 focus-visible:bg-muted/60'
                                        />
                                        <Button variant='ghost' size='icon-xs' className='text-foreground/60 hover:text-destructive' aria-label='Eliminar repisa' onClick={() => handleDeleteShelf(shelf)}>
                                            <TrashIcon />
                                        </Button>
                                    </>
                                }
                            >
                                {collapsed.has(shelf.id) ? (
                                    <CollapsedShelf id={shelf.id} count={byContainer.get(shelf.id)?.length ?? 0} onExpand={() => toggleCollapsed(shelf.id)} />
                                ) : (
                                    <Container id={shelf.id} books={(byContainer.get(shelf.id) ?? []).filter(book => showAll || !matchedIds || matchedIds.has(book.id))} mode={mode} selection={selection} onToggle={handleToggle} onMoveHere={handleMoveHere} selecting={selecting} matchedIds={showAll ? matchedIds : null} filtered={Boolean(matchedIds) && !showAll} />
                                )}
                                <Plank />
                            </ShelfBlock>
                        ))}
                    </SortableContext>
                </StandFrame>
                <Button variant='outline' className='h-10 w-full border-dashed text-muted-foreground' onClick={handleAddShelf} disabled={createShelf.isPending}>
                    <PlusIcon /> Agregar repisa
                </Button>

                <div>
                    <TraySection containerId={TRAY} className='flex flex-col gap-2 rounded-2xl border border-dashed border-border p-3'>
                        <div className='flex items-center justify-between gap-3'>
                            <h2 className='font-merriweather text-sm'>Sin ubicar</h2>
                            <div className='relative max-w-56 flex-1'>
                                <MagnifyingGlassIcon className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground' />
                                <Input value={trayQuery} onChange={event => setTrayQuery(event.target.value)} placeholder='Buscar…' className='h-8 pl-8' />
                            </div>
                        </div>
                        <Container id={TRAY} external wrap books={trayBooks} mode={mode} selection={selection} onToggle={handleToggle} onMoveHere={handleMoveHere} selecting={selecting} />
                    </TraySection>
                </div>

                <DragOverlay dropAnimation={placedId ? null : DROP_ANIMATION}>{activeBook ? <LiftedBook book={activeBook} mode={mode} /> : null}</DragOverlay>
                </PlacedProvider>
                </DropFeedbackProvider>
            </DndContext>
        </div>
    );
};
