import { BooksIcon } from '@phosphor-icons/react';

// Static placeholder for crawlers/headless browsers: no queries, no auth, no
// writes by construction (see HeadlessGuard).
export const DummyView = () => (
    <div
        data-block='DummyView'
        className='flex min-h-dvh flex-col items-center justify-center gap-3 bg-background text-foreground'
    >
        <span className='flex-center size-14 rounded-2xl bg-brand/15 text-brand [&>svg]:size-8'>
            <BooksIcon weight='duotone' />
        </span>
        <h1 className='font-merriweather text-2xl'>Books</h1>
        <p className='font-noto text-sm text-muted-foreground'>Tu biblioteca personal</p>
    </div>
);
