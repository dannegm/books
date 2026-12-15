import { Breadcrumbs, HOME_CRUMB } from '@/components/layout/breadcrumbs';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { PushPinIcon, StarIcon } from '@phosphor-icons/react';
import { usePageTitle } from '@/hooks/use-page-title';
import { useLibraryStats } from '@/hooks/use-library-stats';
import { useFavoriteStats } from '@/hooks/use-favorite-stats';
import { listPinnableStats, MAX_FAVORITE_STATS } from '@/helpers/stat-catalog';
import { cn } from '@/helpers/utils';

const NUMBER = new Intl.NumberFormat('es-MX');
const DECIMAL = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
const MONEY = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const n = value => NUMBER.format(value ?? 0);
const d = value => (value == null ? '—' : DECIMAL.format(value));

const Section = ({ title, children, className }) => (
    <section className={cn('flex flex-col gap-3 rounded-2xl bg-muted/25 p-4', className)}>
        <h2 className='font-merriweather text-sm text-brand'>{title}</h2>
        {children}
    </section>
);

const Tile = ({ label, value, hint }) => (
    <div className='flex flex-col gap-0.5 rounded-2xl bg-muted/25 p-3'>
        <span className='font-merriweather text-2xl leading-none text-brand'>{value}</span>
        <span className='text-xs font-medium'>{label}</span>
        {hint && <span className='text-[0.7rem] text-muted-foreground'>{hint}</span>}
    </div>
);

const Tiles = ({ children }) => <div className='grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4'>{children}</div>;

// Horizontal bars from [label, value] pairs.
const Bars = ({ rows, limit = 8, format = n, empty = 'Sin datos todavía.' }) => {
    const shown = rows.slice(0, limit);
    if (shown.length === 0) return <p className='text-sm text-muted-foreground'>{empty}</p>;
    const max = Math.max(...shown.map(row => row[1]), 1);
    return (
        <div className='flex flex-col gap-1.5'>
            {shown.map(([label, value]) => (
                <div key={label} className='flex items-center gap-3 text-sm'>
                    <span className='w-32 shrink-0 truncate sm:w-44'>{label}</span>
                    <div className='h-2 flex-1 overflow-hidden rounded-full bg-muted'>
                        <div className='h-full w-(--bar) rounded-full bg-brand' style={{ '--bar': `${(value / max) * 100}%` }} />
                    </div>
                    <span className='w-16 shrink-0 text-right font-merriweather text-xs tabular-nums'>{format(value)}</span>
                </div>
            ))}
            {rows.length > limit && <p className='text-xs text-muted-foreground'>y {rows.length - limit} más</p>}
        </div>
    );
};

// Vertical columns for a timeline of [label, value].
const Columns = ({ rows, empty = 'Sin datos todavía.' }) => {
    if (rows.length === 0) return <p className='text-sm text-muted-foreground'>{empty}</p>;
    const max = Math.max(...rows.map(row => row[1]), 1);
    return (
        <div className='flex h-36 items-end gap-1.5 overflow-x-auto pb-1'>
            {rows.map(([label, value]) => (
                <div key={label} className='flex h-full min-w-8 flex-1 flex-col items-center justify-end gap-1'>
                    <span className='text-[0.65rem] tabular-nums text-muted-foreground'>{n(value)}</span>
                    <div className='min-h-1 w-full max-w-10 rounded-t-md bg-brand/80 h-(--col)' style={{ '--col': `${(value / max) * 80}%` }} />
                    <span className='text-[0.65rem]'>{label}</span>
                </div>
            ))}
        </div>
    );
};

const BookList = ({ books, detail }) =>
    books.length === 0 ? (
        <p className='text-sm text-muted-foreground'>Sin datos todavía.</p>
    ) : (
        <ol className='flex flex-col'>
            {books.map(book => (
                <li key={book.id} className='border-b border-border/60 last:border-0'>
                    <Link to='/book/$id' params={{ id: book.id }} className='flex items-center justify-between gap-3 py-1.5 text-sm hover:text-brand'>
                        <span className='truncate'>{book.title}</span>
                        <span className='shrink-0 text-xs text-muted-foreground'>{detail(book)}</span>
                    </Link>
                </li>
            ))}
        </ol>
    );

const Stars = ({ value }) => (
    <span className='inline-flex items-center gap-1 font-merriweather text-2xl text-brand [&>svg]:size-5'>
        {value == null ? '—' : DECIMAL.format(value)} <StarIcon weight='fill' />
    </span>
);

const FavoritesPicker = ({ stats }) => {
    const { favorites, toggle, isFull, ready } = useFavoriteStats();
    const options = listPinnableStats(stats);

    const handleToggle = async key => {
        try {
            await toggle(key);
        } catch {
            toast.error('No se pudo guardar tu selección.');
        }
    };

    return (
        <Section title={`Favoritas para el inicio (${favorites.length}/${MAX_FAVORITE_STATS})`}>
            <p className='text-xs text-muted-foreground'>Elige hasta {MAX_FAVORITE_STATS} estadísticas para verlas arriba en la página principal. Es solo tuyo. Si no eliges ninguna, el inicio no muestra nada.</p>
            <div className='flex flex-wrap gap-1.5'>
                {options.map(option => {
                    const active = favorites.includes(option.key);
                    return (
                        <button
                            key={option.key}
                            type='button'
                            disabled={!ready || (isFull && !active)}
                            aria-pressed={active}
                            onClick={() => handleToggle(option.key)}
                            className={cn('flex items-center gap-1 rounded-full border border-border/60 px-2.5 py-1 text-xs transition-colors disabled:opacity-40 [&>svg]:size-3', {
                                'border-brand bg-brand text-background': active,
                                'hover:bg-brand/10': !active,
                            })}
                        >
                            {active && <PushPinIcon weight='fill' />}
                            {option.label}
                        </button>
                    );
                })}
            </div>
        </Section>
    );
};

export const StatsPage = () => {
    usePageTitle('Estadísticas');
    const s = useLibraryStats();
    const r = s.reading;

    if (s.titles === 0) {
        return (
            <div data-block='StatsPage' className='mx-auto max-w-3xl p-4'>
                <h1 className='font-merriweather text-xl'>Estadísticas</h1>
                <p className='py-16 text-center text-sm text-muted-foreground'>Agrega algunos libros para ver tus estadísticas.</p>
            </div>
        );
    }

    return (
        <div data-block='StatsPage' className='mx-auto flex w-full max-w-4xl flex-col gap-4 p-4'>
            <Breadcrumbs trail={[HOME_CRUMB, { label: 'Estadísticas' }]} />
            <h1 className='font-merriweather text-xl'>Estadísticas</h1>

            <Tiles>
                <Tile label='Libros' value={n(s.titles)} hint={`${n(s.copies)} ejemplares`} />
                <Tile label='Autores' value={n(s.authorCount)} hint={`${n(s.singletons)} con un solo libro`} />
                <Tile label='Series' value={n(s.seriesCount)} hint={`${n(s.completeSeries.length)} completas`} />
                <Tile label='Repetidos' value={n(s.repeated.length)} hint={`${n(s.extraCopies)} copias de más`} />
                <Tile label='Editoriales' value={n(s.publisherCount)} />
                <Tile label='Traductores' value={n(s.translatorCount)} />
                <Tile label='Etiquetas' value={n(s.tagCount)} />
                <Tile label='Datos completos' value={`${Math.round(s.completeness * 100)} %`} hint='autor, ISBN, portada, editorial…' />
            </Tiles>

            <FavoritesPicker stats={s} />

            <Section title='Por formato'>
                <Bars rows={s.formats} limit={12} />
                <p className='text-xs text-muted-foreground'>Salen del campo «Formato» de cada libro (Cómic, Manga, Novela…). Se cuentan ejemplares.</p>
            </Section>

            <div className='grid gap-4 md:grid-cols-2'>
                <Section title='Por idioma'>
                    <Bars rows={s.languages} />
                </Section>
                <Section title='Idioma original'>
                    <Bars rows={s.originalLanguages} empty='Aún no registras el idioma original.' />
                </Section>
                <Section title='Estado físico'>
                    <Bars rows={s.conditions} />
                </Section>
                <Section title='Tamaño'>
                    <Bars rows={s.sizes} />
                </Section>
            </div>

            <Section title='Autores'>
                <Bars rows={s.authorsTally} limit={10} />
            </Section>

            <div className='grid gap-4 md:grid-cols-2'>
                <Section title='Editoriales'>
                    <Bars rows={s.publishersTally} />
                </Section>
                <Section title='Traductores'>
                    <Bars rows={s.translatorsTally} empty='Aún no registras traductores.' />
                </Section>
            </div>

            <Section title='Series'>
                <Tiles>
                    <Tile label='Series' value={n(s.seriesRows.length)} />
                    <Tile label='Completas' value={n(s.completeSeries.length)} hint='según el total de tomos' />
                    <Tile label='Incompletas' value={n(s.incompleteSeries.length)} />
                    <Tile label='Tomos que faltan' value={n(s.incompleteSeries.reduce((sum, row) => sum + row.missing, 0))} />
                </Tiles>
                {s.incompleteSeries.length > 0 && (
                    <>
                        <h3 className='text-xs font-medium text-muted-foreground'>Más tomos por completar</h3>
                        <Bars rows={s.incompleteSeries.map(row => [`${row.name} (${row.owned}/${row.total})`, row.missing])} limit={8} format={value => `faltan ${value}`} />
                    </>
                )}
                {s.seriesRows.some(row => !row.total) && <p className='text-xs text-muted-foreground'>Pon el «total de tomos» en la página de cada serie para ver cuánto te falta.</p>}
            </Section>

            <Section title='Lectura (solo tuya)'>
                <Tiles>
                    <Tile label='Leídos' value={n(r.read)} hint={`${Math.round((r.read / s.titles) * 100)} % de tu biblioteca`} />
                    <Tile label='Leyendo' value={n(r.reading)} />
                    <Tile label='Quiero leer' value={n(r.want)} />
                    <Tile label='Abandonados' value={n(r.dnf)} />
                    <Tile label='Sin marcar' value={n(r.unmarked)} />
                    <Tile label='Páginas leídas' value={n(r.pagesRead)} />
                    <Tile label='Días por libro' value={d(r.avgDays)} hint='con fechas de inicio y fin' />
                    <Tile label='Por leer' value={n(r.tbr)} />
                </Tiles>
                <div className='grid gap-4 md:grid-cols-2'>
                    <div className='flex flex-col gap-2'>
                        <h3 className='text-xs font-medium text-muted-foreground'>Calificaciones ({n(r.ratedCount)})</h3>
                        <Bars rows={r.ratingDistribution.map(([stars, value]) => [`${'★'.repeat(stars)}`, value])} limit={5} />
                        <div className='flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground'>
                            <span className='flex flex-col'>Promedio <Stars value={r.average} /></span>
                            <span className='flex flex-col'>Traducciones <Stars value={r.translationAverage} /></span>
                            <span className='flex flex-col'>Ediciones <Stars value={r.editionAverage} /></span>
                        </div>
                    </div>
                    <div className='flex flex-col gap-2'>
                        <h3 className='text-xs font-medium text-muted-foreground'>Terminados por año</h3>
                        <Columns rows={r.finishedByYear} empty='Registra la fecha de fin al marcar un libro como leído.' />
                    </div>
                </div>
                {r.topRated.length > 0 && (
                    <div className='flex flex-col gap-1'>
                        <h3 className='text-xs font-medium text-muted-foreground'>Con 5 estrellas</h3>
                        <BookList books={r.topRated} detail={book => book.authors?.[0] ?? ''} />
                    </div>
                )}
            </Section>

            <div className='grid gap-4 md:grid-cols-2'>
                <Section title='Adquiridos por año'>
                    <Columns rows={s.byYear} empty='Registra la fecha de adquisición para ver esto.' />
                    <p className='text-xs text-muted-foreground'>{n(s.newThisYear)} este año.</p>
                </Section>
                <Section title='Publicados por década'>
                    <Columns rows={s.byDecade} empty='Registra el año de publicación para ver esto.' />
                </Section>
            </div>

            <Section title='Ubicación'>
                <Tiles>
                    <Tile label='Libreros' value={n(s.location.stands)} />
                    <Tile label='Repisas' value={n(s.location.shelves)} />
                    <Tile label='Ubicados' value={n(s.location.placed)} />
                    <Tile label='Sin ubicar' value={n(s.location.unplaced)} />
                </Tiles>
                <h3 className='text-xs font-medium text-muted-foreground'>Por librero</h3>
                <Bars rows={s.location.byStand} />
                <h3 className='text-xs font-medium text-muted-foreground'>Repisas más llenas</h3>
                <Bars rows={s.location.shelfLoad.map(row => [`${row.stand?.name ?? ''} · ${row.shelf.name ?? 'Repisa'}`, row.count])} limit={6} />
            </Section>

            <Section title='Páginas'>
                <Tiles>
                    <Tile label='Páginas totales' value={n(s.pages.total)} hint='todos los ejemplares' />
                    <Tile label='Promedio por libro' value={d(s.pages.average)} />
                </Tiles>
                <div className='grid gap-4 md:grid-cols-2'>
                    <div>
                        <h3 className='text-xs font-medium text-muted-foreground'>Más largos</h3>
                        <BookList books={s.pages.longest} detail={book => `${n(book.pages)} págs.`} />
                    </div>
                    <div>
                        <h3 className='text-xs font-medium text-muted-foreground'>Más cortos</h3>
                        <BookList books={s.pages.shortest} detail={book => `${n(book.pages)} págs.`} />
                    </div>
                    <div>
                        <h3 className='text-xs font-medium text-muted-foreground'>Más antiguos</h3>
                        <BookList books={s.years.oldest} detail={book => book.published_year} />
                    </div>
                    <div>
                        <h3 className='text-xs font-medium text-muted-foreground'>Más recientes</h3>
                        <BookList books={s.years.newest} detail={book => book.published_year} />
                    </div>
                </div>
            </Section>

            <Section title='Dinero'>
                <Tiles>
                    <Tile label='Valor de compra' value={s.money.total ? MONEY.format(s.money.total) : '—'} hint={`${n(s.money.pricedCount)} libros con precio`} />
                    <Tile label='Precio promedio' value={s.money.average ? MONEY.format(s.money.average) : '—'} />
                </Tiles>
                <h3 className='text-xs font-medium text-muted-foreground'>Por formato</h3>
                <Bars rows={s.money.valueByFormat} format={value => MONEY.format(value)} empty='Registra el precio de compra para ver esto.' />
                <h3 className='text-xs font-medium text-muted-foreground'>Más caros</h3>
                <BookList books={s.money.priciest} detail={book => MONEY.format(Number(book.purchase_price))} />
            </Section>

            <Section title='Etiquetas'>
                <Bars rows={s.tagsTally} limit={12} empty='Aún no usas etiquetas.' />
            </Section>

            <Section title='Repetidos'>
                {s.repeated.length === 0 ? (
                    <p className='text-sm text-muted-foreground'>No tienes libros repetidos.</p>
                ) : (
                    <BookList books={s.repeated.slice(0, 15).map(group => group.books[0])} detail={book => `×${s.repeated.find(group => group.books[0].id === book.id).copies}`} />
                )}
            </Section>

            <Section title='Qué te falta completar'>
                <Bars rows={s.quality.map(row => [row.label, row.books.length])} limit={10} />
                <p className='text-xs text-muted-foreground'>Cuenta libros a los que les falta ese dato (la portada con IA es solo informativa).</p>
            </Section>

            <Section title='Otros estados'>
                <Tiles>
                    <Tile label='En deseos' value={n(s.wishlist)} />
                    <Tile label='Prestados' value={n(s.lent)} />
                    <Tile label='Vendidos' value={n(s.sold)} />
                    <Tile label='Perdidos' value={n(s.lost)} />
                </Tiles>
            </Section>
        </div>
    );
};
