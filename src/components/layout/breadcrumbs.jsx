import { Fragment } from 'react';
import { Link } from '@tanstack/react-router';
import { CaretRightIcon } from '@phosphor-icons/react';
import { cn } from '@/helpers/utils';

// Where you are: Stands › Librero › … › current page (no root crumb; the sidebar / bottom nav is the root). `trail` items: { label, to?, params?, search? }; the last one is the
// current page (never a link). Items without `to` render as plain text.
export const Breadcrumbs = ({ trail, className }) =>
    trail.length < 2 ? null : (
    <nav data-block='Breadcrumbs' aria-label='Ruta' className={cn('pt-2.5 pb-1', className)}>
        <ol className='no-scrollbar flex items-center gap-1 overflow-x-auto py-0.5 text-xs whitespace-nowrap text-muted-foreground'>
            {trail.map((item, index) => {
                const last = index === trail.length - 1;
                return (
                    <Fragment key={index}>
                        {index > 0 && (
                            <li aria-hidden className='[&>svg]:size-3'>
                                <CaretRightIcon />
                            </li>
                        )}
                        <li className='shrink-0'>
                            {last || !item.to ? (
                                <span aria-current={last ? 'page' : undefined} className='block max-w-56 truncate px-1 font-medium text-foreground/80'>
                                    {item.label}
                                </span>
                            ) : (
                                <Link to={item.to} params={item.params} search={item.search} className='rounded-md px-1 py-0.5 transition-colors hover:bg-brand/10 hover:text-brand'>
                                    {item.label}
                                </Link>
                            )}
                        </li>
                    </Fragment>
                );
            })}
        </ol>
    </nav>
);

// Shared crumbs.
export const homeTab = (label, view) => ({ label, to: '/', search: { view } });
