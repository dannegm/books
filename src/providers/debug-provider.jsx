import { useEffect } from 'react';
import { useSettings } from '@/hooks/use-settings';

// Local setting, not tied to any workspace/user DB row. Mirrors `debug` onto
// <html data-debug> so src/css/variants.css's `debug:` variant and the
// `[data-block]` outline rule in src/css/utilities.css can key off it.
export const DebugProvider = ({ children }) => {
    const [debug] = useSettings('debug', false);

    useEffect(() => {
        document.documentElement.setAttribute('data-debug', debug);
    }, [debug]);

    return children;
};
