import { CheckIcon, PaletteIcon } from '@phosphor-icons/react';
import { ColorPicker } from '@/ui/color-picker';
import { WORKSPACE_COLORS } from '@/constants/workspace-colors';
import { cn } from '@/helpers/utils';

// Preset swatches + a custom picker for the library's color. Controlled (`value` is a hex string).
export const WorkspaceColorField = ({ value, onChange, disabled }) => {
    const isCustom = !!value && !WORKSPACE_COLORS.includes(value.toLowerCase());
    return (
        <div data-block='WorkspaceColorField' className={cn('flex flex-wrap items-center gap-2', { 'pointer-events-none opacity-60': disabled })}>
            {WORKSPACE_COLORS.map(color => (
                <button
                    key={color}
                    type='button'
                    aria-label={`Color ${color}`}
                    aria-pressed={value?.toLowerCase() === color}
                    onClick={() => onChange(color)}
                    style={{ '--swatch-color': color }}
                    className='flex size-8 items-center justify-center rounded-full bg-(--swatch-color) text-white shadow-sm shadow-black/20 ring-offset-2 ring-offset-background transition-transform active:scale-95 aria-pressed:ring-2 aria-pressed:ring-foreground/60 [&>svg]:size-4'
                >
                    {value?.toLowerCase() === color && <CheckIcon weight='bold' />}
                </button>
            ))}
            <ColorPicker value={value} onChange={onChange}>
                <button
                    type='button'
                    aria-label='Color personalizado'
                    className='chromatic-wheel flex size-8 items-center justify-center rounded-full text-white shadow-sm shadow-black/20 transition-transform active:scale-95 [&>svg]:size-4'
                >
                    <PaletteIcon weight='bold' className='drop-shadow-[0_1px_2px_rgb(0_0_0/0.6)]' />
                </button>
            </ColorPicker>
            {/* The custom colour joins the swatches, right after the wheel, as one more selected option. */}
            {isCustom && (
                <button
                    type='button'
                    aria-label={`Color ${value}`}
                    aria-pressed
                    onClick={() => onChange(value)}
                    style={{ '--swatch-color': value }}
                    className='flex size-8 items-center justify-center rounded-full bg-(--swatch-color) text-white shadow-sm shadow-black/20 ring-2 ring-foreground/60 ring-offset-2 ring-offset-background [&>svg]:size-4'
                >
                    <CheckIcon weight='bold' />
                </button>
            )}
        </div>
    );
};
