import { CaretDownIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { shelfLabel } from '@/components/stands/stand-sections';
import { useLibraryData } from '@/providers/library-provider';

const NONE = '__none';

const Picker = ({ label, value, options, onChange, disabled }) => (
    <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant='outline' disabled={disabled} className='min-w-0 flex-1 justify-between' />}>
            <span className='truncate'>{options.find(option => option.value === value)?.label ?? label}</span>
            <CaretDownIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='start' className='max-h-72 min-w-48 overflow-y-auto'>
            <DropdownMenuRadioGroup value={value ?? NONE} onValueChange={onChange}>
                {options.map(option => (
                    <DropdownMenuRadioItem key={option.value} value={option.value}>
                        {option.label}
                    </DropdownMenuRadioItem>
                ))}
            </DropdownMenuRadioGroup>
        </DropdownMenuContent>
    </DropdownMenu>
);

// Two-level chooser (librero -> repisa) used by the review sheet, book detail and scan.
// `value` is a shelf id (or null = sin ubicar); onChange(shelfId|null).
export const LocationPicker = ({ value, onChange }) => {
    const { stands, shelves, shelvesById } = useLibraryData();
    const standId = value ? shelvesById.get(value)?.stand_id : null;
    const standShelves = shelves.filter(shelf => shelf.stand_id === standId);

    const handleStand = next => {
        if (next === NONE) return onChange(null);
        const first = shelves.find(shelf => shelf.stand_id === next);
        onChange(first?.id ?? null);
    };

    return (
        <div data-block='LocationPicker' className='flex gap-2'>
            <Picker
                label='Sin ubicar'
                value={standId ?? NONE}
                onChange={handleStand}
                options={[{ value: NONE, label: 'Sin ubicar' }, ...stands.map(stand => ({ value: stand.id, label: stand.name }))]}
            />
            <Picker
                label='Repisa'
                value={value}
                disabled={!standId}
                onChange={next => onChange(next === NONE ? null : next)}
                options={standShelves.map((shelf, index) => ({ value: shelf.id, label: shelfLabel(shelf, index) }))}
            />
        </div>
    );
};
