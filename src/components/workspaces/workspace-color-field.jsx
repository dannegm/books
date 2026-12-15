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
                    aria-pressed={isCustom}
                    style={{ '--swatch-color': isCustom ? value : 'transparent' }}
                    className={cn('flex size-8 items-center justify-center rounded-full border border-dashed border-muted-foreground/50 bg-(--swatch-color) text-muted-foreground ring-offset-2 ring-offset-background transition-transform active:scale-95 aria-pressed:ring-2 aria-pressed:ring-foreground/60 [&>svg]:size-4', { 'text-white': isCustom })}
                >
                    <PaletteIcon />
                </button>
            </ColorPicker>
        </div>
    );
};
