import { cn } from '@/helpers/utils';
import { useCountUp, useGrow } from '@/components/stats/use-motion';

// Embossed progress ring. `value` is 0..1; children render in the centre (defaults to the percentage).
export const RingGauge = ({ value, size = 'size-24', stroke = 9, label, className, children }) => {
    const grown = useGrow();
    const shown = useCountUp(Math.round(value * 100));
    const ratio = Math.max(0, Math.min(1, value));
    return (
        <div className={cn('relative shrink-0', size, className)} role='img' aria-label={label ?? `${Math.round(ratio * 100)} %`}>
            <svg viewBox='0 0 100 100' className='size-full -rotate-90 drop-shadow-[0_0.1rem_0.15rem_rgb(0_0_0/0.22)]'>
                <circle cx='50' cy='50' r='40' fill='none' strokeWidth={stroke} className='stroke-muted' />
                <circle
                    cx='50'
                    cy='50'
                    r='40'
                    fill='none'
                    strokeWidth={stroke}
                    strokeLinecap='round'
                    pathLength='100'
                    strokeDasharray={`${grown ? ratio * 100 : 0} 100`}
                    className='stroke-brand transition-[stroke-dasharray] duration-1000 ease-out motion-reduce:transition-none'
                />
            </svg>
            <div className='absolute inset-0 flex flex-col items-center justify-center text-center'>
                {children ?? <span className='font-merriweather text-lg leading-none tabular-nums'>{Math.round(shown)}%</span>}
            </div>
        </div>
    );
};

// Thin progress bar (value 0..1).
export const ProgressBar = ({ value, className }) => {
    const grown = useGrow();
    return (
        <span className={cn('block h-2 overflow-hidden rounded-full bg-muted shadow-[inset_0_1px_1px_rgb(0_0_0/0.12)]', className)}>
            <span
                style={{ '--bar': grown ? `${Math.min(1, value) * 100}%` : '0%' }}
                className={cn('block h-full w-(--bar) rounded-full bg-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[width] duration-700 ease-out motion-reduce:transition-none', { 'bg-chart-3': value >= 1 })}
            />
        </span>
    );
};
