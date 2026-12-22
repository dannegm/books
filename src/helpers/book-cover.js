import { hashString } from '@/helpers/hash';
import { photoUrl, PHOTO_SIZE } from '@/helpers/photos';

const BUCKET_URL = import.meta.env.VITE_BUCKET_URL;
const OPENLIBRARY_COVERS = 'https://covers.openlibrary.org';

// bookworms covers are NOT urls: 4x3 sprite sheets, 12 covers per sheet.
const SPRITE_COLUMNS = 4;
const SPRITE_ROWS = 3;

export const GRADIENTS = [
    'linear-gradient(160deg, #1e0f2e, #4a1a6e)',
    'linear-gradient(160deg, #0d2218, #1a5c38)',
    'linear-gradient(160deg, #2a0808, #8a2020)',
    'linear-gradient(160deg, #0a1828, #1a4878)',
    'linear-gradient(160deg, #1a1008, #5c3218)',
    'linear-gradient(160deg, #08181a, #0d4848)',
    'linear-gradient(160deg, #1a0820, #5a1a7a)',
    'linear-gradient(160deg, #181200, #6a500a)',
    'linear-gradient(160deg, #080818, #18186a)',
    'linear-gradient(160deg, #180810, #6a1040)',
];

export const getPlaceholderGradient = book => GRADIENTS[hashString(book.id ?? book.title ?? '') % GRADIENTS.length];

export const getBookwormsSprite = coverId => {
    const id = Number(coverId);
    const sheet = Math.floor(id / (SPRITE_COLUMNS * SPRITE_ROWS));
    return {
        url: `${BUCKET_URL}/covers/${sheet}.webp`,
        x: id % SPRITE_COLUMNS,
        y: Math.floor(id / SPRITE_COLUMNS) % SPRITE_ROWS,
    };
};

// bookworms covers are CSS backgrounds (no onError), so existence is checked by loading the sprite sheet once.
export const bookwormsCoverExists = coverId =>
    new Promise(resolve => {
        if (coverId == null || coverId === '') return resolve(false);
        const image = new Image();
        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);
        image.src = getBookwormsSprite(coverId).url;
    });

export const getBookwormsCoverStyle = coverId => {
    const { url, x, y } = getBookwormsSprite(coverId);
    return {
        backgroundImage: `url(${url})`,
        backgroundSize: `${SPRITE_COLUMNS * 100}% ${SPRITE_ROWS * 100}%`,
        backgroundPosition: `${x === 0 ? 0 : (x / (SPRITE_COLUMNS - 1)) * 100}% ${y === 0 ? 0 : (y / (SPRITE_ROWS - 1)) * 100}%`,
    };
};

// cover_ref for openlibrary is stored as "id/12345" or "isbn/9780..."
export const getOpenLibraryCoverUrl = (ref, size = 'L') => `${OPENLIBRARY_COVERS}/b/${ref}-${size}.jpg?default=false`;

export const getUploadedCoverUrl = (r2Key, sizeId = PHOTO_SIZE.CARD) => photoUrl(r2Key, sizeId);

// Default priority at save: upload > bookworms > openlibrary > none.
export const pickDefaultCover = candidates => {
    const order = ['upload', 'bookworms', 'openlibrary'];
    for (const source of order) {
        const hit = candidates.find(candidate => candidate.source === source);
        if (hit) return hit;
    }
    return { source: 'none', ref: null };
};
