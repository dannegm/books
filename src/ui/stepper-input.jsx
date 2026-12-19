import { useEffect, useRef, useState } from 'react';
import { MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { cn } from '@/helpers/utils';

// `[-| value |+]` — +/- buttons flanking a value display instead of a typed
// number field, for values better nudged than typed (page counts, etc.).
// `initial`: value to start from when empty (default: 0 ± step). `min`/`max` default to null (no clamp on that side). `mask` is a tiny
// `{{value}}` template (e.g. "Mostrar {{value}} etiquetas por página") — the
// surrounding text renders muted, the value itself in the normal foreground
// color, so it reads as one sentence instead of a bare number next to a
// label. With no `mask`, the bare value (or `placeholder` when null) shows.
// Clicking the value itself swaps it for a real number input (mask/label
// text hidden while editing) — nudging works for small adjustments, but a
// value far from the current one shouldn't require dozens of clicks.
// Holding +/- repeats and speeds up with the time held: 1 by 1, then 5, 10, 50, 100, 500, 1000. Letting go resets it.
const HOLD_DELAY_MS = 400;
const HOLD_TICK_MS = 110;
const HOLD_TIERS = [
    [0, 1],
    [1200, 5],
    [2400, 10],
    [3600, 50],
    [4800, 100],
    [6000, 500],
    [7500, 1000],
];
const holdMultiplier = elapsed => HOLD_TIERS.reduce((acc, [from, factor]) => (elapsed >= from ? factor : acc), 1);

export const StepperInput = ({
    value,
    onChange,
    min = null,
    max = null,
    step = 1,
    initial = null,
    placeholder,
    mask,
    className,
}) => {
    const $input = useRef(null);
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState('');

    useEffect(() => {
        if (isEditing) $input.current?.select();
    }, [isEditing]);

    const clamp = next => {
        let clamped = next;
        if (min != null) clamped = Math.max(min, clamped);
        if (max != null) clamped = Math.min(max, clamped);
        return clamped;
    };

    // From an empty value, `initial` (e.g. the current year) is the first value either button lands on.
    const $latest = useRef({ value, onChange, clamp, initial });
    $latest.current = { value, onChange, clamp, initial };
    const $hold = useRef({ delay: null, tick: null });

    const stopHold = () => {
        clearTimeout($hold.current.delay);
        clearInterval($hold.current.tick);
        $hold.current = { delay: null, tick: null };
    };
    useEffect(() => stopHold, []);

    // One nudge from the latest value (so a held button keeps going from where it is). Returns false when a limit stops it.
    const nudge = delta => {
        const { value: current, onChange: emit, clamp: fit, initial: start } = $latest.current;
        const next = fit(current == null && start != null ? start : (current ?? 0) + delta);
        if (next === current) return false;
        emit(next);
        $latest.current.value = next;
        return true;
    };

    const startHold = (direction, event) => {
        if (event.button !== undefined && event.button !== 0) return;
        stopHold();
        nudge(direction * step);
        const startedAt = Date.now() + HOLD_DELAY_MS;
        $hold.current.delay = setTimeout(() => {
            $hold.current.tick = setInterval(() => {
                if (!nudge(direction * step * holdMultiplier(Date.now() - startedAt))) stopHold();
            }, HOLD_TICK_MS);
        }, HOLD_DELAY_MS);
    };

    // Keyboard activation (Enter/Space) arrives as a click with no pointer; pointer presses are handled on press.
    const holdProps = direction => ({
        onPointerDown: event => startHold(direction, event),
        onPointerUp: stopHold,
        onPointerLeave: stopHold,
        onPointerCancel: stopHold,
        onContextMenu: event => event.preventDefault(),
        onClick: event => {
            if (event.detail === 0) nudge(direction * step);
        },
    });

    const isDecrementDisabled = value != null && min != null && value <= min;
    const isIncrementDisabled = value != null && max != null && value >= max;

    const startEditing = () => {
        setDraft(value != null ? String(value) : '');
        setIsEditing(true);
    };

    // Empty/unparseable draft on commit just discards the edit (reverts to
    // the last real value) instead of forcing a fallback like 0 — nothing
    // was typed, so nothing should change.
    const commitEditing = () => {
        setIsEditing(false);
        const parsed = Number(draft);
        if (draft.trim() === '' || Number.isNaN(parsed)) return;
        onChange(clamp(parsed));
    };

    const handleKeyDown = event => {
        if (event.key === 'Enter') {
            event.preventDefault();
            $input.current?.blur();
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            setIsEditing(false);
        }
    };

    const renderValue = () => {
        if (value == null) {
            return <span className='text-muted-foreground'>{placeholder}</span>;
        }
        if (!mask) {
            return <span className='font-medium tabular-nums text-foreground'>{value}</span>;
        }
        const [prefix, suffix] = mask.split('{{value}}');
        return (
            <>
                {prefix && <span className='text-muted-foreground'>{prefix}</span>}
                <span className='font-medium tabular-nums text-foreground'>{value}</span>
                {suffix && <span className='text-muted-foreground'>{suffix}</span>}
            </>
        );
    };

    return (
        <div
            className={cn(
                'flex h-9 w-fit items-stretch divide-x divide-input overflow-hidden rounded-md border border-input bg-transparent dark:bg-input/30',
                className,
            )}
            data-block='StepperInput'
        >
            <button
                type='button'
                aria-label='Disminuir'
                disabled={isDecrementDisabled}
                {...holdProps(-1)}
                className='flex w-9 shrink-0 touch-manipulation items-center justify-center text-muted-foreground select-none transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-3.5'
            >
                <MinusIcon />
            </button>
            {isEditing ? (
                <input
                    ref={$input}
                    type='number'
                    inputMode='decimal'
                    step='any'
                    value={draft}
                    onChange={event => setDraft(event.target.value)}
                    onBlur={commitEditing}
                    onKeyDown={handleKeyDown}
                    className="min-w-0 flex-1 bg-transparent px-3 text-center text-sm font-medium text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
            ) : (
                <button
                    type='button'
                    onClick={startEditing}
                    className='flex flex-1 cursor-text items-center justify-center gap-1 px-3 text-sm whitespace-nowrap transition-colors hover:bg-muted'
                >
                    {renderValue()}
                </button>
            )}
            <button
                type='button'
                aria-label='Aumentar'
                disabled={isIncrementDisabled}
                {...holdProps(1)}
                className='flex w-9 shrink-0 touch-manipulation items-center justify-center text-muted-foreground select-none transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-3.5'
            >
                <PlusIcon />
            </button>
        </div>
    );
};
