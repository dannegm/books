import { PutObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { nanoid } from 'nanoid';
import { BUCKET, KEY_PREFIX, r2, requireUser } from '../_r2.js';

const KINDS = new Set(['uploads', 'covers']);

// POST   -> presigned PUT urls (rows are inserted client-side after the upload succeeds)
// DELETE -> immediate deletion of removed photos; only ever touches keys under books/
export default async function handler(req, res) {
    if (!(await requireUser(req, res))) return;

    if (req.method === 'POST') {
        const { workspaceId, count = 1, kind = 'uploads' } = req.body ?? {};
        if (!workspaceId || !KINDS.has(kind) || count < 1 || count > 20) {
            return res.status(400).json({ error: 'invalid request' });
        }
        const uploads = await Promise.all(
            Array.from({ length: count }, async () => {
                const photoId = nanoid(8);
                const r2Key = `${KEY_PREFIX}${workspaceId}/${kind}/${photoId}.jpg`;
                const uploadUrl = await getSignedUrl(
                    r2,
                    new PutObjectCommand({ Bucket: BUCKET, Key: r2Key, ContentType: 'image/jpeg' }),
                    { expiresIn: 300 },
                );
                return { photoId, r2Key, uploadUrl };
            }),
        );
        return res.status(200).json({ uploads });
    }

    if (req.method === 'DELETE') {
        const { r2Keys } = req.body ?? {};
        const safeKeys = (r2Keys ?? []).filter(key => typeof key === 'string' && key.startsWith(KEY_PREFIX));
        if (safeKeys.length === 0) return res.status(400).json({ error: 'r2Keys is required' });
        await r2.send(new DeleteObjectsCommand({ Bucket: BUCKET, Delete: { Objects: safeKeys.map(Key => ({ Key })) } }));
        return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'POST, DELETE');
    return res.status(405).json({ error: 'method not allowed' });
}
