import { BooksIcon, RowsIcon } from '@phosphor-icons/react';
import { OptionSelect } from '@/components/books/form-primitives';
import { shelfLabel } from '@/components/stands/stand-sections';
import { useLibraryData } from '@/providers/library-provider';
import { cn } from '@/helpers/utils';

const NONE = '__none';

// Two-level chooser (librero -> repisa) used by the review sheet, book detail and scan; each level is a
// dropdown on desktop and a bottom drawer on mobile. `value` is a shelf id (or null = sin ubicar); onChange(shelfId|null).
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
        <div data-block='LocationPicker' className='grid grid-cols-2 gap-2'>
            <OptionSelect
                icon={BooksIcon}
                placeholder='Sin ubicar'
                value={standId ?? NONE}
                onChange={handleStand}
                options={[{ value: NONE, label: 'Sin ubicar' }, ...stands.map(stand => ({ value: stand.id, label: stand.name }))]}
            />
            <OptionSelect
                icon={RowsIcon}
                placeholder='Repisa'
                value={value}
                className={cn({ 'pointer-events-none opacity-50': !standId })}
                onChange={next => onChange(next === NONE ? null : next)}
                options={standShelves.map((shelf, index) => ({ value: shelf.id, label: shelfLabel(shelf, index) }))}
            />
        </div>
    );
};
