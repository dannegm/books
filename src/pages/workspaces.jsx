import { Link } from '@tanstack/react-router';
import { PlusIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { PageHeader } from '@/components/layout/page-header';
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
        <section data-block='WorkspacesPage' className='mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pb-6'>
            <PageHeader
                title='Bibliotecas'
                trail={TRAIL}
                actions={
                    <Button size='sm' render={<Link to='/workspace/new' />} nativeButton={false}>
                        <PlusIcon data-icon='inline-start' />
                        Nueva
                    </Button>
                }
            />
            <WorkspacesOverview workspaces={workspaces} activeId={workspace?.id} userId={user?.id} />
        </section>
    );
};
