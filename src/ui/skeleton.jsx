import { cn } from '@/helpers/utils';

function Skeleton({ className, ...props }) {
    return (
        <div
            data-slot='skeleton'
            className={cn('animate-pulse rounded-md bg-muted/70 motion-reduce:animate-none', className)}
            {...props}
        />
    );
}

export { Skeleton };
