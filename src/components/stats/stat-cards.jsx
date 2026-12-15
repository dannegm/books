import { useState } from 'react';
import { StarIcon } from '@phosphor-icons/react';
import { ChartCard, EmptyChart } from '@/components/stats/chart-card';
import { ScrollTabs } from '@/components/stats/scroll-tabs';
import { DonutChart } from '@/components/stats/donut-chart';
import { BarList } from '@/components/stats/bar-list';
import { ColumnChart } from '@/components/stats/column-chart';
import { ShelfChart } from '@/components/stats/shelf-chart';
import { SeriesProgress } from '@/components/stats/series-progress';
import { BookList } from '@/components/stats/book-list';
import { MONEY, d, foldRows, monthLabel, n, percent } from '@/components/stats/format';
import { PALETTE } from '@/components/stats/palette';

const Average = ({ label, value }) => (
    <div className='flex flex-1 flex-col rounded-xl border border-border px-3 py-2'>
        <span className='text-[0.7rem] text-muted-foreground'>{label}</span>
        <span className='inline-flex items-center gap-1 font-merriweather text-lg text-brand [&>svg]:size-4'>
            {d(value)} {value != null && <StarIcon weight='fill' />}
        </span>
    </div>
);

export const ReadingCard = ({ stats: s }) => {
    const r = s.reading;
    const rows = [
        { label: 'Leídos', value: r.read, color: PALETTE[2] },
        { label: 'Leyendo', value: r.reading, color: PALETTE[0] },
        { label: 'Quiero leer', value: r.want, color: PALETTE[1] },
        { label: 'Abandonados', value: r.dnf, color: PALETTE[4] },
        { label: 'Sin marcar', value: r.unmarked, color: 'oklch(0.62 0.02 70)' },
    ];
    return (
        <ChartCard title='Lectura'>
            <DonutChart rows={rows} centerLabel='libros' />
            {r.ratedCount > 0 && (
                <>
                    <BarList rows={r.ratingDistribution.map(([stars, value]) => [`${'★'.repeat(stars)}`, value])} limit={5} />
                    <div className='flex gap-2'>
                        <Average label='Promedio' value={r.average} />
                        <Average label='Traducciones' value={r.translationAverage} />
                        <Average label='Ediciones' value={r.editionAverage} />
                    </div>
                </>
            )}
        </ChartCard>
    );
};

export const CompositionCard = ({ stats: s }) => {
    const [dimension, setDimension] = useState('formats');
    const dimensions = {
        formats: ['Formato', s.formats],
        languages: ['Idioma', s.languages],
        originalLanguages: ['Original', s.originalLanguages],
        conditions: ['Estado', s.conditions],
        sizes: ['Tamaño', s.sizes],
        traitsTally: ['Rasgos', s.traitsTally],
    };
    const [, rows] = dimensions[dimension];
    return (
        <ChartCard title='Composición' action={<ScrollTabs value={dimension} onValueChange={setDimension} options={Object.entries(dimensions).map(([value, [label]]) => ({ value, label }))} />}>
            <DonutChart key={dimension} rows={foldRows(rows)} centerLabel='ejemplares' />
        </ChartCard>
    );
};

export const RankingCard = ({ stats: s }) => {
    const [dimension, setDimension] = useState('authors');
    const dimensions = {
        authors: ['Autores', s.authorRows, 'Aún no registras autores'],
        publishers: ['Editoriales', s.publisherRows, 'Aún no registras editoriales'],
        translators: ['Traductores', s.translatorRows, 'Aún no registras traductores'],
        tags: ['Etiquetas', s.tagRows, 'Aún no usas etiquetas'],
    };
    const [, rows, empty] = dimensions[dimension];
    return (
        <ChartCard title='Lo más frecuente' action={<ScrollTabs value={dimension} onValueChange={setDimension} options={Object.entries(dimensions).map(([value, [label]]) => ({ value, label }))} />}>
            <BarList key={dimension} rows={rows} limit={8} empty={empty} />
        </ChartCard>
    );
};

const fillYears = rows => {
    if (rows.length < 2 || rows.at(-1)[0] - rows[0][0] > 150) return rows.map(([year, value]) => [String(year), value]);
    const map = new Map(rows);
    return Array.from({ length: rows.at(-1)[0] - rows[0][0] + 1 }, (_, index) => [String(rows[0][0] + index), map.get(rows[0][0] + index) ?? 0]);
};

export const TimelineCard = ({ stats: s }) => {
    const [dimension, setDimension] = useState('decade');
    const every = step => (_, index) => index % step === 0;
    const published = fillYears(s.byPublishedYear);
    const dimensions = {
        decade: { label: 'Década', rows: s.byDecade, empty: 'Registra el año de publicación', title: label => label },
        published: { label: 'Año de edición', rows: published, empty: 'Registra el año de publicación', tick: every(published.length > 40 ? 10 : 5) },
        month: { label: 'Adquisición', rows: s.byMonth.map(([key, value]) => [monthLabel(key, true), value]), empty: 'Registra la fecha de adquisición', tick: every(3) },
        acquired: { label: 'Por año', rows: s.byYear.map(([year, value]) => [String(year), value]), empty: 'Registra la fecha de adquisición' },
        finished: { label: 'Terminados', rows: s.reading.finishedByYear.map(([year, value]) => [String(year), value]), empty: 'Registra la fecha de fin al marcar un libro como leído' },
    };
    const current = dimensions[dimension];
    return (
        <ChartCard title='Línea de tiempo' action={<ScrollTabs value={dimension} onValueChange={setDimension} options={Object.entries(dimensions).map(([value, { label }]) => ({ value, label }))} />}>
            <ColumnChart key={dimension} rows={current.rows} empty={current.empty} tick={current.tick} unit={dimension === 'finished' ? 'terminados' : 'libros'} />
        </ChartCard>
    );
};

export const LocationCard = ({ stats: s }) =>
    s.standRows.length === 0 && !s.location.unplaced ? null : (
        <ChartCard title='Libreros'>
            <ShelfChart standRows={s.standRows} unplaced={s.location.unplaced} />
        </ChartCard>
    );

export const SeriesCard = ({ stats: s }) =>
    s.seriesProgress.length === 0 ? null : (
        <ChartCard title='Series'>
            <SeriesProgress rows={s.seriesProgress} completeCount={s.completeSeries.length} />
        </ChartCard>
    );

export const QualityCard = ({ stats: s }) => (
    <ChartCard title='Datos por completar'>
        <BarList rows={s.quality.map(row => ({ label: row.label, value: row.books.length, note: `${percent(row.books.length, s.titles)} % de tus libros` })).sort((a, b) => b.value - a.value)} limit={5} />
    </ChartCard>
);

export const ExtremesCard = ({ stats: s }) => {
    const [dimension, setDimension] = useState('longest');
    const pages = book => `${n(book.pages)} págs.`;
    const year = book => book.published_year;
    const dimensions = {
        longest: { label: 'Más largos', books: s.pages.longest, detail: pages },
        shortest: { label: 'Más cortos', books: s.pages.shortest, detail: pages },
        oldest: { label: 'Más antiguos', books: s.years.oldest, detail: year },
        newest: { label: 'Más recientes', books: s.years.newest, detail: year },
        priciest: { label: 'Más caros', books: s.money.priciest, detail: book => MONEY.format(Number(book.purchase_price)) },
        topRated: { label: '5 estrellas', books: s.reading.topRated, detail: book => book.authors?.[0] ?? '' },
    };
    const current = dimensions[dimension];
    return (
        <ChartCard title='Récords' action={<ScrollTabs value={dimension} onValueChange={setDimension} options={Object.entries(dimensions).map(([value, { label }]) => ({ value, label }))} />}>
            <BookList books={current.books} detail={current.detail} empty='Sin datos todavía' />
        </ChartCard>
    );
};

export const MoneyCard = ({ stats: s }) =>
    s.money.total ? (
        <ChartCard title='Valor de compra'>
            <DonutChart rows={foldRows(s.money.valueByFormat)} centerLabel='total' format={value => MONEY.format(value)} />
        </ChartCard>
    ) : null;

export const RepeatedCard = ({ stats: s }) =>
    s.repeated.length > 0 ? (
        <ChartCard title='Repetidos'>
            <BookList books={s.repeated.slice(0, 8).map(group => group.books[0])} detail={book => `×${s.repeated.find(group => group.books[0].id === book.id).copies}`} empty='' />
        </ChartCard>
    ) : null;

export const StatusCard = ({ stats: s }) => {
    const rows = [
        ['En deseos', s.wishlist],
        ['Prestados', s.lent],
        ['Vendidos', s.sold],
        ['Perdidos', s.lost],
    ];
    if (rows.every(row => row[1] === 0)) return null;
    return (
        <ChartCard title='Otros estados'>
            <div className='grid grid-cols-2 gap-2'>
                {rows.map(([label, value]) => (
                    <div key={label} className='flex flex-col rounded-xl border border-border px-3 py-2'>
                        <span className='font-merriweather text-xl tabular-nums'>{n(value)}</span>
                        <span className='text-xs text-muted-foreground'>{label}</span>
                    </div>
                ))}
            </div>
        </ChartCard>
    );
};

export { EmptyChart };
