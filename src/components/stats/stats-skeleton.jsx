import { Skeleton } from '@/ui/skeleton';
import { PAPER } from '@/components/stats/chart-card';
import { cn } from '@/helpers/utils';

const CardSkeleton = ({ className }) => (
    <div className={cn('flex flex-col gap-4 rounded-2xl p-4', PAPER, className)}>
        <Skeleton className='h-4 w-32' />
        <div className='flex items-center gap-4'>
            <Skeleton className='size-32 shrink-0 rounded-full' />
            <div className='flex flex-1 flex-col gap-2'>
                {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton key={index} className='h-5 w-full' />
                ))}
            </div>
        </div>
    </div>
);

// Content-shaped placeholder: hero strip + chart cards in the same two-column flow.
export const StatsSkeleton = () => (
    <div data-block='StatsSkeleton' className='flex flex-col gap-4'>
        <div className={cn('overflow-hidden rounded-2xl', PAPER)}>
            <div className='flex items-center gap-4 p-4'>
                <Skeleton className='size-16 rounded-full' />
                <Skeleton className='h-10 w-32' />
            </div>
            <div className='grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-3 lg:grid-cols-6'>
                {Array.from({ length: 6 }, (_, index) => (
                    <Skeleton key={index} className='h-16 rounded-none' />
                ))}
            </div>
        </div>
        <div className='grid gap-4 lg:grid-cols-2'>
            <CardSkeleton />
            <CardSkeleton />
        </div>
    </div>
);
