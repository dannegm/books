import { BookOpenTextIcon } from '@phosphor-icons/react';
import { cn } from '@/helpers/utils';

// bookworms' wordmark: Radley, bold, on the burnt-orange brand, with its open-book glyph.
export const BookwormsMark = ({ className, iconClassName, children = 'Bookworms' }) => (
    <span data-block='BookwormsMark' className={cn('inline-flex items-center gap-1.5 font-radley text-xl leading-none font-bold text-foreground', className)}>
        <BookOpenTextIcon weight='duotone' className={cn('size-[1.1em] text-brand', iconClassName)} />
        {children}
    </span>
);
