import { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { useWindowVirtualizer } from '@tanstack/react-virtual';

// Window-scrolled virtual list of variable-height rows. `handleRef.scrollToRow(i)`
// jumps to a row (used by the A–Z rail).
export const VirtualRows = ({ rows, renderRow, estimateSize = 160, getKey, scrollPaddingStart = 0, handleRef }) => {
    const $list = useRef(null);
    const [scrollMargin, setScrollMargin] = useState(0);

    useLayoutEffect(() => {
        if ($list.current) setScrollMargin($list.current.getBoundingClientRect().top + window.scrollY);
    }, []);

    const virtualizer = useWindowVirtualizer({
        count: rows.length,
        estimateSize: () => estimateSize,
        overscan: 6,
        scrollMargin,
        scrollPaddingStart,
        getItemKey: index => getKey?.(rows[index], index) ?? index,
    });

    useImperativeHandle(handleRef, () => ({ scrollToRow: index => virtualizer.scrollToIndex(index, { align: 'start' }) }), [virtualizer]);

    return (
        <div ref={$list} style={{ height: virtualizer.getTotalSize() }} className='relative w-full'>
            {virtualizer.getVirtualItems().map(item => (
                <div
                    key={item.key}
                    data-index={item.index}
                    ref={virtualizer.measureElement}
                    style={{ transform: `translateY(${item.start - scrollMargin}px)` }}
                    className='absolute top-0 left-0 w-full'
                >
                    {renderRow(rows[item.index], item.index)}
                </div>
            ))}
        </div>
    );
};
