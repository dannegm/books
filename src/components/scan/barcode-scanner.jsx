import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType, NotFoundException } from '@zxing/library';
import { CameraSlashIcon } from '@phosphor-icons/react';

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
    const [error, setError] = useState(null);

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
                return await new BrowserMultiFormatReader(HINTS, READER_OPTIONS).decodeFromConstraints(
                    CONSTRAINTS,
                    $video.current,
                    (result, err) => {
                        if (cancelled) return;
                        if (result) {
                            const code = result.getText();
                            const now = Date.now();
                            if ($last.current.code === code && now - $last.current.at < REPEAT_GUARD_MS) return;
                            $last.current = { code, at: now };
                            navigator.vibrate?.(30);
                            $onDetect.current(code);
                            return;
                        }
                        if (err && !(err instanceof NotFoundException)) setError(err.message);
                    },
                );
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
            <video ref={$video} className='aspect-[4/3] w-full object-cover' muted playsInline />
            <div className='pointer-events-none absolute inset-0 flex items-center justify-center'>
                <div className='relative h-2/5 w-4/5 shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]'>
                    <span className='absolute top-0 left-0 size-6 border-t-4 border-l-4 border-white' />
                    <span className='absolute top-0 right-0 size-6 border-t-4 border-r-4 border-white' />
                    <span className='absolute bottom-0 left-0 size-6 border-b-4 border-l-4 border-white' />
                    <span className='absolute right-0 bottom-0 size-6 border-r-4 border-b-4 border-white' />
                </div>
            </div>
            {error && (
                <div className='absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/70 p-3 text-xs text-white [&>svg]:size-4'>
                    <CameraSlashIcon /> {error}
                </div>
            )}
        </div>
    );
};
