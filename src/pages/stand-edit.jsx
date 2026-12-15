import { Link, useParams } from '@tanstack/react-router';
import { CheckIcon, PaletteIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { homeTab } from '@/components/layout/breadcrumbs';
import { PageHeader } from '@/components/layout/page-header';
import { DisplayModeToggle } from '@/components/library/library-header';
import { StandEditor } from '@/components/stands/stand-editor';
import { useLibraryData } from '@/providers/library-provider';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';

// Visual editor as its own page (/stand/$id/edit): drag within/across shelves, add/rename/reorder repisas.
export const StandEditPage = () => {
    const { id } = useParams({ strict: false });
    const { standsById, isLoading } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const stand = standsById.get(id);
    usePageTitle(stand ? `Acomodar ${stand.name}` : undefined);

    if (!stand) {
        return (
            <div className='mx-auto max-w-3xl px-4'>
                <PageHeader title={isLoading ? 'Cargando…' : 'Librero no encontrado'} />
            </div>
        );
    }

    return (
        <div data-block='StandEditPage' className='mx-auto flex max-w-5xl flex-col gap-3 px-4 pb-10'>
            <PageHeader
                trail={[homeTab('Stands', 'stands'), { label: stand.name, to: '/stand/$id', params: { id: stand.id } }, { label: 'Acomodar' }]}
                title={`Acomodar · ${stand.name}`}
                subtitle='Arrastra o toca libros para moverlos'
                actions={
                    <>
                        <Button variant='outline' size='sm' aria-label='Diseño' render={<Link to='/stand/$id/design' params={{ id }} />} nativeButton={false}>
                            <PaletteIcon /> <span className='max-sm:sr-only'>Diseño</span>
                        </Button>
                        <Button size='sm' render={<Link to='/stand/$id' params={{ id }} />} nativeButton={false}>
                            <CheckIcon /> Listo
                        </Button>
                    </>
                }
            />
            <StandEditor stand={stand} mode={mode} toolbarEnd={<DisplayModeToggle value={mode} onChange={setMode} exclude={['list']} />} />
        </div>
    );
};
