import { usePageTitle } from '@/hooks/use-page-title';
import { useLibraryStats } from '@/hooks/use-library-stats';
import { useLibraryData } from '@/providers/library-provider';
import { StatsHero } from '@/components/stats/hero';
import { FavoritesPicker } from '@/components/stats/favorites-picker';
import { StatsSkeleton } from '@/components/stats/stats-skeleton';
import { CompositionCard, ExtremesCard, LocationCard, MoneyCard, QualityCard, RankingCard, ReadingCard, RepeatedCard, SeriesCard, StatusCard, TimelineCard } from '@/components/stats/stat-cards';

export const StatsPage = () => {
    usePageTitle('Estadísticas');
    const { isLoading, isError, refetch } = useLibraryData();
    const stats = useLibraryStats();

    const content = (() => {
        if (isLoading) return <StatsSkeleton />;
        if (isError)
            return (
                <div className='flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground'>
                    No se pudieron cargar tus libros.
                    <button type='button' onClick={() => refetch()} className='min-h-10 rounded-full border border-border/60 px-4 text-foreground hover:bg-brand/10'>
                        Reintentar
                    </button>
                </div>
            );
        if (stats.titles === 0) return <p className='py-16 text-center text-sm text-muted-foreground'>Agrega algunos libros para ver tus estadísticas.</p>;
        return (
            <>
                <StatsHero stats={stats} />
                <TimelineCard stats={stats} />
                {/* Masonry: CSS columns flow cards top-to-bottom per column, so cards that render nothing leave no empty cells. */}
                <div data-block='StatsFlow' className='columns-1 gap-4 lg:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid'>
                    <ReadingCard stats={stats} />
                    <RankingCard stats={stats} />
                    <CompositionCard stats={stats} />
                    <SeriesCard stats={stats} />
                    <LocationCard stats={stats} />
                    <ExtremesCard stats={stats} />
                    <QualityCard stats={stats} />
                    <MoneyCard stats={stats} />
                    <RepeatedCard stats={stats} />
                    <StatusCard stats={stats} />
                </div>
                <FavoritesPicker stats={stats} />
            </>
        );
    })();

    return (
        <div data-block='StatsPage' className='page-wide'>
            <div className='flex items-baseline justify-between gap-3 pt-1'>
                <h1 className='font-merriweather text-xl leading-tight font-bold'>Estadísticas</h1>
                {stats.titles > 0 && <span className='hidden text-xs text-muted-foreground sm:inline'>Fija favoritas para tu inicio al final de la página</span>}
            </div>
            {content}
        </div>
    );
};
