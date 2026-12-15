import { useCallback } from 'react';

// Callback ref: publishes where a sticky bar ends (its `top` + its height) as --sticky-below, so things that stick
// under it (e.g. the stand search) sit exactly beneath. Cleared when the bar unmounts. Works even if the bar
// renders later than the component (loading states).
export const useStickyOffset = () =>
    useCallback(node => {
        if (!node) return;
        const root = document.documentElement;
        const publish = () => root.style.setProperty('--sticky-below', `${(parseFloat(getComputedStyle(node).top) || 0) + node.offsetHeight}px`);
        publish();
        const observer = new ResizeObserver(publish);
        observer.observe(node);
        return () => {
            observer.disconnect();
            root.style.removeProperty('--sticky-below');
        };
    }, []);
