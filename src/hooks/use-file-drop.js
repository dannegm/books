import { useRef, useState } from 'react';

// Drop an image file onto an element. Spread `dropProps` on it; `isOver` is true while a file hovers.
export const useFileDrop = ({ onFile, disabled = false }) => {
    const $depth = useRef(0);
    const [isOver, setIsOver] = useState(false);
    const hasFiles = event => Array.from(event.dataTransfer?.types ?? []).includes('Files');

    const dropProps = {
        onDragEnter: event => {
            if (disabled || !hasFiles(event)) return;
            event.preventDefault();
            $depth.current += 1;
            setIsOver(true);
        },
        onDragOver: event => {
            if (disabled || !hasFiles(event)) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
        },
        onDragLeave: event => {
            if (disabled || !hasFiles(event)) return;
            $depth.current = Math.max(0, $depth.current - 1);
            if ($depth.current === 0) setIsOver(false);
        },
        onDrop: event => {
            if (disabled || !hasFiles(event)) return;
            event.preventDefault();
            $depth.current = 0;
            setIsOver(false);
            const file = Array.from(event.dataTransfer.files).find(item => item.type.startsWith('image/'));
            if (file) onFile(file);
        },
    };

    return { isOver, dropProps };
};
