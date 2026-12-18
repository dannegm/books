import { useFileDrop } from '@/hooks/use-file-drop';
import { useRef } from 'react';
import { CameraIcon, CropIcon, MagnifyingGlassIcon, ProhibitIcon, UploadSimpleIcon, ArrowUUpLeftIcon } from '@phosphor-icons/react';
import { BookCover } from '@/components/books/book-cover';
import { Book3D } from '@/components/books/book-3d';
import { Button } from '@/ui/button';
import { Checkbox } from '@/ui/checkbox';
import { Spinner } from '@/ui/spinner';
import { IconAction } from '@/components/books/form-primitives';
import { PHOTO_SIZE } from '@/helpers/photos';
import { cn } from '@/helpers/utils';

const isSelected = (cover, choice) => cover.cover_source === choice.source && (choice.source === 'upload' || choice.source === 'none' || cover.cover_ref === choice.ref);

// The cover on its own (no box), as a Book3D: hovering it turns the book to show the designed spine. The form shows it
// beside the tabs; `book` feeds the spine (pages, color, design), `coverBook` the front.
export const CoverPreview = ({ book, coverBook, isUploading, className }) => (
    <div data-block='CoverPreview' className={className}>
        <Book3D book={book} coverBook={coverBook} size={PHOTO_SIZE.LIGHTBOX}>
            {isUploading && (
                <span className='flex-center absolute inset-0 z-20 bg-background/60 backdrop-blur-[1px]'>
                    <Spinner className='size-6' />
                </span>
            )}
        </Book3D>
    </div>
);

// The sources to pick the cover from + the cover tools (upload, Open Library, from a photo, crop).
// `choices`: [{ source, ref, key }]; the tool callbacks are wired by the form, this is presentation only.
export const CoverPanel = ({ cover, choices, title, bookId, onPick, onUpload, onDropFile, onSearch, onExtract, onCrop, onReviewed, onRevert, isUploading, className }) => {
    const $file = useRef(null);
    const showChoices = choices.length > 1;
    const { isOver, dropProps } = useFileDrop({ onFile: onDropFile, disabled: isUploading || !onDropFile });

    return (
        <div data-block='CoverPanel' {...dropProps} className={cn('relative flex flex-col gap-4', className)}>
            {isOver && (
                <div className='flex-center pointer-events-none absolute -inset-2 z-10 rounded-2xl border-2 border-dashed border-brand bg-brand/10 text-sm font-medium text-brand backdrop-blur-[1px]'>Suelta la imagen para subirla</div>
            )}
            <div className='flex min-w-0 flex-1 flex-col gap-3'>
            <div className='flex flex-wrap items-center gap-2'>
                <Button type='button' variant='outline' size='sm' disabled={isUploading} onClick={() => $file.current?.click()}>
                    <UploadSimpleIcon data-icon='inline-start' />
                    Subir imagen
                </Button>
                <Button type='button' variant='outline' size='sm' onClick={onSearch}>
                    <MagnifyingGlassIcon data-icon='inline-start' />
                    Buscar en Open Library
                </Button>
                <Button type='button' variant='outline' size='sm' disabled={isUploading} onClick={onExtract}>
                    <CameraIcon data-icon='inline-start' />
                    Extraer de una foto
                </Button>
                {cover.cover_source === 'upload' && cover.cover_r2_key && (
                    <Button type='button' variant='outline' size='sm' onClick={onCrop}>
                        <CropIcon data-icon='inline-start' />
                        Encuadrar
                    </Button>
                )}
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
                            style={{ '--cover-radius': '0.3rem' }}
                            className={cn('relative w-11 shrink-0 overflow-hidden rounded-(--cover-radius) ring-2 ring-transparent transition-all outline-none focus-visible:ring-ring/60', {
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
