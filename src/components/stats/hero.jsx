import { BookOpenIcon, BooksIcon, ClockIcon, CoinsIcon, FilesIcon, SealCheckIcon } from '@phosphor-icons/react';
import { cn } from '@/helpers/utils';
import { PAPER } from '@/components/stats/chart-card';
import { RingGauge } from '@/components/stats/ring-gauge';
import { MONEY, compact, hoursLabel, n, percent } from '@/components/stats/format';
import { useCountUp } from '@/components/stats/use-motion';

// 24-month acquisition sparkline.
const Sparkline = ({ rows }) => {
    const max = Math.max(...rows.map(row => row[1]), 1);
    const step = 100 / (rows.length - 1);
    const points = rows.map(([, value], index) => `${index * step},${30 - (value / max) * 26}`);
    return (
        <svg viewBox='0 0 100 32' preserveAspectRatio='none' className='h-8 w-full overflow-visible' role='img' aria-label='Adquisiciones de los últimos 24 meses'>
            <polygon points={`0,32 ${points.join(' ')} 100,32`} className='fill-brand/15' />
            <polyline points={points.join(' ')} fill='none' strokeWidth='1.5' strokeLinejoin='round' vectorEffect='non-scaling-stroke' className='stroke-brand' />
        </svg>
    );
};

// KPI cell: hairline-separated (the grid draws the lines with gap-px on a border-coloured background).
const Tile = ({ icon: Icon, label, value, hint, className }) => (
    <div className={cn('flex min-w-0 flex-col gap-0.5 bg-card px-3 py-2.5', className)}>
        <span className='flex items-center gap-1.5 text-xs text-muted-foreground [&>svg]:size-3.5'>
            <Icon />
            <span className='truncate'>{label}</span>
        </span>
        <span className='truncate font-merriweather text-lg leading-tight tabular-nums'>{value}</span>
        <span className='h-4 truncate text-[0.7rem] text-muted-foreground'>{hint}</span>
    </div>
);

// Hero: one tight panel. Top row = headline number + completeness ring + acquisition trend; below, a 6-up KPI strip.
export const StatsHero = ({ stats: s }) => {
    const titles = useCountUp(s.titles);
    const hasTrend = s.byMonth.some(row => row[1] > 0);
    return (
        <section data-block='StatsHero' className={cn('flex flex-col overflow-hidden rounded-2xl', PAPER)}>
            <div className='flex items-center gap-4 p-4'>
                <RingGauge value={s.completeness} size='size-16' stroke={11} label={`Datos completos: ${Math.round(s.completeness * 100)} %`}>
                    <span className='font-merriweather text-sm leading-none tabular-nums'>{Math.round(s.completeness * 100)}%</span>
                </RingGauge>
                <div className='flex min-w-0 flex-col'>
                    <span className='font-merriweather text-4xl leading-none tabular-nums text-brand'>{n(Math.round(titles))}</span>
                    <span className='mt-1 text-sm font-medium'>
                        libros <span className='font-normal text-muted-foreground'>· {n(s.copies)} ejemplares</span>
                    </span>
                    <span className='text-xs text-muted-foreground'>{Math.round(s.completeness * 100)} % de datos completos</span>
                </div>
                {hasTrend && (
                    <div className='ml-auto hidden w-48 shrink-0 flex-col gap-1 sm:flex lg:w-64'>
                        <Sparkline rows={s.byMonth} />
                        <span className='text-right text-[0.7rem] text-muted-foreground'>{n(s.newThisYear)} adquiridos este año</span>
                    </div>
                )}
            </div>
            <div className='grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-3 lg:grid-cols-6'>
                <Tile icon={FilesIcon} label='Páginas' value={compact(s.pages.total)} hint={s.pages.average ? `${n(Math.round(s.pages.average))} por libro` : null} />
                <Tile icon={ClockIcon} label='Por leer' value={s.unreadPages ? hoursLabel(s.readingHours) : '—'} hint={`${n(s.reading.tbr)} libros`} />
                <Tile icon={BookOpenIcon} label='Leídos' value={n(s.reading.read)} hint={`${percent(s.reading.read, s.titles)} % de tu biblioteca`} />
                <Tile icon={CoinsIcon} label='Valor de compra' value={s.money.total ? MONEY.format(s.money.total) : '—'} hint={s.money.pricedCount ? `${n(s.money.pricedCount)} con precio` : null} />
                <Tile icon={BooksIcon} label='Autores' value={n(s.authorCount)} hint={`${n(s.seriesCount)} series`} />
                <Tile icon={SealCheckIcon} label='Series completas' value={n(s.completeSeries.length)} hint={s.incompleteSeries.length ? `${n(s.incompleteSeries.length)} incompletas` : null} />
            </div>
        </section>
    );
};
