import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CameraIcon, CropIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { CroppedPhoto } from '@/ui/cropped-photo';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { PhotoCropDialog } from '@/components/photos/photo-crop-dialog';
import { addPhotosMutation, bookPhotosQuery, deletePhotoMutation, updatePhotoMutation } from '@/queries/photos';
import { useConfirm } from '@/hooks/use-confirm';
import { photoUrl, PHOTO_SIZE } from '@/helpers/photos';

// Evidence photos of the physical copy (condition, dedication, damage, receipt) — never the cover.
// Original stored untouched; framing saved as crop_x/crop_y/zoom/rotation/flip and square-masked at render.
export const PhotoGallery = ({ workspaceId, bookId }) => {
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const $input = useRef(null);
    const [selected, setSelected] = useState(null);
    const [cropOpen, setCropOpen] = useState(false);
    const [caption, setCaption] = useState('');

    const { data: photos = [] } = useQuery(bookPhotosQuery(bookId));
    const add = useMutation(addPhotosMutation());
    const update = useMutation(updatePhotoMutation());
    const remove = useMutation(deletePhotoMutation());
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['book-photos', bookId] });

    const handleFiles = async event => {
        const files = [...(event.target.files ?? [])];
        event.target.value = '';
        if (files.length === 0) return;
        try {
            await add.mutateAsync({ workspaceId, bookId, files, startOrder: photos.length });
            await refresh();
        } catch (error) {
            toast.error(error.message ?? 'No se pudieron subir las fotos');
        }
    };

    const open = photo => {
        setSelected(photo);
        setCaption(photo.caption ?? '');
    };

    const current = photos.find(photo => photo.id === selected?.id) ?? null;

    const handleDelete = async () => {
        if (!current) return;
        const ok = await confirm({ title: '¿Eliminar foto?', description: 'Se borra de forma permanente.', confirmLabel: 'Eliminar', variant: 'destructive', confirmText: 'eliminar' });
        if (!ok) return;
        await remove.mutateAsync(current);
        setSelected(null);
        await refresh();
    };

    const saveCaption = async () => {
        if (!current || caption === (current.caption ?? '')) return;
        await update.mutateAsync({ id: current.id, patch: { caption: caption.trim() || null } });
        await refresh();
    };

    return (
        <div data-block='PhotoGallery' className='flex flex-col gap-3'>
            <div className='grid grid-cols-3 gap-2 sm:grid-cols-4'>
                {photos.map(photo => (
                    <button key={photo.id} type='button' onClick={() => open(photo)} className='relative aspect-square overflow-hidden rounded-xl bg-muted shadow-sm ring-1 shadow-black/10 ring-foreground/10 transition-transform hover:-translate-y-0.5'>
                        <CroppedPhoto src={photoUrl(photo.r2_key, PHOTO_SIZE.CARD)} photo={photo} />
                    </button>
                ))}
                <button
                    type='button'
                    onClick={() => $input.current?.click()}
                    disabled={add.isPending}
                    className='flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-xs text-muted-foreground transition-colors hover:bg-muted/50 [&>svg]:size-6'
                >
                    {add.isPending ? <Spinner /> : <CameraIcon />}
                    Agregar foto
                </button>
            </div>
            <input ref={$input} type='file' accept='image/*' multiple hidden onChange={handleFiles} />

            <ResponsiveDialog open={Boolean(current)} onOpenChange={open => !open && setSelected(null)}>
                <ResponsiveDialogContent data-block='PhotoViewer'>
                    <ResponsiveDialogHeader>
                        <ResponsiveDialogTitle className='font-merriweather'>Foto del ejemplar</ResponsiveDialogTitle>
                    </ResponsiveDialogHeader>
                    {current && (
                        <div className='flex flex-col gap-3 px-4 sm:px-0'>
                            <div className='relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl bg-muted'>
                                <CroppedPhoto src={photoUrl(current.r2_key, PHOTO_SIZE.LIGHTBOX)} photo={current} />
                            </div>
                            <Input placeholder='Nota (dedicatoria, daño, recibo…)' value={caption} onChange={event => setCaption(event.target.value)} onBlur={saveCaption} />
                        </div>
                    )}
                    <ResponsiveDialogFooter>
                        <Button variant='destructive' onClick={handleDelete}>
                            <TrashIcon /> Eliminar
                        </Button>
                        <Button variant='outline' onClick={() => setCropOpen(true)}>
                            <CropIcon /> Ajustar
                        </Button>
                    </ResponsiveDialogFooter>
                </ResponsiveDialogContent>
            </ResponsiveDialog>

            {current && (
                <PhotoCropDialog
                    open={cropOpen}
                    onOpenChange={setCropOpen}
                    src={photoUrl(current.r2_key, PHOTO_SIZE.LIGHTBOX)}
                    photo={current}
                    onSave={async patch => {
                        await update.mutateAsync({ id: current.id, patch });
                        await refresh();
                    }}
                />
            )}
        </div>
    );
};
