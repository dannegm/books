import { useRef } from 'react';
import { CameraIcon, CropIcon, MagnifyingGlassIcon, ProhibitIcon, UploadSimpleIcon, ArrowUUpLeftIcon } from '@phosphor-icons/react';
import { BookCover } from '@/components/books/book-cover';
import { Checkbox } from '@/ui/checkbox';
import { Spinner } from '@/ui/spinner';
import { IconAction } from '@/components/books/form-primitives';
import { PHOTO_SIZE } from '@/helpers/photos';
import { cn } from '@/helpers/utils';

const isSelected = (cover, choice) => cover.cover_source === choice.source && (choice.source === 'upload' || choice.source === 'none' || cover.cover_ref === choice.ref);

// Cover preview + the sources to pick from + the cover tools (upload, Open Library, from a photo, crop).
// `choices`: [{ source, ref, key }]; the tool callbacks are wired by the form, this is presentation only.
export const CoverPanel = ({ book, cover, choices, title, bookId, onPick, onUpload, onSearch, onExtract, onCrop, onReviewed, onRevert, isUploading, className }) => {
    const $file = useRef(null);
    const showChoices = choices.length > 1;

    return (
        <div data-block='CoverPanel' className={cn('flex items-start gap-4 lg:flex-col lg:items-center', className)}>
            <div className='relative w-28 shrink-0 sm:w-36 lg:w-44'>
                <BookCover book={book} size={PHOTO_SIZE.LIGHTBOX} className='rounded-md shadow-xl ring-1 shadow-black/30 ring-black/10' />
                {isUploading && (
                    <span className='flex-center absolute inset-0 rounded-md bg-background/60 backdrop-blur-[1px]'>
                        <Spinner className='size-6' />
                    </span>
                )}
            </div>

            <div className='flex min-w-0 flex-1 flex-col gap-3 lg:w-full lg:flex-none lg:items-center'>
            <div className='flex items-center gap-1.5'>
                <IconAction label='Subir imagen' icon={UploadSimpleIcon} disabled={isUploading} onClick={() => $file.current?.click()} />
                <IconAction label='Buscar en Open Library' icon={MagnifyingGlassIcon} onClick={onSearch} />
                <IconAction label='Extraer de una foto' icon={CameraIcon} disabled={isUploading} onClick={onExtract} />
                {cover.cover_source === 'upload' && cover.cover_r2_key && <IconAction label='Encuadrar' icon={CropIcon} onClick={onCrop} />}
                <input ref={$file} type='file' accept='image/*' hidden onChange={onUpload} />
            </div>

            {showChoices && (
                <div className='flex max-w-full gap-2 overflow-x-auto px-1 py-1'>
                    {choices.map(choice => (
                        <button
                            key={choice.key}
                            type='button'
                            aria-label={choice.source === 'none' ? 'Sin portada' : `Portada de ${choice.source}`}
                            aria-pressed={isSelected(cover, choice)}
                            onClick={() => onPick(choice)}
                            className={cn('relative w-11 shrink-0 overflow-hidden rounded-[0.3rem] ring-2 ring-transparent transition-all outline-none focus-visible:ring-ring/60', {
                                'ring-brand': isSelected(cover, choice),
                                'opacity-70 hover:opacity-100': !isSelected(cover, choice),
                            })}
                        >
                            {choice.source === 'none' ? (
                                <span className='flex-center aspect-book w-full bg-muted text-muted-foreground [&>svg]:size-4'>
                                    <ProhibitIcon />
                                </span>
                            ) : (
                                <BookCover
                                    book={{
                                        id: bookId,
                                        title,
                                        cover_source: choice.source,
                                        cover_ref: choice.ref,
                                        cover_r2_key: choice.source === 'upload' ? cover.cover_r2_key : null,
                                        cover_crop: choice.source === 'upload' ? cover.cover_crop : null,
                                    }}
                                />
                            )}
                        </button>
                    ))}
                </div>
            )}

            {cover.cover_treatment === 'ai' && (
                <div className='flex w-full items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/15 px-3 py-2 text-xs'>
                    <label className='flex items-center gap-2'>
                        <Checkbox checked={cover.cover_ai_reviewed} onCheckedChange={checked => onReviewed(Boolean(checked))} />
                        <span>IA · revisada</span>
                    </label>
                    {cover.cover_original_r2_key && <IconAction label='Revertir al original' icon={ArrowUUpLeftIcon} size='icon-sm' onClick={onRevert} />}
                </div>
            )}
            </div>
        </div>
    );
};
