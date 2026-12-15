import { createContext, useContext, useState } from 'react';
import { closestCenter, closestCorners, pointerWithin } from '@dnd-kit/core';
import { BookCover } from '@/components/books/book-cover';
import { BookSpine } from '@/components/books/book-spine';
import { useLibraryData } from '@/providers/library-provider';
import { useSettings } from '@/hooks/use-settings';
import { cn } from '@/helpers/utils';
import { TRAY, containerOf } from '@/hooks/use-book-moves';

// Live feedback while a book is dragged: which repisa will receive it, where, and (for a repisa the book
// is not already in) a dashed "hueco" the size of the book, with the books after it nudged aside.
// Same-repisa reordering already opens its gap through dnd-kit's sortable shifting, so only the highlight applies there.
const DropFeedbackContext = createContext(null);
export const DropFeedbackProvider = DropFeedbackContext.Provider;

export const GAP_SPACING = 6; // px, matches gap-1.5

export const useDropFeedback = containerId => {
    const feedback = useContext(DropFeedbackContext);
    const isTarget = Boolean(feedback) && feedback.containerId === containerId;
    return { isTarget, cross: isTarget && feedback.sourceId !== containerId, index: feedback?.index ?? 0, width: feedback?.width ?? 0 };
};

// The slot the book will take: a translucent "ghost" of the dragged book itself, at its real size.
export const DropGap = ({ width }) => {
    const feedback = useContext(DropFeedbackContext);
    const { booksById } = useLibraryData();
    const [mode] = useSettings('libraryDisplay', 'cover');
    const book = feedback ? booksById.get(feedback.bookId) : null;
    const spine = mode === 'spine';

    return (
        <div aria-hidden data-block='DropGap' className='pointer-events-none relative z-10 -ml-1.5 w-0 shrink-0 self-end'>
            <div
                style={{ '--gap-w': `${width}px` }}
                className={cn('absolute bottom-0 left-0 rounded-sm opacity-55 outline-2 outline-offset-2 outline-brand/70 outline-dashed saturate-75', { 'w-(--gap-w)': !spine })}
            >
                {book && (spine ? <BookSpine book={book} /> : <BookCover book={book} />)}
            </div>
        </div>
    );
};

// Names the repisa that will receive the book (only on the target).
export const DropLabel = ({ children }) => (
    <span className='pointer-events-none absolute top-1.5 left-1/2 z-20 max-w-[85%] -translate-x-1/2 truncate rounded-full bg-brand px-3 py-1 text-xs font-semibold text-brand-foreground shadow-lg'>↓ Soltar en {children}</span>
);

// While a book is dragged, every repisa fades except the target: put `group/dnd` + data-dragging on the root.
export const DIM_OTHERS = 'transition-opacity duration-200 group-data-[dragging=true]/dnd:opacity-50';
export const TARGET_CLASS = 'rounded-lg bg-brand/20 opacity-100! shadow-[inset_0_0_0_3px_var(--color-brand)]';

// What the pointer is actually over wins. Books beat the repisa that holds them (precise index), and a repisa
// beats nothing: with plain closestCorners an EMPTY repisa lost to a book of the neighbouring one, so it
// could never receive a drop. Falls back to the closest corners when the pointer is outside every target.
export const bookDropCollision = args => {
    const hits = pointerWithin(args);
    if (hits.length === 0) return closestCorners(args);
    const byId = new Map(args.droppableContainers.map(container => [container.id, container]));
    const books = hits.filter(hit => byId.get(hit.id)?.data.current?.type === 'book');
    if (books.length > 0) return closestCenter({ ...args, droppableContainers: books.map(hit => byId.get(hit.id)) });
    return [hits[0]];
};

// Style that nudges a book aside (no layout change, so dnd-kit's measured rects stay valid).
export const gapShiftStyle = (feedback, position) =>
    feedback.cross && position >= feedback.index ? { transform: `translateX(${feedback.width + GAP_SPACING}px)`, transition: 'transform 200ms ease' } : { transition: 'transform 200ms ease' };

// For whoever owns the DndContext: tracks the hovered drop spot.
export const useDropFeedbackState = ({ resolveDrop, owned }) => {
    const [feedback, setFeedback] = useState(null);

    const track = ({ active, over }) => {
        if (!over || String(active.id).startsWith('shelf:')) return setFeedback(null);
        const drop = resolveDrop(active, over, [active.id], owned);
        if (!drop) return setFeedback(null);
        const source = owned.find(book => book.id === active.id);
        const next = { ...drop, bookId: String(active.id), sourceId: source ? containerOf(source) : TRAY, width: active.rect.current.initial?.width ?? 80 };
        setFeedback(prev => (prev && prev.containerId === next.containerId && prev.index === next.index && prev.sourceId === next.sourceId && prev.bookId === next.bookId ? prev : next));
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
