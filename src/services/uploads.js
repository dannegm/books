import { supabase } from '@/services/supabase';

const authHeaders = async () => {
    const { data } = await supabase().auth.getSession();
    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.session?.access_token ?? ''}`,
    };
};

// kind: 'uploads' (evidence photos) | 'covers' (uploaded covers)
export const presignUploads = async ({ workspaceId, count, kind = 'uploads' }) => {
    const res = await fetch('/api/uploads/presign', {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({ workspaceId, count, kind }),
    });
    if (!res.ok) throw new Error('No se pudieron generar las URLs de subida.');
    const { uploads } = await res.json();
    return uploads;
};

export const uploadToR2 = async (uploadUrl, blob) => {
    const res = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
    if (!res.ok) throw new Error('Falló la subida de la foto.');
};

export const deleteR2Objects = async r2Keys => {
    if (r2Keys.length === 0) return;
    await fetch('/api/uploads/presign', {
        method: 'DELETE',
        headers: await authHeaders(),
        body: JSON.stringify({ r2Keys }),
    });
};

// Uploads one processed blob end to end and returns its R2 key.
export const uploadImage = async ({ workspaceId, blob, kind }) => {
    const [upload] = await presignUploads({ workspaceId, count: 1, kind });
    await uploadToR2(upload.uploadUrl, blob);
    return upload.r2Key;
};

// Admin-only: referenced keys are read via Supabase (admin RLS sees every
// workspace), then the optimize function deletes whatever is left under books/.
export const optimizeStorage = async () => {
    const client = supabase();
    const [photos, covers] = await Promise.all([
        client.from('book_photos').select('r2_key'),
        client.from('books').select('cover_r2_key, cover_original_r2_key').or('cover_r2_key.not.is.null,cover_original_r2_key.not.is.null'),
    ]);
    if (photos.error) throw photos.error;
    if (covers.error) throw covers.error;

    const referencedKeys = [...photos.data.map(row => row.r2_key), ...covers.data.flatMap(row => [row.cover_r2_key, row.cover_original_r2_key]).filter(Boolean)];
    const res = await fetch('/api/uploads/optimize', {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({ referencedKeys }),
    });
    if (!res.ok) throw new Error('No se pudo optimizar el almacenamiento.');
    return res.json();
};
