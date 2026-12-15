// Open Library answers 1x1 pixel gifs for "no picture" — treat those as missing.
export const checkPixel = url =>
    new Promise(resolve => {
        const img = document.createElement('img');
        img.onload = () => resolve(img.width === 1 && img.height === 1);
        img.onerror = () => resolve(true);
        img.src = url;
    });
