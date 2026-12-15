import { useEffect } from 'react';

const ZONE_REM = 4; // scrolling only starts this close to an edge
const MAX_SPEED = 18; // px per frame, reached right at the edge

const remToPx = rem => rem * parseFloat(getComputedStyle(document.documentElement).fontSize);

// 0 outside the zone, up to 1 at the very edge.
const intensity = (distanceToEdge, zone) => (distanceToEdge >= zone ? 0 : 1 - Math.max(0, distanceToEdge) / zone);

const horizontalScroller = element => {
    for (let node = element; node && node !== document.body; node = node.parentElement) {
        const { overflowX } = getComputedStyle(node);
        if ((overflowX === 'auto' || overflowX === 'scroll') && node.scrollWidth > node.clientWidth) return node;
    }
    return null;
};

// Replaces dnd-kit's autoscroll (which kicks in over a big share of the container, so it fires almost
// always): while dragging, scroll only when the pointer is within ~4rem of an edge, faster the closer it gets.
// Vertical = the page (below the sticky app header, above the mobile bottom nav); horizontal = the shelf
// row under the pointer.
export const useEdgeAutoScroll = active => {
    useEffect(() => {
        if (!active) return;
        const pointer = { x: null, y: null };
        let frame;

        const remember = event => {
            const point = event.touches?.[0] ?? event;
            pointer.x = point.clientX;
            pointer.y = point.clientY;
        };

        const tick = () => {
            if (pointer.x != null) {
                const zone = remToPx(ZONE_REM);
                const top = remToPx(3.5); // sticky app header
                const bottomInset = window.matchMedia('(min-width: 768px)').matches ? 0 : remToPx(4.5); // mobile bottom nav
                const up = intensity(pointer.y - top, zone);
                const down = intensity(window.innerHeight - bottomInset - pointer.y, zone);
                if (up > 0) window.scrollBy(0, -MAX_SPEED * up);
                else if (down > 0) window.scrollBy(0, MAX_SPEED * down);

                // elementsFromPoint, not elementFromPoint: the drag overlay sits right under the pointer.
                const row = document.elementsFromPoint(pointer.x, pointer.y).map(horizontalScroller).find(Boolean);
                if (row) {
                    const rect = row.getBoundingClientRect();
                    const left = intensity(pointer.x - rect.left, zone);
                    const right = intensity(rect.right - pointer.x, zone);
                    if (left > 0) row.scrollLeft -= MAX_SPEED * left;
                    else if (right > 0) row.scrollLeft += MAX_SPEED * right;
                }
            }
            frame = requestAnimationFrame(tick);
        };

        window.addEventListener('pointermove', remember, { passive: true });
        window.addEventListener('touchmove', remember, { passive: true });
        frame = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('pointermove', remember);
            window.removeEventListener('touchmove', remember);
        };
    }, [active]);
};
