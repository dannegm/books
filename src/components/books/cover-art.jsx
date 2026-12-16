import { coverDesignBackground, coverFont, normalizeCoverDesign } from '@/helpers/cover-design';
import { cn } from '@/helpers/utils';

// Ornament layers, all positioned over the cover and sized in container units so they scale with it.
const Decor = ({ id }) => {
    switch (id) {
        case 'frame':
            return <span aria-hidden className='absolute inset-[6%] border-[0.8cqw] border-(--accent)' />;
        case 'double':
            return (
                <>
                    <span aria-hidden className='absolute inset-[5%] border-[0.8cqw] border-(--accent)' />
                    <span aria-hidden className='absolute inset-[9%] border-[0.4cqw] border-(--accent)' />
                </>
            );
        case 'bands':
            return (
                <>
                    <span aria-hidden className='absolute inset-x-0 top-[8%] h-[3%] bg-(--accent)' />
                    <span aria-hidden className='absolute inset-x-0 top-[13%] h-[1%] bg-(--accent)' />
                    <span aria-hidden className='absolute inset-x-0 bottom-[8%] h-[3%] bg-(--accent)' />
                </>
            );
        case 'corner':
            return <span aria-hidden style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }} className='absolute top-0 left-0 size-[38%] bg-(--accent)' />;
        case 'stripes':
            return <span aria-hidden style={{ backgroundImage: 'repeating-linear-gradient(135deg, var(--accent) 0 1.2cqw, transparent 1.2cqw 5cqw)' }} className='absolute inset-0 opacity-25' />;
        case 'dots':
            return <span aria-hidden style={{ backgroundImage: 'radial-gradient(var(--accent) 0.9cqw, transparent 1cqw)', backgroundSize: '6cqw 6cqw' }} className='absolute inset-0 opacity-30' />;
        case 'vignette':
            return <span aria-hidden className='absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/45' />;
        default:
            return null;
    }
};

const ALIGN = { left: 'text-left items-start', center: 'text-center items-center', right: 'text-right items-end' };
const VALIGN = { top: 'justify-start', center: 'justify-center', bottom: 'justify-end' };

// A designed cover (see helpers/cover-design.js): fills its parent, scales with container query units.
export const CoverArt = ({ book, design: raw }) => {
    const design = normalizeCoverDesign(raw);
    const font = coverFont(design);
    const author = design.show_author ? book.authors?.[0] : null;

    return (
        <div
            data-block='CoverArt'
            style={{ background: coverDesignBackground(design), color: design.text_color, '--accent': design.accent_color }}
            className='@container relative size-full overflow-hidden'
        >
            <Decor id={design.decor} />
            <div className={cn('relative flex size-full flex-col gap-[3cqw] p-[14%]', ALIGN[design.align], VALIGN[design.valign])}>
                <span
                    style={{ fontFamily: font.family, fontWeight: font.weight, fontSize: `${9 * design.font_scale}cqw` }}
                    className='line-clamp-6 max-w-full leading-tight text-balance [overflow-wrap:anywhere]'
                >
                    {book.title}
                </span>
                {author && <span style={{ fontSize: `${4.6 * design.font_scale}cqw` }} className='max-w-full truncate leading-tight opacity-80'>{author}</span>}
            </div>
        </div>
    );
};
