import { Link } from '@tanstack/react-router';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { ProgressBar, RingGauge } from '@/components/stats/ring-gauge';
import { EmptyChart } from '@/components/stats/chart-card';
import { n, percent } from '@/components/stats/format';

// Ring with overall completeness of series with a known total + one progress bar per series (least complete first).
export const SeriesProgress = ({ rows, completeCount }) => {
    if (rows.length === 0) return <EmptyChart>Pon el total de tomos en cada serie para ver tu avance</EmptyChart>;
    const owned = rows.reduce((sum, row) => sum + Math.min(row.owned, row.total), 0);
    const total = rows.reduce((sum, row) => sum + row.total, 0);
    return (
        <div data-block='SeriesProgress' className='flex flex-col gap-4'>
            <div className='flex items-center gap-4'>
                <RingGauge value={total ? owned / total : 0} size='size-20' label='Tomos reunidos' />
                <div className='flex flex-col'>
                    <span className='font-merriweather text-xl tabular-nums'>
                        {n(owned)}
                        <span className='text-sm text-muted-foreground'> / {n(total)}</span>
                    </span>
                    <span className='text-xs text-muted-foreground'>tomos · {n(completeCount)} series completas</span>
                </div>
            </div>
            <ul className='flex max-h-72 flex-col overflow-y-auto'>
                {rows.map(row => (
                    <li key={row.key}>
                        <Tooltip>
                            <TooltipTrigger render={<Link to='/serie/$key' params={{ key: row.key }} className='flex min-h-11 flex-col justify-center gap-1 rounded-lg px-1.5 transition-colors hover:bg-brand/5' />}>
                                <span className='flex items-baseline justify-between gap-2 text-sm'>
                                    <span className='truncate'>{row.name}</span>
                                    <span className='shrink-0 font-merriweather text-xs tabular-nums'>
                                        {n(row.owned)}/{n(row.total)}
                                    </span>
                                </span>
                                <ProgressBar value={row.ratio} />
                            </TooltipTrigger>
                            <TooltipContent>{row.missing > 0 ? `Faltan ${n(row.missing)} · ${percent(row.owned, row.total)} %` : 'Completa'}</TooltipContent>
                        </Tooltip>
                    </li>
                ))}
            </ul>
        </div>
    );
};
