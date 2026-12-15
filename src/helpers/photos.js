// sizeId maps 1:1 to the SIZE_WHITELIST index+1 in the endpoints photo-resize
// proxy (endpoints/src/endpoints/stuffbox/router.js) — the proxy is reused
// unchanged, only the R2 key prefix (books/...) differs.
export const PHOTO_SIZE = {
    LIST: 1, // 48px
    CARD: 2, // 200px — cover grids, gallery thumbs
    DECK: 3, // 360px
    LIGHTBOX: 4, // 600px — detail cover, crop editor
    ORIGINAL: 'o',
};

const PHOTO_PROXY_URL = import.meta.env.VITE_PHOTO_PROXY_URL;
const RATIO_WHITELIST = [1, 2, 3];

const getPixelRatio = () => {
    const rounded = Math.round(window.devicePixelRatio || 1);
    return Math.min(Math.max(rounded, RATIO_WHITELIST[0]), RATIO_WHITELIST.at(-1));
};

export const photoUrl = (r2Key, sizeId) => `${PHOTO_PROXY_URL}/stuffbox/photo/${sizeId}/${getPixelRatio()}/${r2Key}`;

export const fileSignature = file => `${file.name}:${file.size}:${file.lastModified}`;
