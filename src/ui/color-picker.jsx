import { useRef, useState } from 'react';
import { Button } from '@/ui/button';
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from '@/ui/responsive-popover';
import { ColorSelector } from '@/ui/color-selector';

// Colour picker with Confirmar / Cancelar. While you choose, `onChange` fires live so the swatch and anything linked to
// the colour preview it; closing without confirming (Cancelar, outside tap, Escape, drawer swipe) puts the original back.
export const ColorPicker = ({ value, onChange, children }) => {
    const [open, setOpen] = useState(false);
    const [localColor, setLocalColor] = useState(value || '#6366f1');
    const $original = useRef(value);
    const $confirmed = useRef(false);

    const handleOpenChange = next => {
        if (next) {
            $original.current = value;
            $confirmed.current = false;
            setLocalColor(value || '#6366f1');
        } else if (!$confirmed.current && $original.current !== undefined) {
            onChange?.($original.current);
        }
        setOpen(next);
    };

    const handleChange = hex => {
        setLocalColor(hex);
        onChange?.(hex);
    };

    const confirm = () => {
        $confirmed.current = true;
        handleOpenChange(false);
    };

    return (
        <ResponsivePopover open={open} onOpenChange={handleOpenChange}>
            <ResponsivePopoverTrigger render={children} />
            <ResponsivePopoverContent className='flex w-54 flex-col gap-3'>
                <ColorSelector value={localColor} onChange={handleChange} />
                <div className='flex gap-2'>
                    <Button type='button' variant='outline' size='sm' className='flex-1' onClick={() => handleOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button type='button' size='sm' className='flex-1' onClick={confirm}>
                        Confirmar
                    </Button>
                </div>
            </ResponsivePopoverContent>
        </ResponsivePopover>
    );
};
