import { ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { BUCKET, KEY_PREFIX, r2, requireAdmin } from '../_r2.js';

const listKeys = async () => {
    const keys = [];
    let ContinuationToken;
    do {
        // Prefix: never list (or delete) objects that belong to stuffbox.
        const { Contents, NextContinuationToken } = await r2.send(
            new ListObjectsV2Command({ Bucket: BUCKET, Prefix: KEY_PREFIX, ContinuationToken }),
        );
        (Contents ?? []).forEach(object => keys.push(object.Key));
        ContinuationToken = NextContinuationToken;
    } while (ContinuationToken);
    return keys;
};

// Admin "optimizar almacenamiento": deletes every object under books/ that no
// book_photos.r2_key / books.cover_r2_key references (the client sends the referenced keys).
export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
    const user = await requireAdmin(req, res);
    if (!user) return;

    const { referencedKeys = [] } = req.body ?? {};
    const referenced = new Set(referencedKeys);
    const allKeys = await listKeys();
    const orphans = allKeys.filter(key => !referenced.has(key));

    for (let i = 0; i < orphans.length; i += 1000) {
        const batch = orphans.slice(i, i + 1000);
        await r2.send(new DeleteObjectsCommand({ Bucket: BUCKET, Delete: { Objects: batch.map(Key => ({ Key })) } }));
    }
    return res.status(200).json({ totalObjects: allKeys.length, deletedCount: orphans.length });
}
