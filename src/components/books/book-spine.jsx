import { getSpineHeightFactor, getSpineTextColor, getSpineWidth, fallbackSpineColor } from '@/helpers/spine';
import { getBookScale } from '@/helpers/book-shape';
import { cn } from '@/helpers/utils';

export const SPINE_HEIGHT = 176;

// "Espina": only the spine — rotated title/author on spine_color, text color by WCAG
// contrast, width from pages (clamped), tiny deterministic height variation from hash(id).
export const BookSpine = ({ book, className }) => {
    const design = book.spine ?? {};
    const color = book.spine_color ?? fallbackSpineColor(book.title);
    const textColor = design.text_color ?? getSpineTextColor(color);

    return (
        <div
            data-block='BookSpine'
            style={{
                '--spine-bg': color,
                '--spine-fg': textColor,
                '--spine-accent': design.accent_color ?? '#d4af37',
                '--spine-w': `${book.depth_mm ? Math.round(Math.min(90, Math.max(14, book.depth_mm * 1.6))) : getSpineWidth(book.pages)}px`,
                '--spine-h': `${Math.round(SPINE_HEIGHT * getBookScale(book) * (book.height_mm ? 1 : getSpineHeightFactor(book.id)))}px`,
            }}
            className={cn(
                'relative flex h-(--spine-h) w-(--spine-w) shrink-0 items-center justify-center self-end overflow-hidden rounded-xs bg-(--spine-bg) text-(--spine-fg) shadow-sm shadow-black/25',
                'before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-black/15',
                className,
            )}
        >
            {design.band && (
                <>
                    <span aria-hidden className='absolute inset-x-0 top-[10%] h-1 bg-(--spine-accent)' />
                    <span aria-hidden className='absolute inset-x-0 bottom-[10%] h-1 bg-(--spine-accent)' />
                </>
            )}
            <span className={cn('flex max-h-full items-center gap-2 px-1 py-2 [writing-mode:vertical-rl]', { 'rotate-180': design.orientation !== 'down' })}>
                <span className={cn('max-h-28 overflow-hidden text-[0.65rem] font-bold text-ellipsis whitespace-nowrap', { 'font-merriweather': design.font !== 'sans', 'font-noto': design.font === 'sans' })}>{book.title}</span>
                {design.show_author !== false && book.authors?.[0] && (
                    <span className='max-h-16 overflow-hidden font-noto text-[0.55rem] text-ellipsis whitespace-nowrap opacity-70'>{book.authors[0]}</span>
                )}
            </span>
        </div>
    );
};
