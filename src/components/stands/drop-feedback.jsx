import { createContext, useContext, useState } from 'react';
import { closestCenter, closestCorners, pointerWithin } from '@dnd-kit/core';
import { PlusIcon } from '@phosphor-icons/react';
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

// The slot the book will take: book-sized, solid brand color and an unmistakable "Aquí".
export const DropGap = ({ width }) => (
    <div aria-hidden data-block='DropGap' className='pointer-events-none relative z-10 -ml-1.5 w-0 shrink-0 self-stretch'>
        <div
            style={{ '--gap-w': `${width}px` }}
            className='absolute bottom-0 left-0 flex aspect-book w-(--gap-w) flex-col items-center justify-center gap-1 rounded-sm border-2 border-brand bg-brand/30 text-xs font-bold text-brand shadow-[0_0_1rem_var(--color-brand)] [&>svg]:size-6'
        >
            <PlusIcon weight='bold' />
            Aquí
        </div>
    </div>
);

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
        const next = { ...drop, sourceId: source ? containerOf(source) : TRAY, width: active.rect.current.initial?.width ?? 80 };
        setFeedback(prev => (prev && prev.containerId === next.containerId && prev.index === next.index && prev.sourceId === next.sourceId ? prev : next));
    };

    return { feedback, track, clear: () => setFeedback(null) };
};
