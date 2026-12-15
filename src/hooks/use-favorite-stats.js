import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/auth-provider';
import { myProfileQuery, updateFavoriteStatsMutation } from '@/queries/workspaces';
import { MAX_FAVORITE_STATS } from '@/helpers/stat-catalog';

// The signed-in user's pinned stats (profiles.favorite_stats) + a toggle with optimistic update.
export const useFavoriteStats = () => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const { data: profile } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    const save = useMutation(updateFavoriteStatsMutation());
    const favorites = profile?.favorite_stats ?? [];

    const setFavorites = async next => {
        const queryKey = ['profile', user.id];
        const previous = queryClient.getQueryData(queryKey);
        queryClient.setQueryData(queryKey, old => (old ? { ...old, favorite_stats: next } : old));
        try {
            await save.mutateAsync({ userId: user.id, keys: next });
        } catch (error) {
            queryClient.setQueryData(queryKey, previous);
            throw error;
        }
    };

    const toggle = key => {
        if (favorites.includes(key)) return setFavorites(favorites.filter(item => item !== key));
        if (favorites.length >= MAX_FAVORITE_STATS) return null;
        return setFavorites([...favorites, key]);
    };

    return { favorites, toggle, isFull: favorites.length >= MAX_FAVORITE_STATS, ready: !!profile };
};
