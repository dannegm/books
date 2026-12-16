import { Link, useRouter } from '@tanstack/react-router';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { useStickyOffset } from '@/hooks/use-sticky-offset';

// One row: back · [leading] · title (+ subtitle) · actions. Sticks under the app bar and bleeds to the page edges via
// --page-gutter (set by the page / page-narrow / page-wide utilities; falls back to 1rem on pages that still use p-4).
export const PageHeader = ({ title, subtitle, leading, actions, trail }) => {
    const router = useRouter();
    const stickyRef = useStickyOffset();
    // Back goes UP the hierarchy (the parent breadcrumb), not through browser history; without a trail it falls back to history.
    const parent = trail?.slice(0, -1).findLast(item => item.to);
    return (
        <>
            {trail && <Breadcrumbs trail={trail} />}
            <header ref={stickyRef} data-block='PageHeader' className='sticky top-(--app-header-h) z-30 -mx-(--page-gutter,1rem) flex min-h-12 items-center gap-2 border-b border-transparent bg-background px-(--page-gutter,1rem) py-1.5'>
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
                    <h1 className='truncate font-merriweather text-lg leading-tight font-bold'>{title}</h1>
                    {subtitle && <p className='truncate text-xs leading-tight text-muted-foreground'>{subtitle}</p>}
                </div>
                {actions && <div className='flex shrink-0 items-center gap-1.5'>{actions}</div>}
            </header>
        </>
    );
};
