import { requireUser } from '../_r2.js';
import { callOpenRouter, isSafeImage } from './_openrouter.js';

const MODEL = process.env.OPENROUTER_IMAGE_MODEL || 'google/gemini-2.5-flash-image';

const PROMPT = `Restore this photo of a book cover. Output ONLY the corrected cover image, same framing and same aspect ratio.
Be strictly faithful: do NOT change, add, remove or re-spell any text, logo, illustration or layout; keep the original colors and design.
Output at the highest resolution you can (at least 1920 px on the long side), with crisp, clean, well-defined edges on every shape, letter and illustration outline; never soft or blurry.
Only fix: uneven lighting, shadows, glare/reflections, color cast, noise, blur and sharpness. If a detail is unreadable, leave it as it is instead of inventing it.`;

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).end();
    const user = await requireUser(req, res);
    if (!user) return;
    const { image, reference } = req.body ?? {};
    if (!isSafeImage(image) || (reference && !isSafeImage(reference))) return res.status(400).json({ error: 'bad_image' });
    const content = [
        { type: 'text', text: reference ? `${PROMPT}\nThe second image is a clean reference of the same book: use it ONLY to match the exact text and design; keep the first image's framing.` : PROMPT },
        { type: 'image_url', image_url: { url: image } },
        ...(reference ? [{ type: 'image_url', image_url: { url: reference } }] : []),
    ];
    try {
        const data = await callOpenRouter({ model: MODEL, modalities: ['image', 'text'], messages: [{ role: 'user', content }] });
        const url = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
        if (!isSafeImage(url)) return res.status(502).json({ error: 'no_image' });
        return res.status(200).json({ image: url, model: MODEL });
    } catch (error) {
        return res.status(error.status ?? 500).json({ error: error.message });
    }
}
