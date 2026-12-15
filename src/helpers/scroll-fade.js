const FADE = '2.5rem';

// Ref callback for a horizontally scrolling row: keeps --fade-l / --fade-r in sync with the scroll position
// (a fade only where there is more to scroll to; none at the edges). Pair with the `scroll-fade` utility.
// Returns the cleanup (React 19 ref callbacks).
export const attachScrollFade = node => {
    if (!node) return;
    const update = () => {
        const max = node.scrollWidth - node.clientWidth;
        node.style.setProperty('--fade-l', node.scrollLeft > 1 ? FADE : '0px');
        node.style.setProperty('--fade-r', node.scrollLeft < max - 1 ? FADE : '0px');
        // The wrapper (group/row) reads these to show or hide the jump arrows.
        // `data-scroll-host` lets a wrapper own them when the scroller is nested (e.g. a ScrollArea viewport).
        const host = node.closest('[data-scroll-host]') ?? node.parentElement;
        if (host) {
            host.dataset.canLeft = String(node.scrollLeft > 1);
            host.dataset.canRight = String(node.scrollLeft < max - 1);
        }
    };
    update();
    node.addEventListener('scroll', update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(node);
    const mutation = new MutationObserver(update);
    mutation.observe(node, { childList: true, subtree: true });
    return () => {
        node.removeEventListener('scroll', update);
        resize.disconnect();
        mutation.disconnect();
    };
};

// Jump one book at a time: right = the first book whose left edge is past the current left edge,
// left = the last book whose left edge is before it.
export const scrollByBook = (node, direction) => {
    if (!node) return;
    const origin = node.getBoundingClientRect().left;
    // A ScrollArea viewport wraps the real row in one child (data-scroll-items); measure that row's children.
    const row = node.hasAttribute('data-scroll-items') ? node.firstElementChild : node;
    const lefts = [...row.children]
        .filter(child => child.getBoundingClientRect().width > 1)
        .map(child => child.getBoundingClientRect().left - origin + node.scrollLeft);
    const padding = parseFloat(getComputedStyle(row).paddingLeft) || 0;
    const target = direction > 0 ? lefts.find(left => left > node.scrollLeft + padding + 2) : [...lefts].reverse().find(left => left < node.scrollLeft + padding - 2);
    if (target != null) node.scrollTo({ left: Math.max(0, target - padding), behavior: 'smooth' });
};
