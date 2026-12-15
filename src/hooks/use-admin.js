import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/providers/auth-provider';
import { myProfileQuery } from '@/queries/workspaces';

// is_super_admin gates the /admin panel; reuses the profile query already cached for the sidebar/settings.
export const useIsAdmin = () => {
    const { user, isLoading: isAuthLoading } = useAuth();
    const { data: profile, isPending } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    return { isAdmin: Boolean(profile?.is_super_admin), isLoading: isAuthLoading || (Boolean(user) && isPending) };
};
