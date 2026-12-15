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
        <svg viewBox='0 0 100 32' preserveAspectRatio='none' className='h-10 w-full overflow-visible' role='img' aria-label='Adquisiciones de los últimos 24 meses'>
            <polygon points={`0,32 ${points.join(' ')} 100,32`} className='fill-brand/15' />
            <polyline points={points.join(' ')} fill='none' strokeWidth='1.5' strokeLinejoin='round' vectorEffect='non-scaling-stroke' className='stroke-brand' />
        </svg>
    );
};

const Tile = ({ icon: Icon, label, value, hint, className }) => (
    <div className={cn('flex min-w-0 flex-col gap-1 rounded-xl bg-muted/30 p-3 shadow-[inset_0_1px_2px_rgb(0_0_0/0.06)]', className)}>
        <span className='flex items-center gap-1.5 text-xs text-muted-foreground [&>svg]:size-3.5'>
            <Icon />
            <span className='truncate'>{label}</span>
        </span>
        <span className='truncate font-merriweather text-xl leading-tight tabular-nums'>{value}</span>
        {hint && <span className='truncate text-[0.7rem] text-muted-foreground'>{hint}</span>}
    </div>
);

export const StatsHero = ({ stats: s }) => {
    const titles = useCountUp(s.titles);
    const hasTrend = s.byMonth.some(row => row[1] > 0);
    return (
        <section data-block='StatsHero' className={cn('grid gap-4 rounded-2xl p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]', PAPER)}>
            <div className='flex flex-col justify-between gap-4'>
                <div className='flex items-center gap-4'>
                    <RingGauge value={s.completeness} size='size-28' label={`Datos completos: ${Math.round(s.completeness * 100)} %`}>
                        <span className='font-merriweather text-xl leading-none tabular-nums'>{Math.round(s.completeness * 100)}%</span>
                        <span className='mt-0.5 text-[0.6rem] text-muted-foreground'>completo</span>
                    </RingGauge>
                    <div className='flex min-w-0 flex-col'>
                        <span className='font-merriweather text-5xl leading-none tabular-nums text-brand'>{n(Math.round(titles))}</span>
                        <span className='mt-1 text-sm font-medium'>libros</span>
                        <span className='text-xs text-muted-foreground'>{n(s.copies)} ejemplares</span>
                    </div>
                </div>
                {hasTrend && (
                    <div className='flex flex-col gap-1'>
                        <Sparkline rows={s.byMonth} />
                        <span className='text-[0.7rem] text-muted-foreground'>{n(s.newThisYear)} adquiridos este año</span>
                    </div>
                )}
            </div>
            <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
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
