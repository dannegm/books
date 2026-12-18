import { useEffect, useState } from 'react';
import { Button } from '@/ui/button';
import { Checkbox } from '@/ui/checkbox';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { PASTE_GROUPS } from '@/helpers/book-clipboard';

// Choose which groups of the copied values go into this book. Nothing is saved: it fills the form.
export const BookPasteDialog = ({ open, onOpenChange, snapshot, onApply }) => {
    const [selected, setSelected] = useState(() => new Set(PASTE_GROUPS.filter(group => group.defaultOn).map(group => group.id)));

    useEffect(() => {
        if (open) setSelected(new Set(PASTE_GROUPS.filter(group => group.defaultOn).map(group => group.id)));
    }, [open]);

    const toggle = id =>
        setSelected(current => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='BookPasteDialog'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle className='font-merriweather'>Pegar valores</ResponsiveDialogTitle>
                    <ResponsiveDialogDescription>
                        Copiados de “{snapshot?.title || 'Sin título'}”. Elige qué pegar; el título, el número de serie, la ubicación y la cantidad no se tocan. Nada se guarda hasta que guardes el libro.
                    </ResponsiveDialogDescription>
                </ResponsiveDialogHeader>
                <div className='flex flex-col gap-1 px-4 pb-2 sm:px-0'>
                    {PASTE_GROUPS.map(group => (
                        <label key={group.id} className='flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-muted/50'>
                            <Checkbox className='mt-0.5' checked={selected.has(group.id)} onCheckedChange={() => toggle(group.id)} />
                            <span className='flex min-w-0 flex-col'>
                                <span className='text-sm font-medium'>{group.label}</span>
                                <span className='text-xs text-muted-foreground'>{group.hint}</span>
                            </span>
                        </label>
                    ))}
                </div>
                <ResponsiveDialogFooter className='flex-row sm:justify-end'>
                    <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button type='button' className='flex-1 sm:flex-none' disabled={selected.size === 0} onClick={() => onApply(selected)}>
                        Pegar
                    </Button>
                </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};
