// Shared OpenRouter call for the cover AI routes. The key stays server-side (never VITE_*).
export const callOpenRouter = async body => {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) throw Object.assign(new Error('ai_not_configured'), { status: 501 });
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!response.ok) throw Object.assign(new Error('ai_failed'), { status: 502 });
    return response.json();
};

// Data URLs only, JPEG/PNG/WebP, capped (~6 MB) so the route cannot be used as a free proxy.
export const isSafeImage = value => typeof value === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length < 8_000_000;
