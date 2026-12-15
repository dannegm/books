import { Link } from '@tanstack/react-router';
import { PlusIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { SettingsLayout } from '@/components/settings/settings-layout';
import { WorkspacesOverview } from '@/components/workspaces/workspaces-overview';
import { useAuth } from '@/providers/auth-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { usePageTitle } from '@/hooks/use-page-title';

const TRAIL = [{ label: 'Ajustes', to: '/settings' }, { label: 'Bibliotecas' }];

export const WorkspacesPage = () => {
    usePageTitle('Bibliotecas');
    const { user } = useAuth();
    const { workspace, workspaces } = useWorkspace();

    return (
        <SettingsLayout
            wide
            title='Bibliotecas'
            subtitle={`${workspaces.length} en total`}
            trail={TRAIL}
            actions={
                <Button size='sm' render={<Link to='/workspace/new' />} nativeButton={false}>
                    <PlusIcon data-icon='inline-start' />
                    Nueva
                </Button>
            }
        >
            <WorkspacesOverview workspaces={workspaces} activeId={workspace?.id} userId={user?.id} />
        </SettingsLayout>
    );
};
