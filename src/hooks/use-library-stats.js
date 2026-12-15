import { useMemo } from 'react';
import { useLibraryData } from '@/providers/library-provider';
import { computeLibraryStats } from '@/helpers/library-stats';

export const useLibraryStats = () => {
    const library = useLibraryData();
    return useMemo(() => computeLibraryStats(library), [library]);
};
