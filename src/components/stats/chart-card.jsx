import { cn } from '@/helpers/utils';

// Flat panel: solid card fill + hairline border. No ring/shadow.
export const PAPER = 'bg-card border border-border';

// One anatomy for every stats card: header (title left, controls right — controls drop under the title on narrow
// screens and scroll sideways), body, optional footer line.
export const ChartCard = ({ title, action, footer, children, className, ...props }) => (
    <section data-block='ChartCard' className={cn('flex flex-col gap-3 rounded-2xl p-4', PAPER, className)} {...props}>
        <header className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3'>
            <h2 className='shrink-0 font-merriweather text-sm font-bold'>{title}</h2>
            {action && <div className='min-w-0 sm:max-w-[70%]'>{action}</div>}
        </header>
        <div className='flex min-w-0 flex-1 flex-col gap-3'>{children}</div>
        {footer && <footer className='border-t border-border pt-2 text-xs text-muted-foreground'>{footer}</footer>}
    </section>
);

export const EmptyChart = ({ children = 'Sin datos todavía' }) => (
    <div className='flex min-h-16 flex-1 items-center justify-center rounded-xl border border-dashed border-border px-3 text-center text-xs text-muted-foreground'>{children}</div>
);
