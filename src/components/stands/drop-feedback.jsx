import { createContext, useContext, useState } from 'react';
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

export const DropGap = ({ width }) => (
    <div aria-hidden data-block='DropGap' className='pointer-events-none relative -ml-1.5 w-0 shrink-0 self-stretch'>
        <div style={{ '--gap-w': `${width}px` }} className='absolute bottom-0 left-0 aspect-book w-(--gap-w) rounded-sm border-2 border-dashed border-brand/70 bg-brand/15' />
    </div>
);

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
