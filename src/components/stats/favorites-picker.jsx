import { toast } from 'sonner';
import { CaretDownIcon, PushPinIcon } from '@phosphor-icons/react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/ui/collapsible';
import { useFavoriteStats } from '@/hooks/use-favorite-stats';
import { listPinnableStats, MAX_FAVORITE_STATS, resolveStat } from '@/helpers/stat-catalog';
import { cn } from '@/helpers/utils';
import { PAPER } from '@/components/stats/chart-card';

// Pin up to MAX_FAVORITE_STATS stats to the home strip (stored per user in profiles.favorite_stats).
export const FavoritesPicker = ({ stats }) => {
    const { favorites, toggle, isFull, ready } = useFavoriteStats();
    const options = listPinnableStats(stats);

    const handleToggle = async key => {
        try {
            await toggle(key);
        } catch {
            toast.error('No se pudo guardar tu selección.');
        }
    };

    return (
        <Collapsible data-block='FavoritesPicker' className={cn('rounded-2xl', PAPER)}>
            <CollapsibleTrigger className='group/trigger flex min-h-11 w-full items-center gap-2 px-4 text-left [&>svg]:size-4'>
                <PushPinIcon weight='fill' className='text-brand' />
                <span className='font-merriweather text-sm'>Favoritas del inicio</span>
                <span className='text-xs text-muted-foreground'>
                    {favorites.length}/{MAX_FAVORITE_STATS}
                </span>
                <CaretDownIcon className='ml-auto text-muted-foreground transition-transform group-data-[panel-open]/trigger:rotate-180' />
            </CollapsibleTrigger>
            {favorites.length > 0 && (
                <div className='flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]'>
                    {favorites.map(key => resolveStat(key, stats)).filter(Boolean).map(tile => (
                        <span key={tile.key} className='flex shrink-0 items-baseline gap-1.5 rounded-full border border-border px-3 py-1 text-xs'>
                            <span className='font-merriweather text-brand'>{tile.value}</span>
                            {tile.label}
                        </span>
                    ))}
                </div>
            )}
            <CollapsibleContent>
                <div className='flex flex-wrap gap-1.5 border-t border-border/60 p-4'>
                    {options.map(option => {
                        const active = favorites.includes(option.key);
                        return (
                            <button
                                key={option.key}
                                type='button'
                                disabled={!ready || (isFull && !active)}
                                aria-pressed={active}
                                onClick={() => handleToggle(option.key)}
                                className={cn('flex min-h-9 items-center gap-1 rounded-full border border-border/60 px-3 text-xs transition-colors disabled:opacity-40 [&>svg]:size-3', {
                                    'border-brand bg-brand text-brand-foreground': active,
                                    'hover:bg-brand/10': !active,
                                })}
                            >
                                {active && <PushPinIcon weight='fill' />}
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            </CollapsibleContent>
        </Collapsible>
    );
};
