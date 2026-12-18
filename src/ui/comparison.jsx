import { Children, createContext, useContext, useRef, useState } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { cn } from '@/helpers/utils';

const ComparisonContext = createContext({ position: 50 });

const LENS_SIZE = 144;
const LENS_ZOOM = 3;
const LINE_TOLERANCE = 10; // px each side of the divider where the lens stays hidden
const KNOB_RADIUS = 20;
const DWELL_MS = 3000; // staying this long over the divider/knob brings the lens back

// Before/after slider: first <ComparisonItem position='start'> sits on the left of the divider, the
// `end` one on the right. Drag the handle (or use the arrow keys). With `lens`, hovering with a mouse
// shows a round magnifier that renders the same composite (divider included) so details can be checked.
export const Comparison = ({ defaultValue = 50, lens = false, className, children, ...props }) => {
    const $root = useRef(null);
    const [position, setPosition] = useState(defaultValue);
    const [isDragging, setIsDragging] = useState(false);
    const [dwelled, setDwelled] = useState(false);
    const $dwell = useRef(null);
    const [pointer, setPointer] = useState(null); // { x, y, width, height } while a mouse hovers

    const all = Children.toArray(children);
    const items = all.filter(child => child.type !== ComparisonHandle);
    const handle = all.find(child => child.type === ComparisonHandle);
    const hasHandle = Boolean(handle);

    const moveTo = clientX => {
        const rect = $root.current.getBoundingClientRect();
        setPosition(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
    };

    const handlePointerMove = event => {
        if (!lens || event.pointerType !== 'mouse') return;
        const rect = $root.current.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const lineX = (position / 100) * rect.width;
        const overLine = hasHandle && Math.abs(x - lineX) <= LINE_TOLERANCE;
        const overKnob = hasHandle && Math.hypot(x - lineX, y - rect.height / 2) <= KNOB_RADIUS;
        const inZone = overLine || overKnob;
        setPointer({ x, y, width: rect.width, height: rect.height, inZone });
        if (inZone && !$dwell.current) $dwell.current = setTimeout(() => setDwelled(true), DWELL_MS);
        if (!inZone) resetDwell();
    };

    const resetDwell = () => {
        clearTimeout($dwell.current);
        $dwell.current = null;
        setDwelled(false);
    };

    const startDrag = event => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setIsDragging(true);
        resetDwell();
        moveTo(event.clientX);
    };

    const handleKeyDown = event => {
        const step = event.shiftKey ? 10 : 2;
        if (event.key === 'ArrowLeft') setPosition(value => Math.max(0, value - step));
        else if (event.key === 'ArrowRight') setPosition(value => Math.min(100, value + step));
        else return;
        event.preventDefault();
    };


    return (
        <ComparisonContext.Provider value={{ position }}>
            <div
                ref={$root}
                data-block='Comparison'
                onPointerMove={handlePointerMove}
                onPointerLeave={() => {
                    setPointer(null);
                    resetDwell();
                }}
                className={cn('group/comparison relative isolate touch-none overflow-hidden select-none', className)}
                {...props}
            >
                {items}

                {handle && (
                    <div
                        role='slider'
                        tabIndex={0}
                        aria-label='Comparar'
                        aria-orientation='horizontal'
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(position)}
                        onPointerDown={startDrag}
                        onPointerMove={event => isDragging && moveTo(event.clientX)}
                        onPointerUp={() => setIsDragging(false)}
                        onPointerCancel={() => setIsDragging(false)}
                        onKeyDown={handleKeyDown}
                        style={{ '--position': `${position}%` }}
                        className='group/comparison-handle absolute inset-y-0 left-(--position) z-20 flex w-10 -translate-x-1/2 cursor-ew-resize items-center justify-center outline-none'
                    >
                        {handle}
                    </div>
                )}

                {lens && pointer && !isDragging && (!pointer.inZone || dwelled) && (
                    <div
                        aria-hidden
                        style={{ '--lens': `${LENS_SIZE}px`, '--lx': `${pointer.x - LENS_SIZE / 2}px`, '--ly': `${pointer.y - LENS_SIZE / 2}px` }}
                        className='pointer-events-none absolute top-(--ly) left-(--lx) z-30 size-(--lens) overflow-hidden rounded-full bg-black shadow-xl ring-2 shadow-black/50 ring-white'
                    >
                        <div
                            style={{
                                width: pointer.width * LENS_ZOOM,
                                height: pointer.height * LENS_ZOOM,
                                left: LENS_SIZE / 2 - pointer.x * LENS_ZOOM,
                                top: LENS_SIZE / 2 - pointer.y * LENS_ZOOM,
                            }}
                            className='absolute'
                        >
                            {items}
                        </div>
                        <span className='absolute top-1/2 left-1/2 size-1.5 -translate-1/2 rounded-full bg-white/80 mix-blend-difference' />
                    </div>
                )}
            </div>
        </ComparisonContext.Provider>
    );
};

export const ComparisonItem = ({ position: side = 'start', className, children, ...props }) => {
    const { position } = useContext(ComparisonContext);
    return (
        <div
            data-position={side}
            style={side === 'start' ? { clipPath: `inset(0 ${100 - position}% 0 0)` } : undefined}
            className={cn('absolute inset-0', { 'z-10': side === 'start' }, className)}
            {...props}
        >
            {children}
        </div>
    );
};

// Default: a hairline across the image with a frosted round knob. Pass children to use your own.
export const ComparisonHandle = ({ className, children }) => (
    <>
        {children ?? (
            <>
                <span className='pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.25),0_0_8px_rgb(0_0_0/0.4)]' />
                <span
                    className={cn(
                        'relative flex size-9 items-center justify-center gap-0.5 rounded-full border border-white/70 bg-black/30 text-white shadow-lg shadow-black/40 backdrop-blur-md transition-transform group-focus-visible/comparison-handle:ring-2 group-focus-visible/comparison-handle:ring-brand group-active/comparison-handle:scale-110 [&>svg]:size-3.5',
                        className,
                    )}
                >
                    <CaretLeftIcon weight='bold' />
                    <CaretRightIcon weight='bold' />
                </span>
            </>
        )}
    </>
);
