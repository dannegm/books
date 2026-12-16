import { useEffect } from 'react';

// Marks <html data-floating-bar> while a floating action bar sits above the bottom nav, so the nav can tuck its raised
// scan button into the bar (a squircle) instead of poking up through those actions. Counted, so overlapping bars are safe.
let count = 0;

export const useFloatingBar = (enabled = true) => {
    useEffect(() => {
        if (!enabled) return undefined;
        count += 1;
        document.documentElement.dataset.floatingBar = '';
        return () => {
            count -= 1;
            if (count === 0) delete document.documentElement.dataset.floatingBar;
        };
    }, [enabled]);
};
