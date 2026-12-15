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
        <Link to='/stats' data-block='StatsStrip' aria-label='Ver estadísticas' className='-mx-4 flex gap-2 overflow-x-auto px-4 pt-3 pb-1 [scrollbar-width:none]'>
            {tiles.map(tile => (
                <div key={tile.key} className='flex min-w-24 flex-1 shrink-0 flex-col gap-0.5 rounded-2xl bg-muted/25 px-3 py-2 transition-colors hover:bg-muted/55'>
                    <span className='font-merriweather text-xl leading-none text-brand'>{tile.value}</span>
                    <span className='truncate text-xs font-medium'>{tile.label}</span>
                    {tile.hint && <span className='text-[0.65rem] text-muted-foreground'>{tile.hint}</span>}
                </div>
            ))}
        </Link>
    );
};
