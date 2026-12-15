import { supabase } from '@/services/supabase';
import { deleteR2Objects, uploadImage } from '@/services/uploads';
import { processImageFile } from '@/helpers/image-pipeline';

const MAX_DIMENSION = Number(import.meta.env.VITE_BOOKS_MAX_IMAGE_DIMENSION) || 2000;

export const bookPhotosQuery = (bookId, opts) => ({
    queryKey: ['book-photos', bookId],
    queryFn: async () => {
        const { data, error } = await supabase().from('book_photos').select('*').eq('book_id', bookId).order('order');
        if (error) throw error;
        return data;
    },
    enabled: !!bookId,
    ...opts,
});

// Evidence photos: original stored untouched (only resized/EXIF-stripped), no crop step on capture.
export const addPhotosMutation = () => ({
    mutationFn: async ({ workspaceId, bookId, files, startOrder = 0 }) => {
        const rows = [];
        for (const [index, file] of files.entries()) {
            const blob = await processImageFile(file, MAX_DIMENSION);
            const r2Key = await uploadImage({ workspaceId, blob, kind: 'uploads' });
            rows.push({ book_id: bookId, r2_key: r2Key, order: startOrder + index });
        }
        const { error } = await supabase().from('book_photos').insert(rows);
        if (error) throw error;
    },
});

export const updatePhotoMutation = () => ({
    mutationFn: async ({ id, patch }) => {
        const { error } = await supabase().from('book_photos').update(patch).eq('id', id);
        if (error) throw error;
    },
});

export const deletePhotoMutation = () => ({
    mutationFn: async photo => {
        const { error } = await supabase().from('book_photos').delete().eq('id', photo.id);
        if (error) throw error;
        await deleteR2Objects([photo.r2_key]);
    },
});

// Uploaded cover: a photo in R2 under books/{workspace}/covers/, framing in books.cover_crop.
export const uploadCover = async ({ workspaceId, file }) => {
    const blob = await processImageFile(file, MAX_DIMENSION);
    return uploadImage({ workspaceId, blob, kind: 'covers' });
};
