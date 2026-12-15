import { Breadcrumbs } from '@/components/layout/breadcrumbs';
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
                <FavoritesPicker stats={stats} />
                <div className='grid items-start gap-4 lg:grid-cols-2'>
                    <ReadingCard stats={stats} />
                    <CompositionCard stats={stats} />
                    <RankingCard stats={stats} />
                    <SeriesCard stats={stats} />
                    <TimelineCard stats={stats} />
                    <LocationCard stats={stats} />
                    <QualityCard stats={stats} />
                    <ExtremesCard stats={stats} />
                    <MoneyCard stats={stats} />
                    <RepeatedCard stats={stats} />
                    <StatusCard stats={stats} />
                </div>
            </>
        );
    })();

    return (
        <div data-block='StatsPage' className='mx-auto flex w-full max-w-6xl flex-col gap-4 p-4'>
            <Breadcrumbs trail={[{ label: 'Estadísticas' }]} />
            <h1 className='font-merriweather text-xl'>Estadísticas</h1>
            {content}
        </div>
    );
};
