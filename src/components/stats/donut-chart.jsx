import { useState } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { cn } from '@/helpers/utils';
import { colorAt } from '@/components/stats/palette';
import { n, percent } from '@/components/stats/format';
import { useCountUp, useGrow } from '@/components/stats/use-motion';
import { EmptyChart } from '@/components/stats/chart-card';

// Embossed ring + legend. `rows`: [[label, value]] (or { label, value, color }). Hover/focus a slice or a legend row to read it in the centre.
export const DonutChart = ({ rows, centerLabel = 'total', format = n, className }) => {
    const [active, setActive] = useState(null);
    const grown = useGrow();
    const items = rows.map((row, index) => (Array.isArray(row) ? { label: row[0], value: row[1], color: colorAt(index, row[0]) } : { color: colorAt(index, row.label), ...row })).filter(item => item.value > 0);
    const total = items.reduce((sum, item) => sum + item.value, 0);
    const shown = active == null ? null : items[active];
    const centerValue = useCountUp(shown ? shown.value : total);

    if (total === 0) return <EmptyChart />;

    let offset = 0;
    return (
        <div data-block='DonutChart' className={cn('flex flex-col items-center gap-4 sm:flex-row', className)}>
            <div className='relative size-36 shrink-0'>
                <svg viewBox='0 0 100 100' className='size-full -rotate-90 drop-shadow-[0_0.1rem_0.15rem_rgb(0_0_0/0.25)]' role='img' aria-label='Gráfica circular'>
                    <circle cx='50' cy='50' r='38' fill='none' strokeWidth='14' className='stroke-muted' />
                    {items.map((item, index) => {
                        const share = (item.value / total) * 100;
                        const start = offset;
                        offset += share;
                        const gap = items.length > 1 ? 0.8 : 0;
                        return (
                            <Tooltip key={item.label}>
                                <TooltipTrigger
                                    render={
                                        <circle
                                            cx='50'
                                            cy='50'
                                            r='38'
                                            fill='none'
                                            pathLength='100'
                                            strokeDasharray={`${grown ? Math.max(0, share - gap) : 0} 100`}
                                            strokeDashoffset={-start}
                                            tabIndex={0}
                                            style={{ '--c': item.color }}
                                            onMouseEnter={() => setActive(index)}
                                            onMouseLeave={() => setActive(null)}
                                            onFocus={() => setActive(index)}
                                            onBlur={() => setActive(null)}
                                            className={cn('cursor-pointer stroke-(--c) outline-none transition-[stroke-dasharray,stroke-width,opacity] duration-700 motion-reduce:transition-none', {
                                                'opacity-40': active != null && active !== index,
                                            })}
                                            strokeWidth={active === index ? 17 : 14}
                                        />
                                    }
                                />
                                <TooltipContent>
                                    {item.label}: {format(item.value)} · {percent(item.value, total)} %
                                </TooltipContent>
                            </Tooltip>
                        );
                    })}
                </svg>
                <div className='pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center'>
                    <span className='font-merriweather text-xl leading-none tabular-nums'>{format(Math.round(centerValue))}</span>
                    <span className='mt-1 line-clamp-1 text-[0.65rem] text-muted-foreground'>{shown ? shown.label : centerLabel}</span>
                </div>
            </div>
            <ul className='grid w-full min-w-0 flex-1 gap-0.5'>
                {items.map((item, index) => (
                    <li key={item.label} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)} className={cn('flex min-h-8 items-center gap-2 rounded-lg px-2 text-sm transition-colors', { 'bg-muted/60': active === index })}>
                        <span className='size-2.5 shrink-0 rounded-full bg-(--c) shadow-[inset_0_1px_0_rgb(255_255_255/0.4)]' style={{ '--c': item.color }} />
                        <span className='min-w-0 flex-1 truncate'>{item.label}</span>
                        <span className='font-merriweather text-xs tabular-nums'>{format(item.value)}</span>
                        <span className='w-9 text-right text-xs tabular-nums text-muted-foreground'>{percent(item.value, total)}%</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};
