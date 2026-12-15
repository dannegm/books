import { useLayoutEffect, useRef, useState } from 'react';

// Tracks an element's content width (for grid/spine packing in virtual rows).
export const useElementWidth = () => {
    const $element = useRef(null);
    const [width, setWidth] = useState(0);

    useLayoutEffect(() => {
        const element = $element.current;
        if (!element) return;
        setWidth(element.clientWidth);
        const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return [$element, width];
};
