import { createContext, useContext } from 'react';
import { useLibrary } from '@/hooks/use-library';

const LibraryContext = createContext(null);

// Loads the workspace library once; every view reads it through useLibraryData().
export const LibraryProvider = ({ children }) => {
    const library = useLibrary();
    return <LibraryContext.Provider value={library}>{children}</LibraryContext.Provider>;
};

export const useLibraryData = () => useContext(LibraryContext);
