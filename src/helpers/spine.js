import { hashString } from '@/helpers/hash';
import { getBookwormsSprite, getOpenLibraryCoverUrl, getUploadedCoverUrl } from '@/helpers/book-cover';
import { photoUrl, PHOTO_SIZE } from '@/helpers/photos';

// Deterministic fallback: never fail, never random per render.
export const fallbackSpineColor = title => `hsl(${hashString(title ?? '') % 360} 38% 32%)`;

const toHex = (r, g, b) => `#${[r, g, b].map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`;

const loadImage = url =>
    new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = url;
    });

const rgbToHsl = (r, g, b) => {
    const [rn, gn, bn] = [r / 255, g / 255, b / 255];
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const lightness = (max + min) / 2;
    const delta = max - min;
    if (delta === 0) return { h: 0, s: 0, l: lightness };
    const saturation = delta / (1 - Math.abs(2 * lightness - 1));
    let hue;
    if (max === rn) hue = ((gn - bn) / delta) % 6;
    else if (max === gn) hue = (bn - rn) / delta + 2;
    else hue = (rn - gn) / delta + 4;
    return { h: (hue * 60 + 360) % 360, s: saturation, l: lightness };
};

// Downsample to a tiny canvas, bucket by hue/lightness, ignore near-white/black/
// low-saturation pixels, return the average color of the most populous bucket.
const dominantColor = imageData => {
    const buckets = new Map();
    for (let i = 0; i < imageData.data.length; i += 4) {
        const [r, g, b, a] = [imageData.data[i], imageData.data[i + 1], imageData.data[i + 2], imageData.data[i + 3]];
        if (a < 200) continue;
        const { h, s, l } = rgbToHsl(r, g, b);
        if (l > 0.92 || l < 0.08 || s < 0.18) continue;
        const key = `${Math.floor(h / 20)}:${Math.floor(l * 4)}`;
        const bucket = buckets.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
        bucket.count += 1;
        bucket.r += r;
        bucket.g += g;
        bucket.b += b;
        buckets.set(key, bucket);
    }
    const best = [...buckets.values()].sort((a, b) => b.count - a.count)[0];
    if (!best) return null;
    return toHex(best.r / best.count, best.g / best.count, best.b / best.count);
};

const getCoverImageSource = book => {
    if (book.cover_source === 'upload' && book.cover_r2_key) return { url: getUploadedCoverUrl(book.cover_r2_key, PHOTO_SIZE.CARD) };
    if (book.cover_source === 'openlibrary' && book.cover_ref) return { url: getOpenLibraryCoverUrl(book.cover_ref, 'M') };
    if (book.cover_source === 'bookworms' && book.cover_ref) return { sprite: getBookwormsSprite(book.cover_ref) };
    return null;
};

// Cached on books.spine_color by the caller. Falls back to a hash color when
// there is no cover or the canvas is tainted (CORS).
export const computeSpineColor = async book => {
    const source = getCoverImageSource(book);
    if (!source) return book.cover_design?.bg ?? fallbackSpineColor(book.title);

    try {
        const image = await loadImage(source.url ?? source.sprite.url);
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 36;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (source.sprite) {
            const cellWidth = image.naturalWidth / 4;
            const cellHeight = image.naturalHeight / 3;
            context.drawImage(image, source.sprite.x * cellWidth, source.sprite.y * cellHeight, cellWidth, cellHeight, 0, 0, 24, 36);
        } else {
            context.drawImage(image, 0, 0, 24, 36);
        }
        return dominantColor(context.getImageData(0, 0, 24, 36)) ?? fallbackSpineColor(book.title);
    } catch {
        return fallbackSpineColor(book.title);
    }
};

// Width / height of the cover image as it really is (the proxy only downsizes, it never crops). Bookworms sprite cells
// are 2:3 by construction. Null when there is no image or it can't be loaded. Never rounded to the default proportion: only an
// (almost) exact 2:3 reads as 2:3.
export const getCoverAspect = async book => {
    const source = getCoverImageSource(book);
    if (!source) return null;
    try {
        const image = await loadImage(source.url ?? source.sprite.url);
        const aspect = source.sprite ? image.naturalWidth / 4 / (image.naturalHeight / 3) : image.naturalWidth / image.naturalHeight;
        if (!Number.isFinite(aspect) || aspect <= 0) return null;
        return Math.abs(aspect - 2 / 3) < 0.002 ? 2 / 3 : Math.round(aspect * 1000) / 1000;
    } catch {
        return null;
    }
};

const parseColor = color => {
    if (color.startsWith('#')) {
        const hex = color.slice(1);
        return [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16));
    }
    const match = color.match(/hsl\((\d+)\s+(\d+)%\s+(\d+)%\)/);
    if (!match) return [60, 60, 60];
    const [h, s, l] = [Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100];
    const a = s * Math.min(l, 1 - l);
    const f = n => {
        const k = (n + h / 30) % 12;
        return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255);
    };
    return [f(0), f(8), f(4)];
};

// Any colour the spine can have (#hex or the hsl() fallback) as #hex, which is what the colour pickers take.
export const colorToHex = color => toHex(...parseColor(color));

const luminance = ([r, g, b]) => {
    const [rl, gl, bl] = [r, g, b].map(value => {
        const channel = value / 255;
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
};

// WCAG contrast: pick white or near-black text, whichever reads better.
export const getSpineTextColor = background => {
    const bg = luminance(parseColor(background));
    const contrastWhite = 1.05 / (bg + 0.05);
    const contrastBlack = (bg + 0.05) / 0.05;
    return contrastWhite >= contrastBlack ? '#ffffff' : '#1a1410';
};

export const getSpineWidth = pages => {
    const clamped = Math.min(900, Math.max(80, pages || 280));
    return Math.round(28 + (clamped / 900) * 36);
};

// Tiny deterministic height variation (0.88 - 1.0), like real books on a shelf.
export const getSpineHeightFactor = id => 0.88 + (hashString(id) % 13) / 100;
