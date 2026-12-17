import { getSpineHeightFactor, getSpineTextColor, getSpineWidth, fallbackSpineColor } from '@/helpers/spine';
import { getBookScale } from '@/helpers/book-shape';
import { getSpineFont, normalizeSpineDesign } from '@/helpers/spine-design';
import { cn } from '@/helpers/utils';

export const SPINE_HEIGHT = 176;
const LINE = 'linear-gradient(var(--spine-accent), var(--spine-accent))';

// Decorations are drawn in the spine's own coordinates (top/bottom of the spine), under the text.
const Decor = ({ id }) => {
    switch (id) {
        case 'bands':
            return (
                <>
                    <span aria-hidden className='absolute inset-x-0 top-[10%] h-1 bg-(--spine-accent)' />
                    <span aria-hidden className='absolute inset-x-0 bottom-[10%] h-1 bg-(--spine-accent)' />
                </>
            );
        case 'double':
            return (
                <>
                    <span aria-hidden className='absolute inset-x-0 top-[9%] h-1.5 border-y border-(--spine-accent)' />
                    <span aria-hidden className='absolute inset-x-0 bottom-[9%] h-1.5 border-y border-(--spine-accent)' />
                </>
            );
        case 'triple': {
            const style = { backgroundImage: `${LINE}, ${LINE}, ${LINE}`, backgroundSize: '100% 1px, 100% 2px, 100% 1px', backgroundPosition: '0 0, 0 3px, 0 7px', backgroundRepeat: 'no-repeat' };
            return (
                <>
                    <span aria-hidden style={style} className='absolute inset-x-0 top-[9%] h-2' />
                    <span aria-hidden style={style} className='absolute inset-x-0 bottom-[9%] h-2' />
                </>
            );
        }
        case 'frame':
            return <span aria-hidden className='absolute inset-1 rounded-[1px] border border-(--spine-accent)' />;
        case 'caps':
            return (
                <>
                    <span aria-hidden className='absolute inset-x-0 top-0 h-[12%] bg-(--spine-accent)' />
                    <span aria-hidden className='absolute inset-x-0 bottom-0 h-[12%] bg-(--spine-accent)' />
                </>
            );
        case 'cap-top':
            return <span aria-hidden className='absolute inset-x-0 top-0 h-[12%] bg-(--spine-accent)' />;
        case 'cap-bottom':
            return <span aria-hidden className='absolute inset-x-0 bottom-0 h-[12%] bg-(--spine-accent)' />;
        case 'diagonal':
            return (
                <>
                    <span aria-hidden style={{ clipPath: 'polygon(0 0, 100% 0, 100% 5%, 0 14%)' }} className='absolute inset-0 bg-(--spine-accent)' />
                    <span aria-hidden style={{ clipPath: 'polygon(0 86%, 100% 95%, 100% 100%, 0 100%)' }} className='absolute inset-0 bg-(--spine-accent)' />
                </>
            );
        case 'chevron':
            return (
                <>
                    <span aria-hidden style={{ clipPath: 'polygon(0 0, 100% 0, 100% 5%, 50% 13%, 0 5%)' }} className='absolute inset-0 bg-(--spine-accent)' />
                    <span aria-hidden style={{ clipPath: 'polygon(0 95%, 50% 87%, 100% 95%, 100% 100%, 0 100%)' }} className='absolute inset-0 bg-(--spine-accent)' />
                </>
            );
        case 'scallop': {
            const top = { backgroundImage: 'radial-gradient(circle at 50% 0, var(--spine-accent) 0 0.4rem, transparent 0.42rem)', backgroundSize: '0.8rem 0.45rem', backgroundRepeat: 'repeat-x', backgroundPosition: 'center top' };
            const bottom = { ...top, backgroundImage: 'radial-gradient(circle at 50% 100%, var(--spine-accent) 0 0.4rem, transparent 0.42rem)', backgroundPosition: 'center bottom' };
            return (
                <>
                    <span aria-hidden style={top} className='absolute inset-x-0 top-0 h-[0.45rem]' />
                    <span aria-hidden style={bottom} className='absolute inset-x-0 bottom-0 h-[0.45rem]' />
                </>
            );
        }
        case 'diag-top':
            return <span aria-hidden style={{ clipPath: 'polygon(0 0, 100% 0, 100% 5%, 0 14%)' }} className='absolute inset-0 bg-(--spine-accent)' />;
        case 'diag-top-inv':
            return <span aria-hidden style={{ clipPath: 'polygon(0 0, 100% 0, 100% 14%, 0 5%)' }} className='absolute inset-0 bg-(--spine-accent)' />;
        case 'diag-bottom':
            return <span aria-hidden style={{ clipPath: 'polygon(0 86%, 100% 95%, 100% 100%, 0 100%)' }} className='absolute inset-0 bg-(--spine-accent)' />;
        case 'diag-bottom-inv':
            return <span aria-hidden style={{ clipPath: 'polygon(0 95%, 100% 86%, 100% 100%, 0 100%)' }} className='absolute inset-0 bg-(--spine-accent)' />;
        case 'gradient':
            return <span aria-hidden style={{ backgroundImage: 'linear-gradient(to bottom, var(--spine-bg), var(--spine-accent))' }} className='absolute inset-0' />;
        case 'stripes': {
            const style = { backgroundImage: 'repeating-linear-gradient(45deg, var(--spine-accent) 0 2px, transparent 2px 5px)' };
            return (
                <>
                    <span aria-hidden style={style} className='absolute inset-x-0 top-0 h-[11%]' />
                    <span aria-hidden style={style} className='absolute inset-x-0 bottom-0 h-[11%]' />
                </>
            );
        }
        case 'dots':
            return (
                <>
                    {['top-[7%]', 'bottom-[7%]'].map(position => (
                        <span key={position} aria-hidden className={cn('absolute inset-x-0 flex justify-center gap-0.5', position)}>
                            {[0, 1, 2].map(dot => (
                                <span key={dot} className='size-1 rounded-full bg-(--spine-accent)' />
                            ))}
                        </span>
                    ))}
                </>
            );
        case 'ornament':
            return (
                <>
                    <span aria-hidden className='absolute inset-x-0 top-[5%] text-center text-[0.6rem] leading-none text-(--spine-accent)'>
                        ✦
                    </span>
                    <span aria-hidden className='absolute inset-x-0 bottom-[5%] text-center text-[0.6rem] leading-none text-(--spine-accent)'>
                        ✦
                    </span>
                </>
            );
        case 'fade':
            return <span aria-hidden className='absolute inset-0 bg-linear-to-t from-black/35 via-transparent to-white/10' />;
        default:
            return null;
    }
};

// "Espina": only the spine. The text lives in a box as long as the spine and rotated 90°, so it is
// ordinary horizontal text (1 or 2 title lines, any font/size) and not browser vertical writing.
export const BookSpine = ({ book, className, fill = false }) => {
    const design = normalizeSpineDesign(book.spine);
    const font = getSpineFont(design.font);
    const color = book.spine_color ?? fallbackSpineColor(book.title);
    const textColor = design.text_color ?? getSpineTextColor(color);
    const author = design.show_author ? book.authors?.[0] : null;
    const inline = design.author_inline && !!author;

    // Width follows the pages/thickness, but never narrower than the text block needs.
    const titleRem = 0.65 * design.font_scale;
    const authorRem = 0.55 * design.font_scale;
    const needed = Math.ceil((design.lines * titleRem * 1.25 + (author && !design.author_inline ? authorRem * 1.3 : 0)) * 16 + 10);
    const base = book.depth_mm ? Math.round(Math.min(90, Math.max(14, book.depth_mm * 1.6))) : getSpineWidth(book.pages);
    const width = Math.max(base, needed);
    const height = Math.round(SPINE_HEIGHT * getBookScale(book) * (book.height_mm ? 1 : getSpineHeightFactor(book.id)));

    return (
        <div
            data-block='BookSpine'
            style={{
                '--spine-bg': color,
                '--spine-fg': textColor,
                '--spine-accent': design.accent_color,
                '--spine-w': fill ? '100cqw' : `${width}px`,
                '--spine-h': fill ? '100cqh' : `${height}px`,
                '--spine-rot': design.orientation === 'down' ? '90deg' : '-90deg',
                '--spine-title': `${titleRem}rem`,
                '--spine-author': `${authorRem}rem`,
                '--spine-lines': design.lines,
                fontFamily: font.family,
            }}
            className={cn(
                'relative h-(--spine-h) w-(--spine-w) shrink-0 self-end overflow-hidden rounded-xs bg-(--spine-bg) text-(--spine-fg) shadow-(--cover-shadow,0_1px_3px_rgb(0_0_0/0.25))',
                'before:absolute before:inset-y-0 before:left-0 before:z-10 before:w-1 before:bg-black/15',
                { 'size-full! @container-size': fill },
                className,
            )}
        >
            <Decor id={design.decor} />
            <div
                style={{
                    paddingLeft: design.margin_start ? `calc(var(--spine-h) * ${design.margin_start / 100})` : undefined,
                    paddingRight: design.margin_end ? `calc(var(--spine-h) * ${design.margin_end / 100})` : undefined,
                }}
                className={cn('absolute top-1/2 left-1/2 flex h-(--spine-w) w-(--spine-h) -translate-x-1/2 -translate-y-1/2 rotate-(--spine-rot) px-[14%]', {
                    'flex-row items-center gap-[0.4em]': inline,
                    'flex-col justify-center': !inline,
                    'justify-start': inline && design.align === 'start',
                    'justify-center': inline && (design.align === 'center' || (design.align === 'between' && !author)),
                    'justify-end': inline && design.align === 'end',
                    'justify-between': inline && design.align === 'between' && author,
                    'items-start text-left': !inline && design.align === 'start',
                    'items-center text-center': !inline && (design.align === 'center' || design.align === 'between'),
                    'items-end text-right': !inline && design.align === 'end',
                    uppercase: design.uppercase,
                })}
            >
                <span
                    style={{ fontWeight: font.weight, WebkitLineClamp: design.lines }}
                    className={cn('max-w-full overflow-hidden text-(length:--spine-title) leading-tight text-ellipsis', {
                        'whitespace-nowrap': design.lines === 1,
                        '[display:-webkit-box] [-webkit-box-orient:vertical] text-balance': design.lines === 2,
                        'min-w-0': inline,
                    })}
                >
                    {book.title}
                </span>
                {author && <span className='min-w-0 max-w-full truncate text-(length:--spine-author) leading-tight opacity-70'>{author}</span>}
            </div>
        </div>
    );
};
