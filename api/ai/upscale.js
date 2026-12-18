import { requireUser } from '../_r2.js';
import { callOpenRouter, isSafeImage } from './_openrouter.js';

// "Súper resolución" with the image model already configured for the cover AI (no extra service). It is generative,
// so the prompt pins it to a strictly faithful upscale: same content, only more resolution and cleaner edges.
const MODEL = process.env.OPENROUTER_UPSCALE_MODEL || process.env.OPENROUTER_IMAGE_MODEL || 'google/gemini-2.5-flash-image';

const prompt = scale => `Upscale this low-resolution photo of a book cover to ${scale}x its size and output ONLY the upscaled image, same framing and same aspect ratio.
Be strictly faithful: do NOT change, add, remove or re-spell any text, logo, illustration or layout, and keep the exact colors and design.
Reconstruct fine detail: make every edge, letter outline and shape sharp and well defined, remove compression artifacts and blur. If a detail is too small to be read with certainty, keep it as it is instead of inventing it.
Output at the highest resolution you can (at least 1920 px on the long side).`;

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).end();
    const user = await requireUser(req, res);
    if (!user) return;
    const { image, scale } = req.body ?? {};
    if (!isSafeImage(image) || ![2, 4].includes(scale)) return res.status(400).json({ error: 'bad_request' });
    try {
        const data = await callOpenRouter({
            model: MODEL,
            modalities: ['image', 'text'],
            messages: [{ role: 'user', content: [{ type: 'text', text: prompt(scale) }, { type: 'image_url', image_url: { url: image } }] }],
        });
        const url = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
        if (!isSafeImage(url)) return res.status(502).json({ error: 'no_image' });
        return res.status(200).json({ image: url, scale, model: MODEL });
    } catch (error) {
        return res.status(error.status ?? 500).json({ error: error.message });
    }
}
