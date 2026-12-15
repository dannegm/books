import { Link } from '@tanstack/react-router';
import { EmptyChart } from '@/components/stats/chart-card';

// Compact ranked list of books linking to their detail page.
export const BookList = ({ books, detail, empty }) =>
    books.length === 0 ? (
        <EmptyChart>{empty}</EmptyChart>
    ) : (
        <ol data-block='BookList' className='flex flex-col'>
            {books.map((book, index) => (
                <li key={book.id} className='border-b border-border/60 last:border-0'>
                    <Link to='/book/$id' params={{ id: book.id }} className='flex min-h-11 items-center gap-3 rounded-lg px-1.5 text-sm transition-colors hover:bg-brand/5'>
                        <span className='w-4 shrink-0 text-center font-merriweather text-xs text-muted-foreground'>{index + 1}</span>
                        <span className='min-w-0 flex-1 truncate'>{book.title}</span>
                        <span className='shrink-0 font-merriweather text-xs tabular-nums text-muted-foreground'>{detail(book)}</span>
                    </Link>
                </li>
            ))}
        </ol>
    );
