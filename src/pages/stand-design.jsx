import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { HOME_CRUMB, homeTab } from '@/components/layout/breadcrumbs';
import { PageHeader } from '@/components/layout/page-header';
import { StandDesigner } from '@/components/stands/stand-designer';
import { useLibraryData } from '@/providers/library-provider';
import { usePageTitle } from '@/hooks/use-page-title';

// Stand design as its own page (/stand/$id/design): presets, wall, furniture material, back, floor and extras.
export const StandDesignPage = () => {
    const { id } = useParams({ strict: false });
    const navigate = useNavigate();
    const { standsById, isLoading } = useLibraryData();
    const stand = standsById.get(id);
    usePageTitle(stand ? `Diseñar ${stand.name}` : undefined);

    if (!stand) {
        return (
            <div className='mx-auto max-w-3xl px-4'>
                <PageHeader title={isLoading ? 'Cargando…' : 'Librero no encontrado'} />
            </div>
        );
    }

    const backToStand = () => navigate({ to: '/stand/$id', params: { id } });

    return (
        <div data-block='StandDesignPage' className='mx-auto flex max-w-5xl flex-col gap-3 px-4 pb-10'>
            <PageHeader
                trail={[HOME_CRUMB, homeTab('Stands', 'stands'), { label: stand.name, to: '/stand/$id', params: { id } }, { label: 'Diseño' }]}
                title={`Diseñar · ${stand.name}`}
                subtitle='Los cambios se ven en la vista previa; se aplican al guardar'
            />
            <StandDesigner key={stand.id} stand={stand} onDone={backToStand} onCancel={backToStand} />
        </div>
    );
};
