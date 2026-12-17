import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType, NotFoundException } from '@zxing/library';
import { CameraSlashIcon, CrosshairIcon, FlipHorizontalIcon } from '@phosphor-icons/react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { useSettings } from '@/hooks/use-settings';
import { cn } from '@/helpers/utils';

const REPEAT_GUARD_MS = 3000;

// TRY_HARDER: slower per frame but far better with blurry / low-res webcam frames (the usual desktop case).
const BOOK_FORMATS = [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A];
// `anyCode`: also QR and the usual 1D/2D labels (own or internal codes), not only book barcodes.
const ANY_FORMATS = [...BOOK_FORMATS, BarcodeFormat.QR_CODE, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.CODE_93, BarcodeFormat.CODABAR, BarcodeFormat.ITF, BarcodeFormat.UPC_E, BarcodeFormat.DATA_MATRIX, BarcodeFormat.AZTEC, BarcodeFormat.PDF_417];
const NATIVE_BOOK_FORMATS = ['ean_13', 'ean_8', 'upc_a'];
const NATIVE_ANY_FORMATS = [...NATIVE_BOOK_FORMATS, 'qr_code', 'code_128', 'code_39', 'code_93', 'codabar', 'itf', 'upc_e', 'data_matrix', 'aztec', 'pdf417'];
const buildHints = anyCode =>
    new Map([
        [DecodeHintType.POSSIBLE_FORMATS, anyCode ? ANY_FORMATS : BOOK_FORMATS],
        [DecodeHintType.TRY_HARDER, true],
    ]);

// Desktop webcams default to 640x480, which is too little resolution for a barcode held at a normal distance.
// Ask for HD and continuous autofocus (ignored where unsupported). Retry a decode every 100 ms instead of 500.
const CONSTRAINTS = { video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 }, advanced: [{ focusMode: 'continuous' }] } };
const READER_OPTIONS = { delayBetweenScanAttempts: 100, delayBetweenScanSuccess: 500 };

// ---- Live tracking overlay -------------------------------------------------------------------
// A <canvas> over the video draws a box that follows the code. Positions come from the decoders in VIDEO pixels;
// the draw loop maps them to the element with the same `object-cover` math the <video> uses (and mirrors them
// when the picture is mirrored, so the label text itself is never flipped).
const SEEN_MS = 350; // fully visible this long after the last sighting, then it fades out
const FADE_MS = 250;
const CONFIRM_MS = 1200; // the box flashes green this long after a code is accepted
const TRACK_COLOR = '255 255 255';
const OK_COLOR = '74 222 128';

const boxPolygon = (x, y, width, height) => [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
];

// Native BarcodeDetector: four real corners (or at least a bounding box).
const polygonFromDetected = found => {
    if (found.cornerPoints?.length >= 4) return found.cornerPoints.map(point => ({ x: point.x, y: point.y }));
    const box = found.boundingBox;
    return box ? boxPolygon(box.x, box.y, box.width, box.height) : null;
};

// ZXing: for 1D codes it only reports the ends of the scan line, so build a plausible box around them.
const polygonFromZxing = result => {
    const points = result.getResultPoints?.() ?? [];
    if (points.length === 0) return null;
    const xs = points.map(point => point.getX());
    const ys = points.map(point => point.getY());
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const width = Math.max(right - left, 40);
    const height = Math.max(Math.max(...ys) - Math.min(...ys), width * (points.length >= 3 ? 1 : 0.45)); // 2D codes (QR) are square
    const centerY = (Math.min(...ys) + Math.max(...ys)) / 2;
    return boxPolygon(left, centerY - height / 2, width, height);
};

const lerpPolygon = (from, to, t) => to.map((point, index) => ({ x: from[index].x + (point.x - from[index].x) * t, y: from[index].y + (point.y - from[index].y) * t }));

const drawTracking = (ctx, points, { color, alpha, label }) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    points.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
    ctx.closePath();
    ctx.fillStyle = `rgb(${color} / 0.18)`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgb(${color})`;
    ctx.shadowColor = 'rgb(0 0 0 / 0.5)';
    ctx.shadowBlur = 6;
    ctx.stroke();
    if (label) {
        ctx.shadowBlur = 0;
        ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
        const top = Math.min(...points.map(point => point.y));
        const centerX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
        const width = ctx.measureText(label).width + 16;
        const x = centerX - width / 2;
        const y = Math.max(top - 28, 4);
        ctx.fillStyle = `rgb(${color})`;
        ctx.beginPath();
        ctx.roundRect(x, y, width, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x + 8, y + 11.5);
    }
    ctx.restore();
};

// Inline camera scanner (own <video> + ZXing continuous decode). Book ISBNs are EAN-13.
// Needs HTTPS on phones. Chained setup/teardown avoids the Strict Mode double-start race
// where a late stop() blanks the live session's video.
export const BarcodeScanner = ({ onDetect, paused, fill = false, anyCode = false }) => {
    const $video = useRef(null);
    const $session = useRef(Promise.resolve(null));
    const $last = useRef({ code: null, at: 0 });
    const $onDetect = useRef(onDetect);
    const $track = useRef(null);
    const $canvas = useRef(null);
    const $overlay = useRef({ target: null, shown: null, seenAt: 0, confirmedAt: 0, code: '' });
    const [error, setError] = useState(null);
    // null = unknown yet, false = this camera exposes no focus control (most laptop webcams are fixed-focus).
    const [canFocus, setCanFocus] = useState(null);
    const [focusPoint, setFocusPoint] = useState(null);
    // Desktop only (webcams read better mirrored, like a mirror); on phones the rear camera must stay as is. Display-only: decoding reads the raw frame.
    const [mirror, setMirror] = useSettings('scanMirror', true);
    const $mirror = useRef(mirror);
    $mirror.current = mirror;

    // One place for both decoders (ZXing + native BarcodeDetector): same repeat guard, same callback.
    const track = (points, code) => {
        if (!points) return;
        const overlay = $overlay.current;
        overlay.target = points;
        overlay.seenAt = performance.now();
        if (code) overlay.code = code;
    };

    const emit = code => {
        const now = Date.now();
        if ($last.current.code === code && now - $last.current.at < REPEAT_GUARD_MS) return;
        $last.current = { code, at: now };
        $overlay.current.confirmedAt = performance.now();
        navigator.vibrate?.(30);
        $onDetect.current(code);
    };

    // Native BarcodeDetector (Chrome on macOS/Android/ChromeOS) runs the OS's own detector, much more tolerant of
    // blur and low contrast than ZXing, so it runs next to it whenever the browser has it.
    useEffect(() => {
        if (paused || !('BarcodeDetector' in window)) return;
        let detector;
        // A browser that doesn't know one of the extra formats throws: fall back to the book formats.
        try {
            detector = new window.BarcodeDetector({ formats: anyCode ? NATIVE_ANY_FORMATS : NATIVE_BOOK_FORMATS });
        } catch {
            try {
                detector = new window.BarcodeDetector({ formats: NATIVE_BOOK_FORMATS });
            } catch {
                return;
            }
        }
        let stopped = false;
        let timer;
        const tick = async () => {
            const video = $video.current;
            if (!stopped && video && video.readyState >= 2) {
                try {
                    const [found] = await detector.detect(video);
                    if (found && !stopped) {
                        track(polygonFromDetected(found), found.rawValue);
                        emit(found.rawValue);
                    }
                } catch {
                    /* frame not ready / detector hiccup: try again next tick */
                }
            }
            if (!stopped) timer = setTimeout(tick, 120);
        };
        tick();
        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, [paused, anyCode]);

    // Autofocus: only cameras that expose `focusMode` can be driven from the browser. Turn continuous AF on when offered.
    const inspectFocus = () => {
        const track = $video.current?.srcObject?.getVideoTracks?.()[0];
        $track.current = track ?? null;
        const modes = track?.getCapabilities?.().focusMode ?? [];
        setCanFocus(modes.length > 0);
        if (modes.includes('continuous')) track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
    };

    // Draw loop for the tracking overlay.
    useEffect(() => {
        const canvas = $canvas.current;
        if (paused || !canvas) return;
        const ctx = canvas.getContext('2d');
        let frame;
        const draw = () => {
            frame = requestAnimationFrame(draw);
            const video = $video.current;
            const dpr = window.devicePixelRatio || 1;
            const { clientWidth: cw, clientHeight: ch } = canvas;
            if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
                canvas.width = Math.round(cw * dpr);
                canvas.height = Math.round(ch * dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, cw, ch);
            const overlay = $overlay.current;
            if (!overlay.target || !video?.videoWidth) return;
            const now = performance.now();
            const age = now - overlay.seenAt;
            const alpha = age < SEEN_MS ? 1 : Math.max(0, 1 - (age - SEEN_MS) / FADE_MS);
            if (alpha <= 0) {
                overlay.shown = null;
                return;
            }
            overlay.shown = overlay.shown ? lerpPolygon(overlay.shown, overlay.target, 0.35) : overlay.target;
            const scale = Math.max(cw / video.videoWidth, ch / video.videoHeight);
            const offsetX = (cw - video.videoWidth * scale) / 2;
            const offsetY = (ch - video.videoHeight * scale) / 2;
            const flip = $mirror.current && window.matchMedia('(min-width: 768px)').matches;
            const points = overlay.shown.map(point => ({ x: flip ? cw - (point.x * scale + offsetX) : point.x * scale + offsetX, y: point.y * scale + offsetY }));
            const confirmed = now - overlay.confirmedAt < CONFIRM_MS;
            drawTracking(ctx, points, { color: confirmed ? OK_COLOR : TRACK_COLOR, alpha, label: overlay.code });
        };
        draw();
        return () => {
            cancelAnimationFrame(frame);
            canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        };
    }, [paused]);

    // Tap/click on the picture: show a focus ring there and ask the camera to refocus (no-op on fixed-focus cameras;
    // the web platform has no point-based autofocus, so the ring is feedback and the cycle is a plain refocus).
    const handleFocusTap = event => {
        const rect = event.currentTarget.getBoundingClientRect();
        setFocusPoint({ x: event.clientX - rect.left, y: event.clientY - rect.top, key: Date.now() });
        refocus();
    };
    useEffect(() => {
        if (!focusPoint) return;
        const timer = setTimeout(() => setFocusPoint(null), 900);
        return () => clearTimeout(timer);
    }, [focusPoint]);

    // Re-trigger a focus cycle (one-shot, then back to continuous).
    const refocus = async () => {
        const track = $track.current;
        const modes = track?.getCapabilities?.().focusMode ?? [];
        try {
            if (modes.includes('single-shot')) await track.applyConstraints({ advanced: [{ focusMode: 'single-shot' }] });
            else if (modes.includes('manual') && modes.includes('continuous')) await track.applyConstraints({ advanced: [{ focusMode: 'manual' }] });
            if (modes.includes('continuous')) setTimeout(() => track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}), 1200);
        } catch {
            /* not supported on this camera */
        }
    };

    useEffect(() => {
        $onDetect.current = onDetect;
    }, [onDetect]);

    useEffect(() => {
        if (paused) return;
        setError(null);
        let cancelled = false;

        $session.current = $session.current.then(async () => {
            if (cancelled) return null;
            try {
                const controls = await new BrowserMultiFormatReader(buildHints(anyCode), READER_OPTIONS).decodeFromConstraints(
                    CONSTRAINTS,
                    $video.current,
                    (result, err) => {
                        if (cancelled) return;
                        if (result) {
                            track(polygonFromZxing(result), result.getText());
                            emit(result.getText());
                            return;
                        }
                        if (err && !(err instanceof NotFoundException)) setError(err.message);
                    },
                );
                if (!cancelled) inspectFocus();
                return controls;
            } catch (err) {
                if (!cancelled) setError(err.message);
                return null;
            }
        });

        return () => {
            cancelled = true;
            $session.current = $session.current.then(controls => {
                controls?.stop();
                return null;
            });
        };
    }, [paused, anyCode]);

    return (
        <div data-block='BarcodeScanner' className={cn('relative overflow-hidden rounded-2xl bg-black', { 'max-md:min-h-72 max-md:flex-1': fill })}>
            <video ref={$video} onClick={handleFocusTap} className={cn('aspect-[4/3] w-full cursor-crosshair object-cover', { 'md:-scale-x-100': mirror, 'max-md:absolute max-md:inset-0 max-md:aspect-auto max-md:h-full': fill })} muted playsInline />
            <canvas ref={$canvas} aria-hidden className='pointer-events-none absolute inset-0 z-5 size-full' />
            {focusPoint && (
                <span
                    key={focusPoint.key}
                    aria-hidden
                    style={{ '--x': `${focusPoint.x}px`, '--y': `${focusPoint.y}px` }}
                    className='pointer-events-none absolute top-(--y) left-(--x) size-16 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2 border-white/90'
                />
            )}
            <div className='pointer-events-none absolute inset-0 flex items-center justify-center'>
                <div className='relative h-2/5 w-4/5 shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]'>
                    <span className='absolute top-0 left-0 size-6 border-t-4 border-l-4 border-white' />
                    <span className='absolute top-0 right-0 size-6 border-t-4 border-r-4 border-white' />
                    <span className='absolute bottom-0 left-0 size-6 border-b-4 border-l-4 border-white' />
                    <span className='absolute right-0 bottom-0 size-6 border-r-4 border-b-4 border-white' />
                </div>
            </div>
            {canFocus === false && (
                <p className='pointer-events-none absolute top-2 left-2 z-10 max-w-[60%] rounded-full bg-black/55 px-3 py-1 text-xs text-white backdrop-blur-sm'>
                    Aleja el código unos 25 cm
                </p>
            )}
            {canFocus && (
                <button type='button' aria-label='Enfocar' onClick={refocus} className='absolute top-2 left-2 z-10 flex h-9 items-center gap-1.5 rounded-full bg-black/50 px-3 text-xs text-white backdrop-blur-sm transition-colors hover:bg-black/70 [&>svg]:size-4'>
                    <CrosshairIcon /> Enfocar
                </button>
            )}
            <Tooltip>
                <TooltipTrigger
                    render={
                        <button
                            type='button'
                            aria-label='Espejear cámara'
                            aria-pressed={mirror}
                            onClick={() => setMirror(!mirror)}
                            className={cn('absolute top-2 right-2 z-10 flex size-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/70 max-md:hidden [&>svg]:size-5', { 'bg-brand/80 hover:bg-brand': mirror })}
                        />
                    }
                >
                    <FlipHorizontalIcon />
                </TooltipTrigger>
                <TooltipContent side='left'>{mirror ? 'Cámara espejeada' : 'Espejear cámara'}</TooltipContent>
            </Tooltip>
            {error && (
                <div className='absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/70 p-3 text-xs text-white [&>svg]:size-4'>
                    <CameraSlashIcon /> {error}
                </div>
            )}
        </div>
    );
};
