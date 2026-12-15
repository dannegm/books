import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/providers/auth-provider';
import { useSettings } from '@/hooks/use-settings';
import { myWorkspacesQuery } from '@/queries/workspaces';

// Active workspace (biblioteca): the persisted choice if it's still one of
// the user's workspaces, otherwise the first one (auto-selected when the
// user only has one). `workspace` is null while loading or when they have none.
export const useWorkspace = () => {
    const { user } = useAuth();
    const [workspaceId, setWorkspaceId] = useSettings('workspaceId', null);
    const query = useQuery(myWorkspacesQuery(user?.id, { enabled: !!user }));

    const workspaces = query.data ?? [];
    const workspace = workspaces.find(item => item.id === workspaceId) ?? workspaces[0] ?? null;

    useEffect(() => {
        if (workspace && workspace.id !== workspaceId) setWorkspaceId(workspace.id);
    }, [workspace, workspaceId, setWorkspaceId]);

    return {
        workspace,
        workspaces,
        setWorkspaceId,
        isLoading: query.isLoading,
        isError: query.isError,
        refetch: query.refetch,
    };
};
