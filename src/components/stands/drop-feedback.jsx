import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { closestCenter, closestCorners, pointerWithin } from '@dnd-kit/core';
import { BookCover } from '@/components/books/book-cover';
import { BookSpine } from '@/components/books/book-spine';
import { useLibraryData } from '@/providers/library-provider';
import { getBookScale } from '@/helpers/book-shape';
import { cn } from '@/helpers/utils';
import { TRAY, containerOf } from '@/hooks/use-book-moves';

// Live feedback while a book is dragged: which repisa will receive it, where, and (for a repisa the book
// is not already in) a dashed "hueco" the size of the book, with the books after it nudged aside.
// Same-repisa reordering already opens its gap through dnd-kit's sortable shifting, so only the highlight applies there.
const DropFeedbackContext = createContext(null);
export const DropFeedbackProvider = DropFeedbackContext.Provider;

export const useDropFeedback = containerId => {
    const feedback = useContext(DropFeedbackContext);
    const isTarget = Boolean(feedback) && feedback.containerId === containerId;
    return { isTarget, cross: isTarget && feedback.sourceId !== containerId, index: feedback?.index ?? 0, widthCss: feedback?.widthCss ?? '5rem' };
};

// The slot the book will take: a translucent "ghost" of the dragged book, sized and placed exactly like the real
// cell it will become (same width as on the shelf, resting on the plank; `lift` = the cell's bottom padding).
export const DropGap = ({ lift = false, inFlow = false }) => {
    const feedback = useContext(DropFeedbackContext);
    const { booksById } = useLibraryData();
    const book = feedback ? booksById.get(feedback.bookId) : null;
    const spine = feedback?.mode === 'spine';
    if (!book) return null;

    const ghost = (
        <div
            style={spine ? undefined : { width: feedback.widthCss }}
            className={cn('rounded-sm opacity-55 outline-2 outline-offset-2 outline-brand/70 outline-dashed saturate-75 [--cover-radius:0.125rem]', {
                'absolute left-0': !inFlow,
                'bottom-0': !inFlow && !lift,
                'bottom-2': !inFlow && lift,
            })}
        >
            {spine ? <BookSpine book={book} /> : <BookCover book={book} />}
        </div>
    );

    // In an empty repisa there are no neighbours to measure against, so the ghost takes real space (the row
    // grows to fit it and keeps its own top padding as air). Elsewhere it hovers over the gap without moving layout.
    if (inFlow) return <div aria-hidden data-block='DropGap' className={cn('pointer-events-none shrink-0', { 'pb-2': lift })}>{ghost}</div>;
    return (
        <div aria-hidden data-block='DropGap' className='pointer-events-none relative z-10 w-0 shrink-0 self-end'>
            {ghost}
        </div>
    );
};

// Room the row needs so the ghost (book width x 1.5 tall) never touches the top edge: the ghost height plus air.
// Standard books fit inside the rows' normal minimum, so rows only grow for unusually tall (big) books.
export const ghostRoomStyle = feedback => (feedback.cross ? { minHeight: `calc(${feedback.widthCss} * 1.5 + 2.5rem)` } : undefined);

// Names the repisa that will receive the book (only on the target).
export const DropLabel = ({ children }) => (
    <span className='pointer-events-none absolute top-1.5 left-1/2 z-20 max-w-[85%] -translate-x-1/2 truncate rounded-full bg-brand px-3 py-1 text-xs font-semibold text-brand-foreground shadow-lg'>↓ Soltar en {children}</span>
);

// While a book is dragged, every repisa fades except the target: put `group/dnd` + data-dragging on the root.
export const DIM_OTHERS = 'transition-opacity duration-200 group-data-[dragging=true]/dnd:opacity-50';
// No outline: the target "lights up" (warm wash from above + a soft inner glow). No rounding of its own, so it
// takes the shape of whatever it is applied to.
const GLOW = 'bg-linear-to-b from-amber-200/25 via-amber-100/8 to-amber-200/12 shadow-[inset_0_0_2.5rem_0.25rem_rgb(255_210_130/0.3)]';
export const TARGET_CLASS = `${GLOW} opacity-100!`;

// Light overlay covering a repisa (name bar and books) but not the plank it rests on. Put it inside a `relative` repisa wrapper.
export const ShelfGlow = ({ active }) => (
    <span aria-hidden data-block='ShelfGlow' className={cn('pointer-events-none absolute inset-x-0 top-0 bottom-(--plank-h,0.25rem) z-20 opacity-0 transition-opacity duration-200', GLOW, { 'opacity-100': active })} />
);

// What the pointer is actually over wins. Books beat the repisa that holds them (precise index), and a repisa
// beats nothing: with plain closestCorners an EMPTY repisa lost to a book of the neighbouring one, so it
// could never receive a drop. Falls back to the closest corners when the pointer is outside every target.
export const bookDropCollision = args => {
    const hits = pointerWithin(args);
    if (hits.length === 0) return closestCorners(args);
    const byId = new Map(args.droppableContainers.map(container => [container.id, container]));
    const books = hits.filter(hit => byId.get(hit.id)?.data.current?.type === 'book');
    if (books.length > 0) {
        // The pointer only picks the repisa. Inside it, the book closest to the dragged card itself (not to the
        // pointer, which can sit anywhere on the card) is the one the drop is relative to, so the result matches
        // what you see under the card.
        const shelfOf = id => byId.get(id)?.data.current?.sortable?.containerId;
        const shelf = shelfOf(books[0].id);
        const siblings = args.droppableContainers.filter(container => container.data.current?.type === 'book' && (!shelf || shelfOf(container.id) === shelf));
        return closestCenter({ ...args, droppableContainers: siblings });
    }
    return [hits[0]];
};

// Spacing: the zero-width anchor adds one flex gap on each side, so the ghost sits one gap after the previous
// book and the books after it only need to move by the ghost's own width to keep one gap on its right too.
// Style that nudges a book aside (no layout change, so dnd-kit's measured rects stay valid).
export const gapShiftStyle = (feedback, position) =>
    feedback.cross && position >= feedback.index ? { transform: `translateX(${feedback.widthCss})`, transition: 'transform 200ms ease' } : { transition: 'transform 200ms ease' };

// For whoever owns the DndContext: tracks the hovered drop spot.
// `mode`: library display mode; `fixedRem`: cell width when books are not scaled by size (the editor).
export const useDropFeedbackState = ({ resolveDrop, owned, mode = 'cover', fixedRem = null }) => {
    const [feedback, setFeedback] = useState(null);

    const track = ({ active, over }) => {
        if (!over || String(active.id).startsWith('shelf:')) return setFeedback(null);
        const drop = resolveDrop(active, over, [active.id], owned);
        if (!drop) return setFeedback(null);
        const source = owned.find(book => book.id === active.id);
        const next = { ...drop, bookId: String(active.id), sourceId: source ? containerOf(source) : TRAY, mode, widthCss: mode === 'spine' ? `${active.rect.current.initial?.width ?? 24}px` : `${fixedRem ?? 5 * getBookScale(source ?? {})}rem` };
        setFeedback(prev => (prev && prev.containerId === next.containerId && prev.index === next.index && prev.sourceId === next.sourceId && prev.bookId === next.bookId && prev.widthCss === next.widthCss ? prev : next));
    };

    return { feedback, track, clear: () => setFeedback(null) };
};

// A drag must never be read as a click (a link opening the book, or the editor toggling a selection).
// The browser still fires `click` when the pointer is released over the element it started on, and
// dnd-kit's own click blocker is not enough (a blocked click lets the anchor navigate by default).
// So: swallow every click in the capture phase from drag start until shortly after it ends.
let suppressClicksUntil = 0;

if (typeof window !== 'undefined') {
    window.addEventListener(
        'click',
        event => {
            if (Date.now() >= suppressClicksUntil) return;
            event.preventDefault();
            event.stopPropagation();
        },
        true,
    );
}

export const dragClickGuard = {
    start: () => {
        // Safety net: if a drag ever fails to report its end, clicks come back after 10 s instead of never.
        suppressClicksUntil = Date.now() + 10000;
    },
    end: () => {
        suppressClicksUntil = Date.now() + 350;
    },
};

// Stops the browser's native HTML5 drag of anchors/images, which fights with dnd-kit's pointer drag.
export const preventNativeDrag = event => event.preventDefault();

// A successful drop plays a "settle into place" animation on the book's NEW cell instead of dnd-kit's
// return-to-origin one (which, since the data updates a tick later, made a good drop look like it failed).
// The return animation stays for cancelled / invalid drops. `placedId` = the book that was just dropped.
const PlacedContext = createContext(null);
export const PlacedProvider = PlacedContext.Provider;
export const useIsPlaced = id => useContext(PlacedContext) === id;

export const usePlacedState = () => {
    const [placedId, setPlacedId] = useState(null);
    const $timer = useRef();
    const markPlaced = id => {
        setPlacedId(id);
        clearTimeout($timer.current);
        $timer.current = setTimeout(() => setPlacedId(null), 900);
    };
    useEffect(() => () => clearTimeout($timer.current), []);
    return { placedId, markPlaced };
};
