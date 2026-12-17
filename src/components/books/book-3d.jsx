import { useState } from 'react';
import { BookCover } from '@/components/books/book-cover';
import { BookSpine } from '@/components/books/book-spine';
import { DEFAULT_ASPECT, getBookAspect } from '@/helpers/book-shape';
import { fallbackSpineColor } from '@/helpers/spine';
import { cn } from '@/helpers/utils';

// A cover that behaves like a physical book: a hinge line on the cover, page edges on the right and the real
// designed spine on the left. Hover (or tap) turns the book so the spine faces you. Sizes use container
// units, so it scales with whatever width the parent gives it.
export const Book3D = ({ book, coverBook, size, children }) => {
    const [flipped, setFlipped] = useState(false);
    const ratio = Math.min(0.2, Math.max(0.1, (book.pages ?? 250) / 2500));
    const color = book.spine_color ?? fallbackSpineColor(book.title);
    // The 3D box takes the cover's real proportion (not the 2:3 cell), so the spine is always exactly as tall as the cover.
    const aspect = getBookAspect(coverBook ?? book);
    const boxCover = { ...coverBook, cover_aspect: DEFAULT_ASPECT };
    const boxWidth = `${Math.min(1, aspect / DEFAULT_ASPECT) * 100}%`;

    return (
        <div data-block='Book3D' style={{ '--cover-radius': '0.125rem' }} className='relative z-10 flex aspect-book w-full items-start justify-center'>
            <button
                type='button'
                aria-pressed={flipped}
                aria-label='Ver el lomo del libro'
                onClick={() => setFlipped(value => !value)}
                style={{ width: boxWidth, aspectRatio: aspect }}
                className='group/book block shrink-0 cursor-pointer outline-none @container'
            >
              <div style={{ '--d': `max(${Math.round(ratio * 100)}cqw, 1.75rem)`, perspective: '700cqw' }} className='size-full'>
                <div
                    style={{ transformStyle: 'preserve-3d' }}
                    className={cn('relative size-full transition-transform duration-700 ease-out group-hover/book:transform-[rotateY(58deg)] group-focus-visible/book:transform-[rotateY(58deg)]', { 'transform-[rotateY(58deg)]': flipped })}
                >
                    <div style={{ transform: 'translateZ(calc(var(--d) / 2))' }} className='relative size-full'>
                        <BookCover book={boxCover} size={size} className='aspect-auto size-full'>
                            <span aria-hidden className='pointer-events-none absolute inset-y-0 left-[5%] z-10 w-px bg-black/20' />
                            <span aria-hidden className='pointer-events-none absolute inset-y-0 left-[calc(5%+1px)] z-10 w-px bg-white/25' />
                        </BookCover>
                        {children}
                    </div>
                    <div aria-hidden style={{ backgroundColor: color, transform: 'rotateY(180deg) translateZ(calc(var(--d) / 2))', backfaceVisibility: 'hidden' }} className='absolute inset-0 rounded-xs' />
                    <div aria-hidden style={{ width: 'var(--d)', left: 'calc(50% - var(--d) / 2)', transform: 'rotateY(-90deg) translateZ(50cqw)', backfaceVisibility: 'hidden' }} className='absolute inset-y-0 overflow-hidden'>
                        <BookSpine book={book} fill />
                    </div>
                    <div
                        aria-hidden
                        style={{ width: 'var(--d)', left: 'calc(50% - var(--d) / 2)', transform: 'rotateY(90deg) translateZ(50cqw)', backfaceVisibility: 'hidden', backgroundImage: 'repeating-linear-gradient(to bottom, rgb(0 0 0 / 0.1) 0 1px, transparent 1px 3px)' }}
                        className='absolute inset-y-0 rounded-r-sm bg-stone-100'
                    />
                </div>
              </div>
            </button>
        </div>
    );
};
