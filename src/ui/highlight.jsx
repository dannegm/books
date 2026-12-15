import { findMatchRanges } from '@/helpers/highlight';
import { cn } from '@/helpers/utils';

// Wraps the parts of `text` matching `query` (accent/case-insensitive, typo tolerant) in <mark>.
export const Highlight = ({ text, query, className }) => {
    const value = text ?? '';
    const ranges = query ? findMatchRanges(value, query) : [];
    if (ranges.length === 0) return <>{value}</>;

    const parts = [];
    let cursor = 0;
    ranges.forEach((range, index) => {
        if (range.start > cursor) parts.push(value.slice(cursor, range.start));
        parts.push(
            <mark key={index} className={cn('rounded-xs bg-brand/20 text-inherit', { 'bg-brand/10': !range.exact }, className)}>
                {value.slice(range.start, range.end)}
            </mark>,
        );
        cursor = range.end;
    });
    if (cursor < value.length) parts.push(value.slice(cursor));
    return <>{parts}</>;
};
