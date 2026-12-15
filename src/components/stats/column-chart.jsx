import { useEffect, useRef } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { cn } from '@/helpers/utils';
import { n } from '@/components/stats/format';
import { useGrow } from '@/components/stats/use-motion';
import { EmptyChart } from '@/components/stats/chart-card';

// Column timeline. `rows`: [[label, value]]. Scrolls sideways when it does not fit and starts at the most recent end.
// `tick(label, index)` decides which x labels are drawn (default: all); `title(label)` is the tooltip heading.
export const ColumnChart = ({ rows, empty, tick = () => true, title = label => label, unit = 'libros' }) => {
    const $scroll = useRef(null);
    const grown = useGrow();
    useEffect(() => {
        if ($scroll.current) $scroll.current.scrollLeft = $scroll.current.scrollWidth;
    }, [rows]);

    if (rows.length === 0 || rows.every(row => row[1] === 0)) return <EmptyChart>{empty}</EmptyChart>;
    const max = Math.max(...rows.map(row => row[1]), 1);
    const peak = rows.findIndex(row => row[1] === max);

    return (
        <div ref={$scroll} data-block='ColumnChart' className='-mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]'>
            <div className='flex h-40 min-w-full items-end gap-1 border-b border-border/70' style={{ minWidth: `${rows.length * 1.75}rem` }}>
                {rows.map(([label, value], index) => (
                    <Tooltip key={label}>
                        <TooltipTrigger render={<button type='button' className='group flex h-full min-w-6 flex-1 flex-col justify-end outline-none' />}>
                            <span
                                style={{ '--col': grown ? `${Math.max((value / max) * 88, value ? 4 : 0)}%` : '0%' }}
                                className={cn('mx-auto block h-(--col) w-full max-w-9 rounded-t-md bg-brand/55 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[height,background-color] duration-700 ease-out group-hover:bg-brand group-focus-visible:bg-brand motion-reduce:transition-none', { 'bg-brand/90': index === peak })}
                            />
                        </TooltipTrigger>
                        <TooltipContent>
                            {title(label)}: {n(value)} {unit}
                        </TooltipContent>
                    </Tooltip>
                ))}
            </div>
            <div className='flex gap-1 pt-1' style={{ minWidth: `${rows.length * 1.75}rem` }}>
                {rows.map(([label], index) => (
                    <span key={label} className='min-w-6 flex-1 text-center text-[0.65rem] whitespace-nowrap text-muted-foreground'>
                        {tick(label, index) ? label : ''}
                    </span>
                ))}
            </div>
        </div>
    );
};
