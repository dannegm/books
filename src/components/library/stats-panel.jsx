import { Link } from '@tanstack/react-router';
import { useLibraryStats } from '@/hooks/use-library-stats';
import { useFavoriteStats } from '@/hooks/use-favorite-stats';
import { resolveStat } from '@/helpers/stat-catalog';

// Home strip: only the stats the user pinned on /stats (max 4). Nothing pinned => renders nothing.
export const StatsPanel = () => {
    const stats = useLibraryStats();
    const { favorites } = useFavoriteStats();

    const tiles = stats.titles === 0 ? [] : favorites.map(key => resolveStat(key, stats)).filter(Boolean);
    if (tiles.length === 0) return null;

    return (
        <Link to='/stats' data-block='StatsStrip' aria-label='Ver estadísticas' className='mt-3 mb-2 flex divide-x divide-border overflow-hidden rounded-xl border border-border bg-card transition-colors hover:bg-muted/55 sm:gap-0'>
            {tiles.map(tile => (
                <div key={tile.key} className='flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1.5 py-2 text-center sm:items-start sm:px-4 sm:py-3 sm:text-left'>
                    <span className='font-merriweather text-lg leading-none text-brand sm:text-2xl'>{tile.value}</span>
                    <span className='max-w-full truncate text-[0.65rem] font-medium text-muted-foreground sm:text-xs sm:text-foreground'>{tile.label}</span>
                    {tile.hint && <span className='hidden text-[0.65rem] text-muted-foreground sm:block'>{tile.hint}</span>}
                </div>
            ))}
        </Link>
    );
};
