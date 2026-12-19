import * as React from 'react';

const MOBILE_BREAKPOINT = 768;

// Starts with the real value (not `undefined`): on the first render of a freshly opened sheet the hook used to say
// "desktop" and only flipped to mobile after an effect, long enough for the search field to take focus (keyboard).
export function useIsMobile() {
    const [isMobile, setIsMobile] = React.useState(() => typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT);

    React.useEffect(() => {
        const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
        const onChange = () => {
            setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
        };
        mql.addEventListener('change', onChange);
        setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
        return () => mql.removeEventListener('change', onChange);
    }, []);

    return !!isMobile;
}
