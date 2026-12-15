import { useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { CheckIcon, PaletteIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { PageHeader } from '@/components/layout/page-header';
import { DisplayModeToggle } from '@/components/library/library-header';
import { StandEditor } from '@/components/stands/stand-editor';
import { StandDesignDialog } from '@/components/stands/stand-design-dialog';
import { useLibraryData } from '@/providers/library-provider';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';

// Visual editor as its own page (/stand/$id/edit): drag within/across shelves, add/rename/reorder repisas.
export const StandEditPage = () => {
    const { id } = useParams({ strict: false });
    const { standsById, isLoading } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const [designOpen, setDesignOpen] = useState(false);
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
                title={`Acomodar · ${stand.name}`}
                subtitle='Arrastra los libros entre repisas, o tócalos para seleccionarlos y moverlos'
                actions={
                    <>
                        <DisplayModeToggle value={mode} onChange={setMode} />
                        <Button variant='outline' size='sm' onClick={() => setDesignOpen(true)}>
                            <PaletteIcon /> Diseño
                        </Button>
                        <Button size='sm' render={<Link to='/stand/$id' params={{ id }} />} nativeButton={false}>
                            <CheckIcon /> Listo
                        </Button>
                    </>
                }
            />
            <StandEditor stand={stand} mode={mode} />
            <StandDesignDialog open={designOpen} onOpenChange={setDesignOpen} stand={stand} />
        </div>
    );
};
