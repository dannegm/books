import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { Link } from '@tanstack/react-router';
import { cn } from '@/helpers/utils';
import { PALETTE } from '@/components/stats/palette';
import { n } from '@/components/stats/format';
import { useGrow } from '@/components/stats/use-motion';
import { EmptyChart } from '@/components/stats/chart-card';


const Row = ({ label, total, to, params, grown, max, children }) => {
    const name = <span className='w-24 shrink-0 truncate text-sm sm:w-32'>{label}</span>;
    return (
        <div className='flex min-h-10 items-center gap-3'>
            {to ? <Link to={to} params={params} className='w-24 shrink-0 truncate text-sm hover:text-brand sm:w-32'>{label}</Link> : name}
            <div className='flex h-5 flex-1 overflow-hidden rounded-md bg-muted shadow-[inset_0_1px_2px_rgb(0_0_0/0.14)]'>
                <div className='flex h-full w-(--w) gap-px transition-[width] duration-700 ease-out motion-reduce:transition-none' style={{ '--w': grown ? `${(total / max) * 100}%` : '0%' }}>
                    {children}
                </div>
            </div>
            <span className='w-10 shrink-0 text-right font-merriweather text-xs tabular-nums'>{n(total)}</span>
        </div>
    );
};

// One stacked bar per stand; each segment is a shelf (top to bottom), plus a final "Sin ubicar" bar.
export const ShelfChart = ({ standRows, unplaced }) => {
    const grown = useGrow();
    const max = Math.max(...standRows.map(row => row.total), unplaced, 1);
    if (standRows.length === 0) return <EmptyChart>Crea un librero para ver cómo se reparten tus libros</EmptyChart>;

    return (
        <div data-block='ShelfChart' className='flex flex-col'>
            {standRows.map(stand => (
                <Row key={stand.id} grown={grown} max={max} label={stand.name} total={stand.total} to='/stand/$id' params={{ id: stand.id }}>
                    {stand.shelves.map((shelf, index) => (
                        <Tooltip key={shelf.id}>
                            <TooltipTrigger render={<span className={cn('h-full min-w-px flex-(--grow) bg-(--c) first:rounded-l-md last:rounded-r-md')} style={{ '--grow': shelf.count, '--c': PALETTE[index % PALETTE.length] }} />} />
                            <TooltipContent>
                                {stand.name} · {shelf.name}: {n(shelf.count)}
                            </TooltipContent>
                        </Tooltip>
                    ))}
                </Row>
            ))}
            {unplaced > 0 && (
                <Row grown={grown} max={max} label='Sin ubicar' total={unplaced}>
                    <span className='h-full flex-1 bg-muted-foreground/40' />
                </Row>
            )}
        </div>
    );
};
