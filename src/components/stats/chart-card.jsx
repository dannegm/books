import { Card, CardHeader, CardTitle, CardAction, CardContent } from '@/ui/card';
import { cn } from '@/helpers/utils';

// Paper-like panel: hairline ring, inner highlight and a soft layered drop shadow.
export const PAPER = 'bg-card ring-1 ring-foreground/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_1px_2px_rgb(0_0_0/0.06),0_0.75rem_1.5rem_-1rem_rgb(0_0_0/0.2)]';

export const ChartCard = ({ title, action, children, className, ...props }) => (
    <Card size='sm' data-block='ChartCard' className={cn('rounded-2xl', PAPER, className)} {...props}>
        <CardHeader>
            <CardTitle className='font-merriweather text-sm'>{title}</CardTitle>
            {action && <CardAction className='col-start-1 row-span-1 row-start-2 max-w-full justify-self-start sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:justify-self-end'>{action}</CardAction>}
        </CardHeader>
        <CardContent className='flex min-w-0 flex-1 flex-col gap-3'>{children}</CardContent>
    </Card>
);

export const EmptyChart = ({ children = 'Sin datos todavía' }) => (
    <div className='flex min-h-24 flex-1 items-center justify-center rounded-xl border border-dashed border-border/60 px-3 text-center text-xs text-muted-foreground'>{children}</div>
);
