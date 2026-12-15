import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { CaretDownIcon } from '@phosphor-icons/react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { cn } from '@/helpers/utils';
import { n } from '@/components/stats/format';
import { useGrow } from '@/components/stats/use-motion';
import { EmptyChart } from '@/components/stats/chart-card';

// Ranked horizontal bars. `rows`: [{ label, value, to?, params?, note? }] or [[label, value]]. Rows with `to` are links.
export const BarList = ({ rows, limit = 8, format = n, empty, color }) => {
    const [expanded, setExpanded] = useState(false);
    const grown = useGrow();
    const items = rows.map(row => (Array.isArray(row) ? { label: row[0], value: row[1] } : row));
    if (items.length === 0) return <EmptyChart>{empty}</EmptyChart>;

    const shown = expanded ? items : items.slice(0, limit);
    const max = Math.max(...items.map(item => item.value), 1);
    const total = items.reduce((sum, item) => sum + item.value, 0);

    return (
        <div data-block='BarList' className='flex flex-col gap-0.5'>
            {shown.map(item => {
                const body = (
                    <>
                        <span className='flex w-28 shrink-0 items-center truncate sm:w-40'>
                            <span className='truncate'>{item.label}</span>
                        </span>
                        <span className='h-2.5 flex-1 overflow-hidden rounded-full bg-muted shadow-[inset_0_1px_1px_rgb(0_0_0/0.12)]'>
                            <span
                                style={{ '--bar': grown ? `${(item.value / max) * 100}%` : '0%', '--c': color ?? 'var(--brand)' }}
                                className='block h-full w-(--bar) rounded-full bg-(--c) shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[width] duration-700 ease-out motion-reduce:transition-none'
                            />
                        </span>
                        <span className='w-14 shrink-0 text-right font-merriweather text-xs tabular-nums'>{format(item.value)}</span>
                    </>
                );
                const className = cn('flex min-h-9 items-center gap-3 rounded-lg px-1.5 text-sm transition-colors', { 'hover:bg-brand/5': item.to });
                return (
                    <Tooltip key={item.label}>
                        <TooltipTrigger render={item.to ? <Link to={item.to} params={item.params} className={className} /> : <div className={className} />}>{body}</TooltipTrigger>
                        <TooltipContent>
                            {item.label}: {format(item.value)}
                            {total > 0 && ` · ${Math.round((item.value / total) * 100)} %`}
                            {item.note ? ` · ${item.note}` : ''}
                        </TooltipContent>
                    </Tooltip>
                );
            })}
            {items.length > limit && (
                <button type='button' onClick={() => setExpanded(value => !value)} className='mt-1 flex min-h-9 items-center justify-center gap-1 rounded-lg text-xs text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground [&>svg]:size-3'>
                    {expanded ? 'Ver menos' : `Ver ${items.length - limit} más`}
                    <CaretDownIcon className={cn('transition-transform', { 'rotate-180': expanded })} />
                </button>
            )}
        </div>
    );
};
