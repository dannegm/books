import { Fragment } from 'react';
import { Link } from '@tanstack/react-router';
import { CaretRightIcon } from '@phosphor-icons/react';
import { cn } from '@/helpers/utils';

// Where you are: Stands › Librero › … › current page (no root crumb; the sidebar / bottom nav is the root). `trail` items: { label, to?, params?, search? }; the last one is the
// current page (never a link). Items without `to` render as plain text.
export const Breadcrumbs = ({ trail, className }) =>
    trail.length < 2 ? null : (
    <nav data-block='Breadcrumbs' aria-label='Ruta' className={cn('pt-2', className)}>
        <ol className='flex flex-wrap items-center gap-1 text-xs text-muted-foreground'>
            {trail.map((item, index) => {
                const last = index === trail.length - 1;
                return (
                    <Fragment key={index}>
                        {index > 0 && (
                            <li aria-hidden className='[&>svg]:size-3'>
                                <CaretRightIcon />
                            </li>
                        )}
                        <li className='min-w-0'>
                            {last || !item.to ? (
                                <span aria-current={last ? 'page' : undefined} className='block max-w-[14rem] truncate text-foreground/80'>
                                    {item.label}
                                </span>
                            ) : (
                                <Link to={item.to} params={item.params} search={item.search} className='rounded transition-colors hover:text-brand hover:underline'>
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
