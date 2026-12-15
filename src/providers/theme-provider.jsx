import { useEffect } from 'react';
import { useResolvedTheme } from '@/hooks/use-resolved-theme';

// Resolves the local `theme` setting ('system' | 'light' | 'dark', via
// useResolvedTheme) to the shadcn-standard .dark class on <html> — 'system'
// tracks the OS preference live via matchMedia, no polling.
export const ThemeProvider = ({ children }) => {
    const resolvedTheme = useResolvedTheme();

    useEffect(() => {
        const isDark = resolvedTheme === 'dark';
        document.documentElement.classList.toggle('dark', isDark);
        document.documentElement.classList.toggle('light', !isDark);
    }, [resolvedTheme]);

    return children;
};
