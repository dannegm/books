import { BOOK_TRAITS, traitsOf } from '@/constants/book-traits';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { cn } from '@/helpers/utils';

// Read-only chips of a copy's special traits (detail page).
export const TraitList = ({ book, className }) => {
    const traits = traitsOf(book);
    if (traits.length === 0) return null;
    return (
        <div data-block='TraitList' className={cn('flex flex-wrap gap-1.5', className)}>
            {traits.map(trait => (
                <span key={trait.id} className='inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand [&>svg]:size-3.5'>
                    <trait.icon />
                    {trait.id === 'boxset' && book.boxset_name ? `Boxset: ${book.boxset_name}` : trait.label}
                </span>
            ))}
        </div>
    );
};

// Tiny icons over the cover in grids (only the traits flagged `badge`).
export const TraitBadges = ({ book, className }) => {
    const traits = traitsOf(book).filter(trait => trait.badge);
    if (traits.length === 0) return null;
    return (
        <div className={cn('flex flex-col gap-0.5', className)}>
            {traits.map(trait => (
                <Tooltip key={trait.id}>
                    <TooltipTrigger render={<span className='flex size-5 items-center justify-center rounded-full bg-background text-brand shadow-sm ring-1 shadow-black/30 ring-black/20 [&>svg]:size-3' />}>
                        <trait.icon weight='bold' />
                        <span className='sr-only'>{trait.label}</span>
                    </TooltipTrigger>
                    <TooltipContent side='right'>{trait.label}</TooltipContent>
                </Tooltip>
            ))}
        </div>
    );
};

// Toggle chips (book form): pick any number of traits.
export const TraitPicker = ({ value, onChange }) => (
    <div data-block='TraitPicker' className='flex flex-wrap gap-1.5'>
        {BOOK_TRAITS.map(trait => {
            const active = value.includes(trait.id);
            return (
                <button
                    key={trait.id}
                    type='button'
                    aria-pressed={active}
                    onClick={() => onChange(active ? value.filter(id => id !== trait.id) : [...value, trait.id])}
                    className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors [&>svg]:size-3.5', {
                        'border-brand bg-brand/10 font-medium text-brand': active,
                        'border-border text-muted-foreground hover:bg-brand/5': !active,
                    })}
                >
                    <trait.icon weight={active ? 'fill' : 'regular'} />
                    {trait.label}
                </button>
            );
        })}
    </div>
);
