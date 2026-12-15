import { S3Client } from '@aws-sdk/client-s3';

export const BUCKET = process.env.R2_BUCKET;
export const KEY_PREFIX = `${process.env.R2_KEY_PREFIX || 'books'}/`;

export const r2 = new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT,
    // R2 only serves path-style requests.
    forcePathStyle: true,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
});

// Server code only exists to hide the R2 secret; the caller still has to be a
// signed-in Supabase user. Fails closed when the Supabase env is missing.
export const requireUser = async (req, res) => {
    const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    if (!url || !key || !token) {
        res.status(401).json({ error: 'unauthorized' });
        return null;
    }
    const response = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
    if (!response.ok) {
        res.status(401).json({ error: 'unauthorized' });
        return null;
    }
    return response.json();
};

// Destructive routes: the caller must additionally be books.profiles.is_super_admin
// (checked with the caller's own token, so RLS applies).
export const requireAdmin = async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return null;
    const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    const response = await fetch(`${url}/rest/v1/profiles?select=is_super_admin&uuid=eq.${user.id}`, {
        headers: { apikey: key, Authorization: `Bearer ${token}`, 'Accept-Profile': 'books' },
    });
    const [profile] = response.ok ? await response.json() : [];
    if (!profile?.is_super_admin) {
        res.status(403).json({ error: 'forbidden' });
        return null;
    }
    return user;
};
