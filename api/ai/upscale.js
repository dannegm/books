import { requireUser } from '../_r2.js';
import { isSafeImage } from './_openrouter.js';

// Real super-resolution (ESRGAN family) on fal.ai: it rebuilds edges and strokes instead of redrawing the cover,
// so text and artwork are not rewritten. FAL_KEY stays server-side (never VITE_*).
const ENDPOINT = process.env.FAL_UPSCALE_ENDPOINT || 'https://fal.run/fal-ai/esrgan';

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).end();
    const user = await requireUser(req, res);
    if (!user) return;
    const key = process.env.FAL_KEY;
    if (!key) return res.status(501).json({ error: 'upscale_not_configured' });
    const { image, scale } = req.body ?? {};
    if (!isSafeImage(image) || ![2, 4].includes(scale)) return res.status(400).json({ error: 'bad_request' });
    try {
        const response = await fetch(ENDPOINT, {
            method: 'POST',
            headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ image_url: image, scale, output_format: 'jpeg' }),
        });
        if (!response.ok) return res.status(502).json({ error: 'upscale_failed' });
        const url = (await response.json()).image?.url;
        if (typeof url !== 'string' || !url.startsWith('https://')) return res.status(502).json({ error: 'no_image' });
        const file = await fetch(url);
        if (!file.ok) return res.status(502).json({ error: 'no_image' });
        const type = (file.headers.get('content-type') || 'image/jpeg').split(';')[0];
        const data = `data:${type};base64,${Buffer.from(await file.arrayBuffer()).toString('base64')}`;
        if (!isSafeImage(data)) return res.status(502).json({ error: 'no_image' });
        return res.status(200).json({ image: data, scale });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}
