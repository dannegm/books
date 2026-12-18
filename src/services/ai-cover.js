import { supabase } from '@/services/supabase';

const post = async (path, body) => {
    const { data } = await supabase().auth.getSession();
    const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` },
        body: JSON.stringify(body),
    });
    if (response.status === 501) throw new Error('La IA no está configurada (falta OPENROUTER_API_KEY en el servidor)');
    if (!response.ok) throw new Error('La IA no respondió; inténtalo de nuevo');
    return response.json();
};

// -> { found, corners: [[x,y] x4 normalized 0..1, tl,tr,br,bl], orientation }
export const detectCoverCorners = image => post('/api/ai/cover-corners', { image });

// -> { image: dataUrl, model }
export const restoreCoverWithAi = ({ image, reference }) => post('/api/ai/restore-cover', { image, reference });

// -> { image: dataUrl, scale, model } (faithful generative upscale, scale 2 or 4)
export const upscaleCoverImage = ({ image, scale }) => post('/api/ai/upscale', { image, scale });
