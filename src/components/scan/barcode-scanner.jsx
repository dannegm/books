import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType, NotFoundException } from '@zxing/library';
import { CameraSlashIcon, CrosshairIcon, FlipHorizontalIcon } from '@phosphor-icons/react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { useSettings } from '@/hooks/use-settings';
import { cn } from '@/helpers/utils';

const REPEAT_GUARD_MS = 3000;

// TRY_HARDER: slower per frame but far better with blurry / low-res webcam frames (the usual desktop case).
const HINTS = new Map([
    [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A]],
    [DecodeHintType.TRY_HARDER, true],
]);

// Desktop webcams default to 640x480, which is too little resolution for a barcode held at a normal distance.
// Ask for HD and continuous autofocus (ignored where unsupported). Retry a decode every 100 ms instead of 500.
const CONSTRAINTS = { video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 }, advanced: [{ focusMode: 'continuous' }] } };
const READER_OPTIONS = { delayBetweenScanAttempts: 100, delayBetweenScanSuccess: 500 };

// Inline camera scanner (own <video> + ZXing continuous decode). Book ISBNs are EAN-13.
// Needs HTTPS on phones. Chained setup/teardown avoids the Strict Mode double-start race
// where a late stop() blanks the live session's video.
export const BarcodeScanner = ({ onDetect, paused }) => {
    const $video = useRef(null);
    const $session = useRef(Promise.resolve(null));
    const $last = useRef({ code: null, at: 0 });
    const $onDetect = useRef(onDetect);
    const $track = useRef(null);
    const [error, setError] = useState(null);
    // null = unknown yet, false = this camera exposes no focus control (most laptop webcams are fixed-focus).
    const [canFocus, setCanFocus] = useState(null);
    const [focusPoint, setFocusPoint] = useState(null);
    // Desktop only (webcams read better mirrored, like a mirror); on phones the rear camera must stay as is. Display-only: decoding reads the raw frame.
    const [mirror, setMirror] = useSettings('scanMirror', true);

    // One place for both decoders (ZXing + native BarcodeDetector): same repeat guard, same callback.
    const emit = code => {
        const now = Date.now();
        if ($last.current.code === code && now - $last.current.at < REPEAT_GUARD_MS) return;
        $last.current = { code, at: now };
        navigator.vibrate?.(30);
        $onDetect.current(code);
    };

    // Native BarcodeDetector (Chrome on macOS/Android/ChromeOS) runs the OS's own detector, much more tolerant of
    // blur and low contrast than ZXing, so it runs next to it whenever the browser has it.
    useEffect(() => {
        if (paused || !('BarcodeDetector' in window)) return;
        let detector;
        try {
            detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] });
        } catch {
            return;
        }
        let stopped = false;
        let timer;
        const tick = async () => {
            const video = $video.current;
            if (!stopped && video && video.readyState >= 2) {
                try {
                    const [found] = await detector.detect(video);
                    if (found && !stopped) emit(found.rawValue);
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
    }, [paused]);

    // Autofocus: only cameras that expose `focusMode` can be driven from the browser. Turn continuous AF on when offered.
    const inspectFocus = () => {
        const track = $video.current?.srcObject?.getVideoTracks?.()[0];
        $track.current = track ?? null;
        const modes = track?.getCapabilities?.().focusMode ?? [];
        setCanFocus(modes.length > 0);
        if (modes.includes('continuous')) track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
    };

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
                const controls = await new BrowserMultiFormatReader(HINTS, READER_OPTIONS).decodeFromConstraints(
                    CONSTRAINTS,
                    $video.current,
                    (result, err) => {
                        if (cancelled) return;
                        if (result) {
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
    }, [paused]);

    return (
        <div data-block='BarcodeScanner' className='relative overflow-hidden rounded-2xl bg-black'>
            <video ref={$video} onClick={handleFocusTap} className={cn('aspect-[4/3] w-full cursor-crosshair object-cover', { 'md:-scale-x-100': mirror })} muted playsInline />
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
                    Esta cámara no tiene autoenfoque: aleja el código unos 25 cm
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
