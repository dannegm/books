import { useEffect, useRef, useState } from 'react';
import { cn } from '@/helpers/utils';

const OFF_RAIL_POSITION = -10;
const BUBBLE_IDLE_MS = 1200;

// Contacts-style index rail (letters, days…): tap or drag along it and `onSelect(value)`
// fires every time the item under the finger changes. Items without content (value not in
// `available`) are dimmed but still touchable so the rail keeps a constant hit area.
// `items` are `{ value, label, bubbleLabel? }`. `--pos` (finger position in item units)
// is written straight to the DOM so the fisheye effect follows the finger every frame
// without re-rendering.
export const IndexRail = ({ items, available, onSelect, className }) => {
    const $root = useRef(null);
    const $last = useRef(null);
    const $idle = useRef(null);
    const [active, setActive] = useState(items[0].value);
    const [isDragging, setIsDragging] = useState(false);
    const activeItem = items.find(item => item.value === active) ?? items[0];
    const bubbleLabel = activeItem.bubbleLabel ?? activeItem.label;

    useEffect(() => () => clearTimeout($idle.current), []);

    const armIdle = () => {
        clearTimeout($idle.current);
        $idle.current = setTimeout(() => setIsDragging(false), BUBBLE_IDLE_MS);
    };

    const pick = clientY => {
        setIsDragging(true);
        armIdle();
        const rect = $root.current.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
        $root.current.style.setProperty('--pos', ratio * items.length - 0.5);
        const { value } = items[Math.min(items.length - 1, Math.floor(ratio * items.length))];
        if (value === $last.current) return;
        $last.current = value;
        setActive(value);
        navigator.vibrate?.(4);
        onSelect(value);
    };

    const handlePointerDown = event => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pick(event.clientY);
    };

    const handlePointerMove = event => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event.clientY);
    };

    const handlePointerEnd = () => {
        clearTimeout($idle.current);
        $last.current = null;
        $root.current.style.setProperty('--pos', OFF_RAIL_POSITION);
        setIsDragging(false);
    };

    return (
        <div className={cn('pointer-events-none fixed z-10 flex items-center justify-end', className)}>
            <div
                className={cn(
                    'flex-center mr-8 h-14 min-w-14 rounded-2xl bg-brand px-3 font-bold whitespace-nowrap text-brand-foreground shadow-lg shadow-brand/30 transition-[opacity,scale] duration-150 ease-out',
                    bubbleLabel.length > 2 ? 'text-lg' : 'text-2xl',
                    isDragging ? 'scale-100 opacity-100' : 'scale-75 opacity-0',
                )}
            >
                {bubbleLabel}
            </div>
            <div
                ref={$root}
                role='presentation'
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onLostPointerCapture={handlePointerEnd}
                className='pointer-events-auto flex h-full w-6 touch-none flex-col items-center justify-between py-1 text-[0.6875rem] font-bold select-none'
            >
                {items.map((item, index) => (
                    <span
                        key={item.value}
                        style={{ '--i': index }}
                        className={cn('alphabet-letter leading-none text-brand', {
                            'opacity-30': !available.has(item.value),
                        })}
                    >
                        {item.label}
                    </span>
                ))}
            </div>
        </div>
    );
};
