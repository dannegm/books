import { HammerIcon } from '@phosphor-icons/react';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { usePageTitle } from '@/hooks/use-page-title';

// Shared placeholder for nav destinations that land in later build steps.
export const StubPage = ({ title, description }) => {
    usePageTitle(title);

    return (
        <section data-block='StubPage' className='flex min-h-full flex-col gap-4 p-4'>
            <h1 className='font-merriweather text-2xl'>{title}</h1>
            <Empty className='border'>
                <EmptyHeader>
                    <EmptyMedia variant='icon'>
                        <HammerIcon />
                    </EmptyMedia>
                    <EmptyTitle className='font-merriweather'>Próximamente</EmptyTitle>
                    <EmptyDescription>{description}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        </section>
    );
};
