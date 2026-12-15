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

// Content-shaped placeholder: hero + a few chart cards.
export const StatsSkeleton = () => (
    <div data-block='StatsSkeleton' className='flex flex-col gap-4'>
        <div className={cn('grid gap-4 rounded-2xl p-5 lg:grid-cols-[1fr_1.4fr]', PAPER)}>
            <div className='flex items-center gap-4'>
                <Skeleton className='size-28 rounded-full' />
                <Skeleton className='h-14 w-28' />
            </div>
            <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
                {Array.from({ length: 6 }, (_, index) => (
                    <Skeleton key={index} className='h-20 rounded-xl' />
                ))}
            </div>
        </div>
        <div className='grid gap-4 lg:grid-cols-2'>
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton className='lg:col-span-2' />
        </div>
    </div>
);
