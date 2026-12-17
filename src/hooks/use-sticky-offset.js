import { useCallback } from 'react';

// Every sticky bar currently mounted. --sticky-below is the lowest of their bottoms, so a bar that unmounts (e.g. the
// previous page while the next one is already mounting) never clears the value another bar still needs.
const bars = new Set();

const publish = () => {
    const root = document.documentElement;
    if (bars.size === 0) return root.style.removeProperty('--sticky-below');
    const bottoms = [...bars].filter(node => getComputedStyle(node).position === 'sticky').map(node => (parseFloat(getComputedStyle(node).top) || 0) + node.offsetHeight);
    if (bottoms.length === 0) return root.style.removeProperty('--sticky-below');
    root.style.setProperty('--sticky-below', `${Math.max(...bottoms)}px`);
};

// Callback ref: publishes where a sticky bar ends (its `top` + its height) as --sticky-below, so things that stick
// under it (e.g. the stand search) sit exactly beneath. Works even if the bar renders later than the component.
export const useStickyOffset = () =>
    useCallback(node => {
        if (!node) return undefined;
        bars.add(node);
        publish();
        const observer = new ResizeObserver(publish);
        observer.observe(node);
        return () => {
            observer.disconnect();
            bars.delete(node);
            publish();
        };
    }, []);
