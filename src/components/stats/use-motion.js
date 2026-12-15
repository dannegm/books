import { useEffect, useState } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// true one frame after mount (drives width/height transitions); immediately true with reduced motion.
export const useGrow = () => {
    const [grown, setGrown] = useState(reduced);
    useEffect(() => {
        if (grown) return undefined;
        const frame = requestAnimationFrame(() => setGrown(true));
        return () => cancelAnimationFrame(frame);
    }, [grown]);
    return grown;
};

// Eases a number from 0 to target.
export const useCountUp = (target, duration = 700) => {
    const [value, setValue] = useState(() => (reduced() ? target : 0));
    useEffect(() => {
        if (reduced()) {
            setValue(target);
            return undefined;
        }
        let frame;
        const start = performance.now();
        const tick = now => {
            const t = Math.min(1, (now - start) / duration);
            setValue(target * (1 - (1 - t) ** 3));
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [target, duration]);
    return value;
};
