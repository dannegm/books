import { useMemo, useRef } from 'react';
import { BookItem } from '@/components/books/book-item';
import { AuthorCard, SerieRow, TagCard } from '@/components/library/group-cards';
import { VirtualRows } from '@/components/library/virtual-rows';
import { IndexRail } from '@/ui/index-rail';
import { useElementWidth } from '@/hooks/use-element-width';
import { getSpineWidth } from '@/helpers/spine';
import {
    ALPHABET,
    authorSurname,
    chunk,
    groupAuthors,
    groupByLetter,
    groupSeries,
    groupTags,
    letterOf,
    packRows,
    sortBooksByTitle,
    titleSortKey,
} from '@/helpers/library';
import { normalizeText } from '@/helpers/strings';

const RAIL_ITEMS = ALPHABET.map(letter => ({ value: letter, label: letter }));

const getCoverColumns = width => {
    if (width < 560) return 3;
    if (width < 720) return 4;
    if (width < 1000) return 6;
    return 8;
};

const getCardColumns = width => (width < 520 ? 2 : width < 800 ? 3 : 4);

const withLetters = (groups, makeRows) => {
    const rows = [];
    const letterIndex = new Map();
    groups.forEach(({ letter, items }) => {
        letterIndex.set(letter, rows.length);
        rows.push({ type: 'letter', letter });
        rows.push(...makeRows(items));
    });
    return { rows, letterIndex };
};

const buildBookRows = ({ books, mode, width, letters }) => {
    const makeRows = items => {
        if (mode === 'list') return items.map(book => ({ type: 'list', book }));
        if (mode === 'spine') return packRows(items, book => getSpineWidth(book.pages), width).map(row => ({ type: 'spines', items: row }));
        return chunk(items, getCoverColumns(width)).map(row => ({ type: 'covers', items: row, cols: getCoverColumns(width) }));
    };
    if (!letters) return { rows: makeRows(books), letterIndex: new Map() };
    return withLetters(groupByLetter(sortBooksByTitle(books), book => titleSortKey(book.title)), makeRows);
};

const LOOSE = { series: 'Sin serie', tags: 'Sin etiquetas' };

const buildGroupRows = ({ view, books, tags, width }) => {
    const cols = getCardColumns(width);
    if (view === 'authors') {
        const authors = groupAuthors(books);
        return withLetters(groupByLetter(authors, author => authorSurname(author.name)), items =>
            chunk(items, cols).map(row => ({ type: 'authors', items: row, cols })),
        );
    }
    if (view === 'series') {
        const { series, loose } = groupSeries(books);
        const entries = loose.length > 0 ? [...series, { key: '__none', name: LOOSE.series, books: loose }] : series;
        let counter = 0;
        const groups = groupByLetter(entries, entry => (entry.key === '__none' ? '~' : titleSortKey(entry.name)));
        return withLetters(groups, items => items.map(item => ({ type: 'series', item, index: counter++ })));
    }
    const { tags: list, loose } = groupTags(books, tags);
    const entries = loose.length > 0 ? [...list, { key: '__none', name: LOOSE.tags, books: loose }] : list;
    const max = Math.max(1, ...entries.map(entry => entry.books.length));
    const groups = groupByLetter(entries, entry => (entry.key === '__none' ? '~' : entry.name));
    return withLetters(groups, items => chunk(items, cols).map(row => ({ type: 'tags', items: row, cols, max })));
};

const LetterHeader = ({ letter }) => (
    <h2 className='sticky top-(--app-header-h) z-0 flex items-center gap-3 pt-5 pb-2 font-merriweather text-lg font-bold text-brand/70 after:h-px after:flex-1 after:bg-border/70'>{letter}</h2>
);

// The scrollable body of the home tabs Libros / Autores / Series / Tags
// (Stands has its own layout). Virtualized; A–Z rail jumps between letters.
export const LibraryView = ({ view, books, matched, query, mode, tags, scrollPaddingStart }) => {
    const [$wrapper, width] = useElementWidth();
    const handleRef = useRef(null);
    const hasQuery = Boolean(query?.trim());

    const { rows, letterIndex } = useMemo(() => {
        if (width === 0) return { rows: [], letterIndex: new Map() };
        if (view === 'books') {
            const list = matched ?? books;
            return buildBookRows({ books: list, mode, width, letters: !matched });
        }
        const source = matched ? books : books;
        const result = buildGroupRows({ view, books: source, tags, width });
        if (!matched) return result;
        // keep only groups with at least one matched book (counts still use all books)
        const matchedIds = new Set(matched.map(book => book.id));
        const keep = row => {
            if (row.type === 'letter') return true;
            const items = row.items ?? [row.item];
            return items.some(item => item.books.some(book => matchedIds.has(book.id)));
        };
        const filtered = result.rows.filter(keep).map(row => (row.items ? { ...row, items: row.items.filter(item => item.books.some(book => matchedIds.has(book.id))) } : row));
        const cleaned = filtered.filter((row, index) => row.type !== 'letter' || (filtered[index + 1] && filtered[index + 1].type !== 'letter'));
        const index = new Map();
        cleaned.forEach((row, position) => row.type === 'letter' && index.set(row.letter, position));
        return { rows: cleaned, letterIndex: index };
    }, [view, books, matched, mode, width, tags]);

    const available = useMemo(() => new Set(letterIndex.keys()), [letterIndex]);
    // Tags have no A–Z rail: few, free-form names, and the vertical bar only added noise.
    const showRail = view !== 'tags' && !(view === 'books' && hasQuery) && letterIndex.size > 1;

    const handleSelect = letter => {
        const start = ALPHABET.indexOf(letter);
        const target = ALPHABET.slice(start).find(candidate => letterIndex.has(candidate)) ?? [...letterIndex.keys()].at(-1);
        if (target !== undefined) handleRef.current?.scrollToRow(letterIndex.get(target));
    };

    const renderRow = row => {
        switch (row.type) {
            case 'letter':
                return <LetterHeader letter={row.letter} />;
            case 'covers':
                return (
                    <div style={{ '--cols': `repeat(${row.cols}, minmax(0, 1fr))` }} className='grid grid-cols-(--cols) gap-3 pb-3'>
                        {row.items.map(book => (
                            <BookItem key={book.id} book={book} mode='cover' query={query} />
                        ))}
                    </div>
                );
            case 'list':
                return <BookItem book={row.book} mode='list' query={query} />;
            case 'spines':
                return (
                    <div className='flex items-end gap-1 border-b-4 border-(--wood-lo) pt-3 pb-0'>
                        {row.items.map(book => (
                            <BookItem key={book.id} book={book} mode='spine' />
                        ))}
                    </div>
                );
            case 'authors':
                return (
                    <div style={{ '--cols': `repeat(${row.cols}, minmax(0, 1fr))` }} className='grid grid-cols-(--cols) gap-3 pb-3'>
                        {row.items.map(author => (
                            <AuthorCard key={author.key} author={author} query={query} />
                        ))}
                    </div>
                );
            case 'series':
                return <SerieRow serie={row.item} index={row.index} query={query} />;
            case 'tags':
                return (
                    <div style={{ '--cols': `repeat(${row.cols}, minmax(0, 1fr))` }} className='grid grid-cols-(--cols) gap-3 pb-3'>
                        {row.items.map(tag => (
                            <TagCard key={tag.key} tag={tag} maxCount={row.max} query={query} />
                        ))}
                    </div>
                );
            default:
                return null;
        }
    };

    const getKey = (row, index) => {
        if (row.type === 'letter') return `l:${row.letter}`;
        if (row.type === 'list') return `b:${row.book.id}`;
        if (row.type === 'series') return `s:${row.item.key}`;
        return `${row.type}:${row.items[0]?.id ?? row.items[0]?.key ?? index}`;
    };

    return (
        <div ref={$wrapper} data-block='LibraryView' className={showRail ? 'pr-5' : undefined}>
            {width > 0 && (
                <VirtualRows rows={rows} renderRow={renderRow} getKey={getKey} estimateSize={view === 'books' && mode === 'cover' ? 220 : 120} scrollPaddingStart={scrollPaddingStart} handleRef={handleRef} />
            )}
            {showRail && (
                <IndexRail items={RAIL_ITEMS} available={available} onSelect={handleSelect} className='top-[calc(var(--app-header-h)+10rem)] right-0 bottom-24 lg:bottom-6' />
            )}
        </div>
    );
};

export const letterForSearch = text => letterOf(normalizeText(text));
