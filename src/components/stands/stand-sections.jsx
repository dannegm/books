import { Fragment, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CaretDownIcon, CaretLeftIcon, CaretRightIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { BookItem } from '@/components/books/book-item';
import { Button } from '@/ui/button';
import { Plank, StandFrame, StandSearch, useStandSkin } from '@/components/stands/stand-frame';
import { getBookScale } from '@/helpers/book-shape';
import { buildBookSearch, sortByShelfOrder } from '@/helpers/library';
import { useLibraryData } from '@/providers/library-provider';
import { attachScrollFade, scrollByBook } from '@/helpers/scroll-fade';
import { DIM_OTHERS, ShelfGlow, ghostRoomStyle, preventNativeDrag, useIsPlaced, DropGap, DropLabel, TARGET_CLASS, gapShiftStyle, useDropFeedback } from '@/components/stands/drop-feedback';
import { useSettings } from '@/hooks/use-settings';
import { cn } from '@/helpers/utils';

const SORT_TRANSITION = { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };

const StaticCell = ({ children, ...props }) => <div {...props}>{children}</div>;

// Drag by press-and-hold (touch) or a short drag (mouse); a plain tap still opens the book.
const SortableCell = ({ id, className, style, shift, children }) => {
    const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, data: { type: 'book' }, transition: SORT_TRANSITION });
    const placed = useIsPlaced(id);
    return (
        <div
            ref={setNodeRef}
            style={{ ...style, ...shift, ...(transform ? { transform: CSS.Translate.toString(transform), transition } : {}) }}
            className={cn(className, 'cursor-grab touch-manipulation select-none [-webkit-touch-callout:none] active:cursor-grabbing [&_a]:[-webkit-touch-callout:none] [&_img]:pointer-events-none [&_img]:[-webkit-touch-callout:none]', { 'opacity-40': isDragging, 'animate-book-place': placed })}
            onDragStart={preventNativeDrag}
            onContextMenu={event => event.preventDefault()}
            {...listeners}
        >
            {children}
        </div>
    );
};

// Jump-one-book arrows; visible (desktop) only on the side that still has books to scroll to.
export const ScrollArrows = () => (
    <>
        {[-1, 1].map(direction => (
            <button
                key={direction}
                type='button'
                aria-label={direction < 0 ? 'Libro anterior' : 'Libro siguiente'}
                onClick={event => scrollByBook(event.currentTarget.parentElement.querySelector('[data-scroller]'), direction)}
                className={cn(
                    'pointer-events-none absolute top-1/2 z-20 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-background text-foreground opacity-0 shadow-md ring-1 shadow-black/30 ring-black/20 transition-opacity hover:bg-muted max-md:hidden [&>svg]:size-4',
                    {
                        'left-1 group-data-[can-left=true]/row:pointer-events-auto group-data-[can-left=true]/row:opacity-100': direction < 0,
                        'right-1 group-data-[can-right=true]/row:pointer-events-auto group-data-[can-right=true]/row:opacity-100': direction > 0,
                    },
                )}
            >
                {direction < 0 ? <CaretLeftIcon weight='bold' /> : <CaretRightIcon weight='bold' />}
            </button>
        ))}
    </>
);

// The whole "Sin ubicar" box (title, search, padding) is the drop target, not just the row of books inside it.
// The scroller then skips registering its own droppable (`external`) and the box draws the highlight.
export const TraySection = ({ containerId, className, children }) => {
    const { setNodeRef, isOver } = useDroppable({ id: `drop:${containerId}`, data: { type: 'container' } });
    const feedback = useDropFeedback(containerId);
    return (
        <section ref={setNodeRef} className={cn(className, 'transition-[background-color,box-shadow] duration-200', { [TARGET_CLASS]: isOver || feedback.isTarget })}>
            {children}
        </section>
    );
};

const DroppableScroller = ({ containerId, bookIds, className, label, external = false, children }) => {
    const { setNodeRef, isOver: isOverContainer } = useDroppable({ id: `drop:${containerId}`, data: { type: 'container' }, disabled: external });
    const feedback = useDropFeedback(containerId);
    const isOver = isOverContainer || feedback.isTarget;
    return (
        <SortableContext items={bookIds} strategy={horizontalListSortingStrategy}>
            <div className={cn('group/row relative', DIM_OTHERS, { 'opacity-100!': isOver })}>
                {isOver && <DropLabel>{label || 'esta repisa'}</DropLabel>}
                <div
                    ref={node => {
                        setNodeRef(node);
                        const detach = attachScrollFade(node);
                        return () => {
                            detach?.();
                            setNodeRef(null);
                        };
                    }}
                    data-scroller
                    aria-label={label}
                    style={ghostRoomStyle(feedback)} className={cn(className, 'transition-[background-color,box-shadow] duration-200', {})}>
                    {children}
                </div>
                <ScrollArrows />
            </div>
        </SortableContext>
    );
};

// One repisa: a horizontally scrolling row of books (vertical scroll stays with the page) resting on a plank.
// With `containerId` (shelf id, or '__tray' for "Sin ubicar") the books can be dragged inside a DndContext.
// Faint book outlines for an empty "Sin ubicar": a hint that books can be parked here while you decide where they go.
export const BookSilhouettes = ({ mode, count = 6 }) => (
    <div aria-hidden data-block='BookSilhouettes' className='pointer-events-none flex items-end gap-1.5 self-end'>
        {Array.from({ length: count }, (_, index) => (
            <span
                key={index}
                style={{ '--o': 0.9 - index * 0.13, '--h': `${8 + ((index * 7) % 5) * 0.6}rem` }}
                className={cn('shrink-0 rounded-sm border-2 border-dashed border-muted-foreground/40 bg-muted/30 opacity-(--o)', {
                    'aspect-book w-20': mode !== 'spine',
                    'h-(--h) w-7': mode === 'spine',
                })}
            />
        ))}
    </div>
);

export const ShelfRow = ({ title, books, mode, className, containerId, showCount = false, placeholders = false, externalDrop = false, matchedIds = null, filtered = false }) => {
    const skin = useStandSkin();
    const feedback = useDropFeedback(containerId);
    const emptyTarget = books.length === 0 && feedback.cross;
    const scrollerClass = cn('scroll-fade flex touch-pan-x touch-pan-y items-end gap-1.5 overflow-x-auto overflow-y-hidden px-1 pt-2 scrollbar-none', {
        'min-h-35 px-3 pt-5': skin,
        'pt-8': emptyTarget,
    });
    const Cell = containerId ? SortableCell : StaticCell;
    const cells = (
        <>
            {books.length === 0 && !feedback.cross && (placeholders ? <BookSilhouettes mode={mode} /> : <p className='mx-auto self-center rounded-full bg-black/25 px-3 py-1.5 text-sm font-medium text-white/90 shadow-sm ring-1 shadow-black/20 ring-white/15 backdrop-blur-sm'>{filtered ? 'Sin coincidencias' : containerId ? 'Arrastra libros aquí' : 'Repisa vacía'}</p>)}
            {books.map((book, position) => (
                <Fragment key={book.id}>
                {feedback.cross && feedback.index === position && <DropGap lift={!skin} />}
                <Cell
                    {...(containerId ? { id: book.id, shift: gapShiftStyle(feedback, position) } : {})}
                    style={{ '--book-w': `${5 * getBookScale(book)}rem` }}
                    className={cn('shrink-0 [--cover-radius:0.125rem]', { 'w-(--book-w)': mode !== 'spine', 'opacity-25 grayscale': Boolean(matchedIds) && !matchedIds.has(book.id), 'pb-2': mode !== 'spine' && !skin, '[--cover-shadow:0_0.2rem_0.35rem_rgb(0_0_0/0.35)]': skin })}
                >
                    <BookItem book={book} mode={mode === 'spine' ? 'spine' : 'cover'} />
                </Cell>
                </Fragment>
            ))}
            {feedback.cross && feedback.index >= books.length && <DropGap lift={!skin} inFlow={books.length === 0} />}
        </>
    );
    return (
        <div data-block='ShelfRow' className={cn('relative flex flex-col', { 'gap-1.5': !skin }, className)}>
            {containerId && <ShelfGlow active={feedback.isTarget} />}
            {title && !skin && <p className='px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase'>{title}{showCount && ` · ${books.length}`}</p>}
            {containerId ? (
                <DroppableScroller external={externalDrop} containerId={containerId} bookIds={books.map(book => book.id)} label={title} className={scrollerClass}>
                    {cells}
                </DroppableScroller>
            ) : (
                <div className='group/row relative'>
                    <div ref={attachScrollFade} data-scroller aria-label={title} className={scrollerClass}>
                        {cells}
                    </div>
                    <ScrollArrows />
                </div>
            )}
            <Plank />
        </div>
    );
};

export const shelfLabel = (shelf, index) => shelf.name || `Repisa ${index + 1}`;

export const StandSection = ({ stand, shelves, booksByShelf, mode, showEdit = true, showHeader = true, draggable = false, collapsible = false }) => {
    const [collapsedIds, setCollapsedIds] = useSettings('collapsedStands', []);
    const isCollapsed = collapsible && collapsedIds.includes(stand.id);
    const toggleCollapsed = () => setCollapsedIds(isCollapsed ? collapsedIds.filter(id => id !== stand.id) : [...collapsedIds, stand.id]);
    const total = shelves.reduce((sum, shelf) => sum + (booksByShelf.get(shelf.id)?.length ?? 0), 0);

    // Per-stand fuzzy filter: only searches the books resting on this stand's shelves.
    const { tagsById } = useLibraryData();
    const [query, setQuery] = useState('');
    const [showAll, setShowAll] = useState(true);
    const [showShelves, setShowShelves] = useState(true);
    const standBooks = useMemo(() => shelves.flatMap(shelf => booksByShelf.get(shelf.id) ?? []), [shelves, booksByShelf]);
    const runSearch = useMemo(() => buildBookSearch(standBooks, tagsById), [standBooks, tagsById]);
    const matchedIds = useMemo(() => {
        const found = runSearch(query);
        return found ? new Set(found.map(book => book.id)) : null;
    }, [runSearch, query]);
    const visibleBooks = shelfId => {
        const list = booksByShelf.get(shelfId) ?? [];
        return matchedIds && !showAll ? list.filter(book => matchedIds.has(book.id)) : list;
    };
    return (
        <section data-block='StandSection' className='flex flex-col gap-2'>
            {showHeader && (
            <header className='flex items-center justify-between gap-2'>
                {collapsible && (
                    <Button variant='ghost' size='icon-sm' aria-label={isCollapsed ? 'Expandir librero' : 'Colapsar librero'} aria-expanded={!isCollapsed} onClick={toggleCollapsed}>
                        <CaretDownIcon weight='bold' className={cn('transition-transform', { '-rotate-90': isCollapsed })} />
                    </Button>
                )}
                <Link to='/stand/$id' params={{ id: stand.id }} className='group mr-auto flex min-w-0 items-center gap-2'>
                    <h2 className='truncate font-merriweather text-lg font-bold'>{stand.name}</h2>
                    <span className='rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums'>{total}</span>
                    <CaretRightIcon className='size-4 text-muted-foreground transition-transform group-hover:translate-x-1' />
                </Link>
                {showEdit && (
                    <Button variant='ghost' size='icon-sm' render={<Link to='/stand/$id/edit' params={{ id: stand.id }} />} nativeButton={false} aria-label='Acomodar librero'>
                        <PencilSimpleIcon />
                    </Button>
                )}
            </header>
            )}
            {(!isCollapsed || !showHeader) && (
            <>
            <StandFrame style={stand.style} header={
                <>
                    <StandSearch value={query} onChange={setQuery} name={stand.name} showAll={showAll} onToggleShowAll={() => setShowAll(value => !value)} showShelves={showShelves} onToggleShelves={() => setShowShelves(value => !value)} />
                    {matchedIds && matchedIds.size === 0 && <p className='mt-2 w-fit rounded-full bg-black/25 px-3 py-1 text-sm text-white/90 backdrop-blur-sm'>Sin coincidencias para “{query.trim()}”</p>}
                </>
            }>
                {shelves.map((shelf, index) => (!showShelves && matchedIds && !(booksByShelf.get(shelf.id) ?? []).some(book => matchedIds.has(book.id)) ? null : (
                    <ShelfRow key={shelf.id} title={shelfLabel(shelf, index)} books={sortByShelfOrder(visibleBooks(shelf.id))} mode={mode} containerId={draggable ? shelf.id : undefined} matchedIds={showAll ? matchedIds : null} filtered={Boolean(matchedIds) && !showAll} />
                )))}
            </StandFrame>
            </>
            )}
        </section>
    );
};
