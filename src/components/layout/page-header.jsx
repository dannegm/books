import { useRouter } from '@tanstack/react-router';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';

export const PageHeader = ({ title, subtitle, leading, actions }) => {
    const router = useRouter();
    return (
        <header data-block='PageHeader' className='sticky top-(--app-header-h) z-20 -mx-4 flex items-center gap-3 bg-background/95 px-4 py-3 backdrop-blur'>
            <Button variant='ghost' size='icon' aria-label='Volver' onClick={() => router.history.back()}>
                <ArrowLeftIcon />
            </Button>
            {leading}
            <div className='min-w-0 flex-1'>
                <h1 className='truncate font-merriweather text-lg leading-tight'>{title}</h1>
                {subtitle && <p className='truncate text-xs text-muted-foreground'>{subtitle}</p>}
            </div>
            {actions}
        </header>
    );
};
