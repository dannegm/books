import { Link, useRouter } from '@tanstack/react-router';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';

export const PageHeader = ({ title, subtitle, leading, actions, trail }) => {
    const router = useRouter();
    // Back goes UP the hierarchy (the parent breadcrumb), not through browser history; without a trail it falls back to history.
    const parent = trail?.slice(0, -1).findLast(item => item.to);
    return (
        <>
        {trail && <Breadcrumbs trail={trail} className='-mb-2' />}
        <header data-block='PageHeader' className='sticky top-(--app-header-h) z-20 -mx-4 flex items-center gap-2 bg-background/90 px-4 py-2.5 backdrop-blur-md'>
            {parent ? (
                <Button variant='ghost' size='icon-sm' aria-label={`Volver a ${parent.label}`} render={<Link to={parent.to} params={parent.params} search={parent.search} />} nativeButton={false}>
                    <ArrowLeftIcon />
                </Button>
            ) : (
                <Button variant='ghost' size='icon-sm' aria-label='Volver' onClick={() => router.history.back()}>
                    <ArrowLeftIcon />
                </Button>
            )}
            {leading}
            <div className='min-w-0 flex-1'>
                <h1 className='text-emboss truncate font-merriweather text-lg leading-tight font-bold'>{title}</h1>
                {subtitle && <p className='truncate text-xs text-muted-foreground'>{subtitle}</p>}
            </div>
            {actions}
        </header>
        </>
    );
};
