// Canvas toolkit for the cover extractor: perspective straightening, faithful (non-generative)
// enhancement and a structural comparison used to flag AI results that changed too much.

const MAX_SOURCE = 5000; // keep (almost) every real pixel of the photo: the crop is where resolution is scarce
// Straightened covers are at least Full HD on their long side (1920 px); 2000 leaves room for the sharpening pass.
const OUTPUT_LONG_SIDE = 2000;
export const MIN_COVER_LONG_SIDE = 1920;

export const canvasOf = (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
};

export const toBitmap = async blob => {
    try {
        return await createImageBitmap(blob, { imageOrientation: 'from-image' });
    } catch {
        return createImageBitmap(blob);
    }
};

export const bitmapToCanvas = (bitmap, maxSide = MAX_SOURCE) => {
    const ratio = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = canvasOf(Math.round(bitmap.width * ratio), Math.round(bitmap.height * ratio));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
};

export const canvasToBlob = (canvas, quality = 0.92) => new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));

export const canvasToDataUrl = (canvas, maxSide = 1280, quality = 0.85) => {
    const ratio = Math.min(1, maxSide / Math.max(canvas.width, canvas.height));
    if (ratio === 1) return canvas.toDataURL('image/jpeg', quality);
    const scaled = canvasOf(Math.round(canvas.width * ratio), Math.round(canvas.height * ratio));
    scaled.getContext('2d').drawImage(canvas, 0, 0, scaled.width, scaled.height);
    return scaled.toDataURL('image/jpeg', quality);
};

export const dataUrlToCanvas = async dataUrl => {
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const canvas = canvasOf(image.naturalWidth, image.naturalHeight);
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas;
};

export const blobToDataUrl = blob =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });

// ---- Perspective ------------------------------------------------------------------------------

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// corners: [tl, tr, br, bl] in pixels. Measured proportion of the cover (width / height).
export const measureAspect = corners => {
    const [tl, tr, br, bl] = corners;
    return (distance(tl, tr) + distance(bl, br)) / 2 / ((distance(tl, bl) + distance(tr, br)) / 2);
};

// Real pixels the cover covers in the photo (long side of the quad): the true resolution we have to work with.
export const quadLongSide = corners => {
    const [tl, tr, br, bl] = corners;
    return Math.round(Math.max(distance(tl, tr), distance(bl, br), distance(tl, bl), distance(tr, br)));
};

// Snap common ratios so slightly skewed photos still give a clean standard cover.
export const snapAspect = aspect => {
    if (Math.abs(aspect - 2 / 3) < 0.04) return 2 / 3;
    if (Math.abs(aspect - 1) < 0.05) return 1;
    if (Math.abs(aspect - 4 / 3) < 0.06) return 4 / 3;
    return Math.round(aspect * 1000) / 1000;
};

// Solves the 3x3 homography mapping the unit output rectangle onto the source quad.
const solveHomography = (dest, src) => {
    const matrix = [];
    for (let i = 0; i < 4; i++) {
        const [x, y] = dest[i];
        const [u, v] = src[i];
        matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
        matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    }
    for (let col = 0; col < 8; col++) {
        let pivot = col;
        for (let row = col + 1; row < 8; row++) if (Math.abs(matrix[row][col]) > Math.abs(matrix[pivot][col])) pivot = row;
        [matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]];
        for (let row = 0; row < 8; row++) {
            if (row === col) continue;
            const factor = matrix[row][col] / matrix[col][col];
            for (let k = col; k < 9; k++) matrix[row][k] -= factor * matrix[col][k];
        }
    }
    return matrix.map((row, index) => row[8] / row[index]);
};

// Straightens the quad into a front-facing rectangle of the given aspect (bilinear sampling).
export const warpQuad = (sourceCanvas, corners, aspect, longSide = OUTPUT_LONG_SIDE) => {
    const width = aspect >= 1 ? longSide : Math.round(longSide * aspect);
    const height = aspect >= 1 ? Math.round(longSide / aspect) : longSide;
    const [a, b, c, d, e, f, g, h] = solveHomography(
        [[0, 0], [width, 0], [width, height], [0, height]],
        corners,
    );

    const sw = sourceCanvas.width;
    const sh = sourceCanvas.height;
    const source = sourceCanvas.getContext('2d').getImageData(0, 0, sw, sh).data;
    const out = canvasOf(width, height);
    const ctx = out.getContext('2d');
    const image = ctx.createImageData(width, height);
    const target = image.data;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const w = g * x + h * y + 1;
            const u = (a * x + b * y + c) / w;
            const v = (d * x + e * y + f) / w;
            const index = (y * width + x) * 4;
            if (u < 0 || v < 0 || u >= sw - 1 || v >= sh - 1) {
                target[index + 3] = 255;
                continue;
            }
            const x0 = Math.floor(u);
            const y0 = Math.floor(v);
            const fx = u - x0;
            const fy = v - y0;
            const i00 = (y0 * sw + x0) * 4;
            const i10 = i00 + 4;
            const i01 = i00 + sw * 4;
            const i11 = i01 + 4;
            for (let ch = 0; ch < 3; ch++) {
                target[index + ch] =
                    source[i00 + ch] * (1 - fx) * (1 - fy) + source[i10 + ch] * fx * (1 - fy) + source[i01 + ch] * (1 - fx) * fy + source[i11 + ch] * fx * fy;
            }
            target[index + 3] = 255;
        }
    }
    ctx.putImageData(image, 0, 0);
    return out;
};

// ---- Faithful enhancement (no generative model: it cannot change text or artwork) ----------------

const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

export const enhanceFaithful = source => {
    const { width, height } = source;
    const out = canvasOf(width, height);
    const ctx = out.getContext('2d');
    ctx.drawImage(source, 0, 0);
    const image = ctx.getImageData(0, 0, width, height);
    const data = image.data;

    // 1. Flatten uneven lighting: estimate the slow illumination with a heavily downscaled copy.
    const small = canvasOf(24, Math.max(8, Math.round((24 * height) / width)));
    small.getContext('2d').drawImage(source, 0, 0, small.width, small.height);
    const smooth = canvasOf(width, height);
    const smoothCtx = smooth.getContext('2d');
    smoothCtx.imageSmoothingQuality = 'high';
    smoothCtx.drawImage(small, 0, 0, width, height);
    const illumination = smoothCtx.getImageData(0, 0, width, height).data;
    let mean = 0;
    for (let i = 0; i < data.length; i += 16) mean += luma(illumination[i], illumination[i + 1], illumination[i + 2]);
    mean /= data.length / 16;
    const strength = 0.65;
    for (let i = 0; i < data.length; i += 4) {
        const local = Math.max(20, luma(illumination[i], illumination[i + 1], illumination[i + 2]));
        const gain = Math.min(1.6, Math.max(0.75, 1 + ((mean / local) - 1) * strength));
        data[i] *= gain;
        data[i + 1] *= gain;
        data[i + 2] *= gain;
    }

    // 2. Auto levels (same stretch for all channels so hues are preserved).
    const histogram = new Uint32Array(256);
    for (let i = 0; i < data.length; i += 4) histogram[Math.min(255, Math.round(luma(data[i], data[i + 1], data[i + 2])))]++;
    const total = (width * height) | 0;
    let acc = 0;
    let lo = 0;
    let hi = 255;
    for (let v = 0; v < 256; v++) {
        acc += histogram[v];
        if (acc > total * 0.005) {
            lo = v;
            break;
        }
    }
    acc = 0;
    for (let v = 255; v >= 0; v--) {
        acc += histogram[v];
        if (acc > total * 0.005) {
            hi = v;
            break;
        }
    }
    const span = Math.max(40, hi - lo);
    for (let i = 0; i < data.length; i += 4) {
        data[i] = ((data[i] - lo) * 255) / span;
        data[i + 1] = ((data[i + 1] - lo) * 255) / span;
        data[i + 2] = ((data[i + 2] - lo) * 255) / span;
    }
    ctx.putImageData(image, 0, 0);

    // 3. Gentle unsharp mask (3x3 box blur difference).
    const blurred = canvasOf(width, height);
    const blurCtx = blurred.getContext('2d');
    blurCtx.filter = 'blur(1.2px)';
    blurCtx.drawImage(out, 0, 0);
    if (blurCtx.filter === 'blur(1.2px)') {
        const base = ctx.getImageData(0, 0, width, height);
        const soft = blurCtx.getImageData(0, 0, width, height).data;
        const amount = 0.6;
        for (let i = 0; i < base.data.length; i += 4) {
            base.data[i] += (base.data[i] - soft[i]) * amount;
            base.data[i + 1] += (base.data[i + 1] - soft[i + 1]) * amount;
            base.data[i + 2] += (base.data[i + 2] - soft[i + 2]) * amount;
        }
        ctx.putImageData(base, 0, 0);
    }
    return out;
};

// ---- Upscale + edge-aware sharpening (for AI results that come back smaller than Full HD) -------

// Unsharp mask that only boosts real edges: tiny differences (noise, JPEG blocks) are left alone, so shapes
// and lettering get crisp without grain.
export const sharpenEdges = (canvas, { radius = 1.4, amount = 0.9, threshold = 6 } = {}) => {
    const { width, height } = canvas;
    const ctx = canvas.getContext('2d');
    const blurred = canvasOf(width, height);
    const blurCtx = blurred.getContext('2d');
    blurCtx.filter = `blur(${radius}px)`;
    blurCtx.drawImage(canvas, 0, 0);
    if (blurCtx.filter === 'none') return canvas; // canvas filters unsupported (older Safari)
    const base = ctx.getImageData(0, 0, width, height);
    const soft = blurCtx.getImageData(0, 0, width, height).data;
    const data = base.data;
    for (let i = 0; i < data.length; i += 4) {
        const edge = luma(data[i], data[i + 1], data[i + 2]) - luma(soft[i], soft[i + 1], soft[i + 2]);
        const magnitude = Math.abs(edge);
        if (magnitude < threshold) continue;
        const gain = amount * Math.min(1, (magnitude - threshold) / threshold) * edge;
        data[i] += gain;
        data[i + 1] += gain;
        data[i + 2] += gain;
    }
    ctx.putImageData(base, 0, 0);
    return canvas;
};

// Resize to exactly width x height with the best browser resampling (in 2x-or-less steps), then sharpen edges.
export const resizeSharp = (source, width, height) => {
    let current = source;
    while (current.width < width || current.height < height) {
        const next = canvasOf(Math.min(width, Math.round(current.width * 1.5)), Math.min(height, Math.round(current.height * 1.5)));
        const nextCtx = next.getContext('2d');
        nextCtx.imageSmoothingQuality = 'high';
        nextCtx.drawImage(current, 0, 0, next.width, next.height);
        current = next;
    }
    const out = canvasOf(width, height);
    const ctx = out.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(current, 0, 0, width, height);
    return sharpenEdges(out);
};

// ---- Structural similarity (edge correlation) ---------------------------------------------------

const edgeMap = canvas => {
    const size = 48;
    const small = canvasOf(size, size);
    small.getContext('2d').drawImage(canvas, 0, 0, size, size);
    const { data } = small.getContext('2d').getImageData(0, 0, size, size);
    const gray = new Float32Array(size * size);
    for (let i = 0; i < gray.length; i++) gray[i] = luma(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    const edges = new Float32Array(size * size);
    for (let y = 1; y < size - 1; y++) {
        for (let x = 1; x < size - 1; x++) {
            const gx = gray[y * size + x + 1] - gray[y * size + x - 1];
            const gy = gray[(y + 1) * size + x] - gray[(y - 1) * size + x];
            edges[y * size + x] = Math.hypot(gx, gy);
        }
    }
    return edges;
};

// 0..1, how much the structure (edges) of two images agrees. Lighting changes barely affect it.
export const structuralSimilarity = (a, b) => {
    const ea = edgeMap(a);
    const eb = edgeMap(b);
    const n = ea.length;
    const ma = ea.reduce((s, v) => s + v, 0) / n;
    const mb = eb.reduce((s, v) => s + v, 0) / n;
    let cov = 0;
    let va = 0;
    let vb = 0;
    for (let i = 0; i < n; i++) {
        cov += (ea[i] - ma) * (eb[i] - mb);
        va += (ea[i] - ma) ** 2;
        vb += (eb[i] - mb) ** 2;
    }
    return va && vb ? Math.max(0, cov / Math.sqrt(va * vb)) : 0;
};

export const AI_SIMILARITY_WARNING = 0.55;
