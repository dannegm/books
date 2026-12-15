import { requireUser } from '../_r2.js';
import { callOpenRouter, isSafeImage } from './_openrouter.js';

const MODEL = process.env.OPENROUTER_VISION_MODEL || 'google/gemini-2.5-flash';

const PROMPT = `Find the FRONT COVER of the book in this photo. Reply with JSON only:
{"found": boolean, "corners": [[x,y],[x,y],[x,y],[x,y]], "orientation": "portrait"|"landscape"|"square"}
corners = the 4 corners of the front cover in order top-left, top-right, bottom-right, bottom-left AS SEEN ON THE COVER (rotate if the book is sideways), normalized 0..1 relative to the image width/height. Only the cover, not the spine or other objects.`;

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).end();
    const user = await requireUser(req, res);
    if (!user) return;
    const { image } = req.body ?? {};
    if (!isSafeImage(image)) return res.status(400).json({ error: 'bad_image' });
    try {
        const data = await callOpenRouter({
            model: MODEL,
            response_format: { type: 'json_object' },
            messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: image } }] }],
        });
        const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
        const corners = parsed.corners;
        const valid = parsed.found && Array.isArray(corners) && corners.length === 4 && corners.every(point => Array.isArray(point) && point.length === 2 && point.every(n => typeof n === 'number' && n >= -0.05 && n <= 1.05));
        return res.status(200).json(valid ? { found: true, corners, orientation: parsed.orientation ?? null } : { found: false });
    } catch (error) {
        return res.status(error.status ?? 500).json({ error: error.message });
    }
}
