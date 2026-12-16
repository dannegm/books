import { useState } from 'react';
import { cn } from '@/helpers/utils';
import { getBookwormsCoverStyle, getOpenLibraryCoverUrl, getPlaceholderGradient, getUploadedCoverUrl } from '@/helpers/book-cover';
import { PHOTO_SIZE } from '@/helpers/photos';
import { CoverArt } from '@/components/books/cover-art';
import { CroppedPhoto } from '@/ui/cropped-photo';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { DEFAULT_ASPECT, getBookAspect, isStandardAspect } from '@/helpers/book-shape';

const Placeholder = ({ book }) =>
    book.cover_design ? (
        <CoverArt book={book} design={book.cover_design} />
    ) : (
    <div style={{ background: getPlaceholderGradient(book) }} className='flex size-full items-end p-[8%]'>
        <span className='line-clamp-5 font-merriweather text-[0.7rem] leading-snug text-balance text-white/85 sm:text-xs'>{book.title}</span>
    </div>
    );

// Marks covers redrawn by a generative model: they may contain errors.
const AiBadge = ({ reviewed }) => (
    <Tooltip>
        <TooltipTrigger
            render={
                <span
                    className={cn('absolute top-1 left-1 z-10 rounded px-1 text-[0.6rem] leading-4 font-semibold tracking-wide text-white', {
                        'bg-black/65': !reviewed,
                        'bg-emerald-700/85': reviewed,
                    })}
                />
            }
        >
            IA
        </TooltipTrigger>
        <TooltipContent>{reviewed ? 'Portada redibujada con IA, revisada por ti' : 'Portada redibujada con IA; puede contener errores'}</TooltipContent>
    </Tooltip>
);

// THE cover component: every cover is aspect-book (340/510 = 2:3), whatever its
// source. Sources are forced into 2:3 with cover-fit. Provenance is books.cover_source.
export const BookCover = ({ book, size = PHOTO_SIZE.CARD, className, style, children }) => {
    const [failed, setFailed] = useState(false);
    const source = failed ? 'none' : book.cover_source;
    const aspect = getBookAspect(book);
    const standard = isStandardAspect(aspect);

    const body = (
        <>
            {source === 'bookworms' && book.cover_ref && (
                <div style={getBookwormsCoverStyle(book.cover_ref)} className='absolute inset-0 bg-neutral-200 dark:bg-neutral-700' />
            )}
            {source === 'openlibrary' && book.cover_ref && (
                <img
                    src={getOpenLibraryCoverUrl(book.cover_ref)}
                    alt=''
                    loading='lazy'
                    decoding='async'
                    onError={() => setFailed(true)}
                    className='absolute inset-0 size-full object-cover'
                />
            )}
            {source === 'upload' && book.cover_r2_key && <CroppedPhoto src={getUploadedCoverUrl(book.cover_r2_key, size)} photo={book.cover_crop} fit='cover' />}
            {(source === 'none' || (!book.cover_ref && !book.cover_r2_key)) && <Placeholder book={book} />}
            {book.cover_treatment === 'ai' && source === 'upload' && <AiBadge reviewed={book.cover_ai_reviewed} />}
            {children}
        </>
    );

    if (standard) {
        return (
            <div data-block='BookCover' style={style} className={cn('relative aspect-book w-full overflow-hidden rounded-(--cover-radius,var(--radius-lg)) bg-muted shadow-(--cover-shadow,0_1px_3px_rgb(0_0_0/0.1))', className)}>
                {body}
            </div>
        );
    }

    // Other shapes keep their real proportion, contained in the standard 2:3 cell and resting on its bottom edge.
    return (
        <div data-block='BookCover' style={style} className={cn('flex aspect-book w-full items-end justify-center', className)}>
            <div
                style={{ '--cover-aspect': aspect }}
                className={cn('relative aspect-(--cover-aspect) overflow-hidden rounded-(--cover-radius,var(--radius-lg)) bg-muted shadow-(--cover-shadow,0_1px_3px_rgb(0_0_0/0.1))', {
                    'w-full': aspect >= DEFAULT_ASPECT,
                    'h-full': aspect < DEFAULT_ASPECT,
                })}
            >
                {body}
            </div>
        </div>
    );
};
