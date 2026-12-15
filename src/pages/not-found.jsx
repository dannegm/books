import { Link } from '@tanstack/react-router';
import { Button } from '@/ui/button';

export const NotFoundPage = () => (
    <main data-block='NotFoundPage' className='flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center'>
        <h1 className='font-merriweather text-5xl text-brand'>404</h1>
        <p className='text-muted-foreground'>Esta página no está en el librero.</p>
        <Button render={<Link to='/' />} nativeButton={false}>
            Ir a la estantería
        </Button>
    </main>
);
