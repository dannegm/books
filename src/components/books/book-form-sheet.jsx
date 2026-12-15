import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { nanoid } from 'nanoid';
import { CameraIcon, CaretDownIcon, CropIcon, MinusIcon, PlusIcon, TrashIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import {
    ResponsiveDialog,
    ResponsiveDialogContent,
    ResponsiveDialogDescription,
    ResponsiveDialogFooter,
    ResponsiveDialogHeader,
    ResponsiveDialogTitle,
} from '@/ui/responsive-dialog';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Textarea } from '@/ui/textarea';
import { Spinner } from '@/ui/spinner';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { BookCover } from '@/components/books/book-cover';
import { CoverExtractorDialog } from '@/components/covers/cover-extractor-dialog';
import { SHAPES, SIZE_CLASSES } from '@/helpers/book-shape';
import { getOpenLibraryCoverUrl } from '@/helpers/book-cover';
import { uploadImage } from '@/services/uploads';
import { ensureCatalogEntry } from '@/queries/catalogs';
import { BookSpine } from '@/components/books/book-spine';
import { normalizeText } from '@/helpers/strings';
import { LocationPicker } from '@/components/books/location-picker';
import { TagPicker } from '@/components/books/tag-picker';
import { PhotoCropDialog } from '@/components/photos/photo-crop-dialog';
import { READING_STATUS } from '@/components/books/book-item';
import { bookContentsQuery, saveBookMutation } from '@/queries/books';
import { optionListsQuery } from '@/queries/options';
import { setReadingMutation } from '@/queries/reading';
import { uploadCover } from '@/queries/photos';
import { useLibraryData } from '@/providers/library-provider';
import { useAuth } from '@/providers/auth-provider';
import { computeSpineColor } from '@/helpers/spine';
import { endOrder } from '@/helpers/library';
import { parseIsbn } from '@/helpers/isbn';
import { photoUrl, PHOTO_SIZE } from '@/helpers/photos';
import { pickDefaultCover } from '@/helpers/book-cover';
import { cn } from '@/helpers/utils';

const STATUS_OPTIONS = { owned: 'En mi biblioteca', wishlist: 'Lista de deseos', lent: 'Prestado', sold: 'Vendido', lost: 'Perdido' };

const FormRow = ({ label, className, children }) => (
    <label className={cn('flex flex-col gap-1.5', className)}>
        <span className='text-xs font-medium text-muted-foreground'>{label}</span>
        {children}
    </label>
);

const Section = ({ title, children }) => (
    <section className='flex flex-col gap-3'>
        <h3 className='font-merriweather text-sm text-brand'>{title}</h3>
        {children}
    </section>
);

const OptionMenu = ({ value, options, onChange, placeholder = 'Elegir' }) => (
    <DropdownMenu>
        <DropdownMenuTrigger render={<Button type='button' variant='outline' className='justify-between' />}>
            <span className='truncate'>{value ? (options.find(option => option.value === value)?.label ?? value) : placeholder}</span>
            <CaretDownIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='start' className='max-h-72 overflow-y-auto'>
            <DropdownMenuRadioGroup value={value ?? ''} onValueChange={onChange}>
                {options.map(option => (
                    <DropdownMenuRadioItem key={option.value} value={option.value}>
                        {option.label}
                    </DropdownMenuRadioItem>
                ))}
            </DropdownMenuRadioGroup>
        </DropdownMenuContent>
    </DropdownMenu>
);

const toForm = (book, translatorsById) => ({
    title: book.title ?? '',
    subtitle: book.subtitle ?? '',
    authors: (book.authors ?? []).join(', '),
    series_name: book.series_name ?? '',
    series_index: book.series_index ?? '',
    publisher: book.publisher ?? '',
    translators: (book.book_translators ?? []).map(link => translatorsById?.get(link.translator_id)?.name).filter(Boolean).join(', '),
    edition: book.edition ?? '',
    edition_year: book.edition_year ?? '',
    original_title: book.original_title ?? '',
    original_language: book.original_language ?? '',
    published_year: book.published_year ?? '',
    language: book.language ?? '',
    pages: book.pages ?? '',
    isbn13: book.isbn13 ?? '',
    format: book.format ?? '',
    condition: book.condition ?? '',
    status: book.status ?? 'owned',
    quantity: book.quantity ?? 1,
    purchase_price: book.purchase_price ?? '',
    acquired_at: book.acquired_at ?? '',
    shelf_id: book.shelf_id ?? null,
    notes: book.notes ?? '',
    description: book.description ?? '',
});

const numberOrNull = value => (value === '' || value == null ? null : Number(value));

const NO_TREATMENT = { cover_treatment: 'none', cover_ai_model: null, cover_ai_reviewed: false, cover_original_r2_key: null };

const toShape = initial => ({
    cover_shape: initial.cover_shape ?? 'portrait',
    cover_aspect: initial.cover_aspect ?? 2 / 3,
    size_class: initial.size_class ?? 'standard',
    width_mm: initial.width_mm ?? '',
    height_mm: initial.height_mm ?? '',
    depth_mm: initial.depth_mm ?? '',
});

// The editable review sheet: used for manual add/edit and for scan results (never auto-saved).
// `initial` = existing book (with id) or prefilled metadata; `candidates` = cover options
// [{ source, ref }]; `suggestedTags` = Open Library subjects (suggestions only).
export const BookFormSheet = ({ open, onOpenChange, initial = {}, initialTagIds = [], candidates = [], suggestedTags = [], bookworms, onSaved }) => {
    const { workspaceId, books, readingByBook, publishers, translators, translatorsById, authors: authorEntries, seriesList } = useLibraryData();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const isEdit = Boolean(initial.id);

    const [form, setForm] = useState(() => toForm(initial, translatorsById));
    const [cover, setCover] = useState({ cover_source: 'none', cover_ref: null, cover_r2_key: null, cover_crop: null, ...NO_TREATMENT });
    const [shape, setShape] = useState(() => toShape(initial));
    const [extractorOpen, setExtractorOpen] = useState(false);
    const [spine, setSpine] = useState(() => initial.spine ?? {});
    const [spineColor, setSpineColor] = useState(initial.spine_color ?? null);
    const [spineAuto, setSpineAuto] = useState(!initial.id || !initial.spine?.manual_color);
    const [tagIds, setTagIds] = useState(initialTagIds);
    const [contents, setContents] = useState([]);
    const [myReading, setMyReading] = useState(null);
    const [cropOpen, setCropOpen] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const $file = useRef(null);

    const existingContents = useQuery(bookContentsQuery(isEdit ? initial.id : null));
    const options = useQuery(optionListsQuery(workspaceId));
    const save = useMutation(saveBookMutation());
    const setReading = useMutation(setReadingMutation());

    useEffect(() => {
        if (!open) return;
        setForm(toForm(initial, translatorsById));
        setSpine(initial.spine ?? {});
        setSpineColor(initial.spine_color ?? null);
        setSpineAuto(!initial.id || !initial.spine?.manual_color);
        setTagIds(initialTagIds);
        setMyReading(initial.id ? (readingByBook.get(initial.id)?.status ?? null) : null);
        const preferred = initial.cover_source
            ? { source: initial.cover_source, ref: initial.cover_ref }
            : pickDefaultCover(candidates);
        setCover({
            cover_source: preferred.source,
            cover_ref: preferred.ref ?? null,
            cover_r2_key: initial.cover_r2_key ?? null,
            cover_crop: initial.cover_crop ?? null,
            cover_treatment: initial.cover_treatment ?? 'none',
            cover_ai_model: initial.cover_ai_model ?? null,
            cover_ai_reviewed: initial.cover_ai_reviewed ?? false,
            cover_original_r2_key: initial.cover_original_r2_key ?? null,
        });
        setShape(toShape(initial));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, initial.id]);

    useEffect(() => {
        if (open) setContents((existingContents.data ?? []).map(content => ({ ...content, key: content.id })));
    }, [open, existingContents.data]);

    const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
    const optionsFor = field => (options.data ?? []).filter(option => option.field === field).map(option => ({ value: option.value, label: option.value }));

    const lastTranslatorToken = normalizeText(form.translators.split(/[,;]/).at(-1) ?? '').trim();
    const chosenTranslators = new Set(form.translators.split(/[,;]/).map(name => normalizeText(name).trim()));
    const translatorSuggestions = translators
        .filter(item => !chosenTranslators.has(normalizeText(item.name)) && (lastTranslatorToken ? normalizeText(item.name).includes(lastTranslatorToken) : true))
        .slice(0, 6);
    const spineBook = { id: initial.id ?? 'draft', title: form.title || 'Sin título', authors: form.authors.split(/[,;]/).map(name => name.trim()).filter(Boolean), pages: numberOrNull(form.pages), size_class: shape.size_class, height_mm: numberOrNull(shape.height_mm), depth_mm: numberOrNull(shape.depth_mm), spine_color: spineColor, spine };
    const coverBook = { id: initial.id ?? 'draft', title: form.title || 'Sin título', ...cover, cover_aspect: shape.cover_aspect };
    const referenceUrl = candidates.find(candidate => candidate.source === 'openlibrary')?.ref ? getOpenLibraryCoverUrl(candidates.find(candidate => candidate.source === 'openlibrary').ref, 'L') : null;
    const coverChoices = [
        ...candidates.filter(candidate => candidate.source !== 'upload').map(candidate => ({ ...candidate, key: `${candidate.source}:${candidate.ref}` })),
        ...(cover.cover_r2_key ? [{ source: 'upload', ref: null, key: 'upload' }] : []),
        { source: 'none', ref: null, key: 'none' },
    ];

    const pickCover = choice =>
        setCover(current => ({
            ...current,
            cover_source: choice.source,
            cover_ref: choice.ref ?? null,
            cover_crop: choice.source === 'upload' ? current.cover_crop : null,
            ...(choice.source === 'upload' ? {} : NO_TREATMENT),
        }));

    const handleUpload = async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setIsUploading(true);
        try {
            const r2Key = await uploadCover({ workspaceId, file });
            setCover({ cover_source: 'upload', cover_ref: null, cover_r2_key: r2Key, cover_crop: null, ...NO_TREATMENT });
            setCropOpen(true);
        } catch (error) {
            toast.error(error.message ?? 'No se pudo subir la portada');
        } finally {
            setIsUploading(false);
        }
    };

    const handleExtracted = async ({ blob, originalBlob, treatment, aspect, shape: detectedShape, model }) => {
        setIsUploading(true);
        try {
            const r2Key = await uploadImage({ workspaceId, blob, kind: 'covers' });
            const originalKey = originalBlob ? await uploadImage({ workspaceId, blob: originalBlob, kind: 'covers' }) : null;
            setCover({
                cover_source: 'upload',
                cover_ref: null,
                cover_r2_key: r2Key,
                cover_crop: null,
                cover_treatment: treatment,
                cover_ai_model: model,
                cover_ai_reviewed: false,
                cover_original_r2_key: originalKey,
            });
            setShape(current => ({ ...current, cover_aspect: aspect, cover_shape: detectedShape }));
        } catch (error) {
            toast.error(error.message ?? 'No se pudo guardar la portada');
        } finally {
            setIsUploading(false);
        }
    };

    const handleRevertAi = () =>
        setCover(current => ({ ...current, cover_r2_key: current.cover_original_r2_key, cover_crop: null, ...NO_TREATMENT }));

    const handleSave = async () => {
        if (!form.title.trim()) return toast.error('El título es obligatorio');
        const parsedIsbn = form.isbn13 ? parseIsbn(form.isbn13) : null;
        if (form.isbn13 && !parsedIsbn) return toast.error('El ISBN no es válido');

        const shelfChanged = !isEdit || form.shelf_id !== (initial.shelf_id ?? null);
        const coverChanged = !isEdit || cover.cover_source !== initial.cover_source || cover.cover_ref !== initial.cover_ref || cover.cover_r2_key !== initial.cover_r2_key;

        let publisherEntry = null;
        let translatorIds = [];
        let authorIds = [];
        let seriesEntry = null;
        const authorNames = form.authors.split(/[,;]/).map(name => name.trim()).filter(Boolean);
        try {
            const authorRows = [];
            for (const name of authorNames) {
                const entry = await ensureCatalogEntry({ table: 'authors', workspaceId, name, existing: [...authorEntries, ...authorRows] });
                if (!authorRows.some(item => item.id === entry.id)) authorRows.push(entry);
            }
            authorIds = authorRows.map(entry => entry.id);
            if (form.series_name.trim()) seriesEntry = await ensureCatalogEntry({ table: 'series', workspaceId, name: form.series_name, existing: seriesList });
            if (form.publisher.trim()) publisherEntry = await ensureCatalogEntry({ table: 'publishers', workspaceId, name: form.publisher, existing: publishers });
            const names = form.translators.split(/[,;]/).map(name => name.trim()).filter(Boolean);
            const entries = [];
            for (const name of names) {
                const entry = await ensureCatalogEntry({ table: 'translators', workspaceId, name, existing: [...translators, ...entries] });
                if (!entries.some(item => item.id === entry.id)) entries.push(entry);
            }
            translatorIds = entries.map(entry => entry.id);
        } catch (error) {
            return toast.error(error.message ?? 'No se pudo guardar la editorial o los traductores');
        }

        const book = {
            ...(isEdit ? { id: initial.id } : {}),
            title: form.title.trim(),
            subtitle: form.subtitle.trim() || null,
            authors: form.authors.split(/[,;]/).map(name => name.trim()).filter(Boolean),
            series_name: seriesEntry?.name ?? null,
            series_id: seriesEntry?.id ?? null,
            series_index: numberOrNull(form.series_index),
            publisher: publisherEntry?.name ?? null,
            publisher_id: publisherEntry?.id ?? null,
            edition: form.edition.trim() || null,
            edition_year: numberOrNull(form.edition_year),
            original_title: form.original_title.trim() || null,
            original_language: form.original_language.trim() || null,
            published_year: numberOrNull(form.published_year),
            language: form.language.trim() || null,
            pages: numberOrNull(form.pages),
            description: form.description.trim() || null,
            isbn13: parsedIsbn?.isbn13 ?? null,
            isbn10: parsedIsbn?.isbn10 ?? null,
            openlibrary_key: initial.openlibrary_key ?? null,
            format: form.format || null,
            condition: form.condition || null,
            notes: form.notes.trim() || null,
            status: form.status,
            quantity: Math.max(1, Number(form.quantity) || 1),
            purchase_price: numberOrNull(form.purchase_price),
            acquired_at: form.acquired_at || null,
            shelf_id: form.shelf_id,
            shelf_order: shelfChanged ? (form.shelf_id ? endOrder(books, form.shelf_id) : 0) : initial.shelf_order,
            ...cover,
            cover_shape: shape.cover_shape,
            cover_aspect: Number(shape.cover_aspect) || 2 / 3,
            size_class: shape.size_class,
            width_mm: numberOrNull(shape.width_mm),
            height_mm: numberOrNull(shape.height_mm),
            depth_mm: numberOrNull(shape.depth_mm),
            bookworms_libid: bookworms?.libid ?? initial.bookworms_libid ?? null,
            digital_available: Boolean(bookworms?.libid ?? initial.bookworms_libid),
            spine_color: spineAuto ? (initial.spine_color ?? null) : spineColor,
            spine: { ...spine, manual_color: !spineAuto },
        };
        if (spineAuto && (coverChanged || !book.spine_color)) {
            book.spine_color = await computeSpineColor({ ...book, id: initial.id ?? 'new' });
        }

        try {
            const { id } = await save.mutateAsync({ workspaceId, book, tagIds, contents, translatorIds, authorIds });
            if (myReading !== (readingByBook.get(id)?.status ?? null)) {
                await setReading.mutateAsync({ bookId: id, userId: user.id, status: myReading });
                await queryClient.invalidateQueries({ queryKey: ['reading'] });
            }
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['books', workspaceId] }),
                queryClient.invalidateQueries({ queryKey: ['book-contents', id] }),
                queryClient.invalidateQueries({ queryKey: ['publishers', workspaceId] }),
                queryClient.invalidateQueries({ queryKey: ['translators', workspaceId] }),
                queryClient.invalidateQueries({ queryKey: ['authors', workspaceId] }),
                queryClient.invalidateQueries({ queryKey: ['series', workspaceId] }),
            ]);
            toast.success(isEdit ? 'Libro actualizado' : 'Libro guardado');
            onOpenChange(false);
            onSaved?.({ id, shelf_id: book.shelf_id, isNew: !isEdit });
        } catch (error) {
            toast.error(error.message ?? 'No se pudo guardar');
        }
    };

    const updateContent = (key, patch) => setContents(current => current.map(item => (item.key === key ? { ...item, ...patch } : item)));
    const isBusy = save.isPending || setReading.isPending;

    return (
        <>
            <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
                <ResponsiveDialogContent data-block='BookFormSheet' className='max-h-[92dvh] sm:max-w-xl'>
                    <ResponsiveDialogHeader>
                        <ResponsiveDialogTitle className='font-merriweather'>{isEdit ? 'Editar libro' : 'Revisar y guardar'}</ResponsiveDialogTitle>
                        <ResponsiveDialogDescription>{isEdit ? 'Cambia lo que necesites.' : 'Revisa los datos antes de guardarlos; nada se guarda solo.'}</ResponsiveDialogDescription>
                    </ResponsiveDialogHeader>

                    <div className='flex max-h-[62dvh] flex-col gap-6 overflow-y-auto px-4 pb-2 sm:px-0'>
                        <Section title='Portada'>
                            <div className='flex gap-3'>
                                <div className='w-24 shrink-0'>
                                    <BookCover book={coverBook} size={PHOTO_SIZE.LIGHTBOX} />
                                </div>
                                <div className='flex min-w-0 flex-1 flex-col gap-2'>
                                    <div className='flex gap-2 overflow-x-auto pb-1'>
                                        {coverChoices.map(choice => {
                                            const selected = cover.cover_source === choice.source && (choice.source === 'upload' || choice.source === 'none' || cover.cover_ref === choice.ref);
                                            return (
                                                <button
                                                    key={choice.key}
                                                    type='button'
                                                    onClick={() => pickCover(choice)}
                                                    className={cn('w-12 shrink-0 rounded-md ring-2 ring-transparent', { 'ring-brand': selected })}
                                                >
                                                    <BookCover
                                                        book={{
                                                            id: initial.id ?? 'draft',
                                                            title: choice.source === 'none' ? 'Sin portada' : form.title,
                                                            cover_source: choice.source,
                                                            cover_ref: choice.ref,
                                                            cover_r2_key: choice.source === 'upload' ? cover.cover_r2_key : null,
                                                            cover_crop: choice.source === 'upload' ? cover.cover_crop : null,
                                                        }}
                                                    />
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <div className='flex flex-wrap gap-2'>
                                        <Button type='button' variant='outline' size='sm' disabled={isUploading} onClick={() => $file.current?.click()}>
                                            {isUploading ? <Spinner /> : <UploadSimpleIcon />} Subir foto
                                        </Button>
                                        <Button type='button' variant='outline' size='sm' disabled={isUploading} onClick={() => setExtractorOpen(true)}>
                                            <CameraIcon /> Extraer de foto
                                        </Button>
                                        {cover.cover_source === 'upload' && cover.cover_r2_key && (
                                            <Button type='button' variant='outline' size='sm' onClick={() => setCropOpen(true)}>
                                                <CropIcon /> Encuadrar
                                            </Button>
                                        )}
                                    </div>
                                    <input ref={$file} type='file' accept='image/*' hidden onChange={handleUpload} />
                                    {cover.cover_treatment === 'ai' && (
                                        <div className='flex flex-col gap-1.5 rounded-xl bg-amber-500/15 p-2.5 text-xs'>
                                            <p>Portada redibujada con IA: puede contener errores.</p>
                                            <div className='flex flex-wrap items-center gap-3'>
                                                <label className='flex items-center gap-1.5'>
                                                    <input type='checkbox' checked={cover.cover_ai_reviewed} onChange={event => setCover(current => ({ ...current, cover_ai_reviewed: event.target.checked }))} />
                                                    Ya la revisé contra el libro
                                                </label>
                                                {cover.cover_original_r2_key && (
                                                    <button type='button' onClick={handleRevertAi} className='underline'>
                                                        Revertir al original
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </Section>

                        <Section title='Formato'>
                            <div className='flex flex-wrap gap-1.5'>
                                {Object.entries(SHAPES).map(([id, item]) => (
                                    <button
                                        key={id}
                                        type='button'
                                        onClick={() => setShape(current => ({ ...current, cover_shape: id, cover_aspect: item.aspect ?? current.cover_aspect }))}
                                        className={cn('rounded-full border px-3 py-1 text-xs transition-colors', {
                                            'border-brand bg-brand/10 text-brand': shape.cover_shape === id,
                                            'border-border hover:bg-brand/5': shape.cover_shape !== id,
                                        })}
                                    >
                                        {item.name}
                                    </button>
                                ))}
                            </div>
                            {shape.cover_shape === 'free' && (
                                <FormRow label='Proporción (ancho / alto)'>
                                    <Input type='number' step='0.01' min='0.25' max='4' value={shape.cover_aspect} onChange={event => setShape(current => ({ ...current, cover_aspect: event.target.value}))} />
                                </FormRow>
                            )}
                            <div className='flex flex-wrap gap-1.5'>
                                {Object.entries(SIZE_CLASSES).map(([id, item]) => (
                                    <button
                                        key={id}
                                        type='button'
                                        onClick={() => setShape(current => ({ ...current, size_class: id }))}
                                        className={cn('rounded-full border px-3 py-1 text-xs transition-colors', {
                                            'border-brand bg-brand/10 text-brand': shape.size_class === id,
                                            'border-border hover:bg-brand/5': shape.size_class !== id,
                                        })}
                                    >
                                        {item.name}
                                    </button>
                                ))}
                            </div>
                            <div className='grid grid-cols-3 gap-3'>
                                <FormRow label='Ancho (mm)'>
                                    <Input type='number' min='0' value={shape.width_mm} onChange={event => setShape(current => ({ ...current, width_mm: event.target.value }))} />
                                </FormRow>
                                <FormRow label='Alto (mm)'>
                                    <Input type='number' min='0' value={shape.height_mm} onChange={event => setShape(current => ({ ...current, height_mm: event.target.value }))} />
                                </FormRow>
                                <FormRow label='Grosor (mm)'>
                                    <Input type='number' min='0' value={shape.depth_mm} onChange={event => setShape(current => ({ ...current, depth_mm: event.target.value }))} />
                                </FormRow>
                            </div>
                        </Section>

                        <Section title='Lomo (modo Espina)'>
                            <div className='flex items-end gap-4'>
                                <BookSpine book={spineBook} />
                                <div className='flex min-w-0 flex-1 flex-col gap-2 text-xs'>
                                    <div className='flex flex-wrap items-center gap-2'>
                                        <label className='flex items-center gap-1.5'>
                                            Color
                                            <input type='color' value={spineColor ?? '#8a6d4b'} onChange={event => { setSpineColor(event.target.value); setSpineAuto(false); }} className='size-7 cursor-pointer rounded-full border bg-transparent p-0' />
                                        </label>
                                        <button type='button' onClick={() => setSpineAuto(true)} className={cn('rounded-full border px-2.5 py-0.5', { 'border-brand text-brand': spineAuto })}>
                                            Automático (de la portada)
                                        </button>
                                        <label className='flex items-center gap-1.5'>
                                            Texto
                                            <input type='color' value={spine.text_color ?? '#ffffff'} onChange={event => setSpine(current => ({ ...current, text_color: event.target.value }))} className='size-7 cursor-pointer rounded-full border bg-transparent p-0' />
                                        </label>
                                        {spine.text_color && (
                                            <button type='button' onClick={() => setSpine(current => ({ ...current, text_color: undefined }))} className='underline'>
                                                Auto
                                            </button>
                                        )}
                                    </div>
                                    <div className='flex flex-wrap gap-1.5'>
                                        {[['serif', 'Serif'], ['sans', 'Sans']].map(([id, label]) => (
                                            <button key={id} type='button' onClick={() => setSpine(current => ({ ...current, font: id }))} className={cn('rounded-full border px-2.5 py-0.5', { 'border-brand bg-brand/10 text-brand': (spine.font ?? 'serif') === id })}>
                                                {label}
                                            </button>
                                        ))}
                                        {[['up', 'Texto ↑'], ['down', 'Texto ↓']].map(([id, label]) => (
                                            <button key={id} type='button' onClick={() => setSpine(current => ({ ...current, orientation: id }))} className={cn('rounded-full border px-2.5 py-0.5', { 'border-brand bg-brand/10 text-brand': (spine.orientation ?? 'up') === id })}>
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className='flex flex-wrap items-center gap-3'>
                                        <label className='flex items-center gap-1.5'>
                                            <input type='checkbox' checked={spine.show_author !== false} onChange={event => setSpine(current => ({ ...current, show_author: event.target.checked }))} /> Mostrar autor
                                        </label>
                                        <label className='flex items-center gap-1.5'>
                                            <input type='checkbox' checked={Boolean(spine.band)} onChange={event => setSpine(current => ({ ...current, band: event.target.checked }))} /> Franjas
                                        </label>
                                        {spine.band && (
                                            <input type='color' value={spine.accent_color ?? '#d4af37'} onChange={event => setSpine(current => ({ ...current, accent_color: event.target.value }))} className='size-7 cursor-pointer rounded-full border bg-transparent p-0' />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </Section>

                        <Section title='Datos'>
                            <FormRow label='Título *'>
                                <Input value={form.title} onChange={event => set('title', event.target.value)} />
                            </FormRow>
                            <FormRow label='Subtítulo'>
                                <Input value={form.subtitle} onChange={event => set('subtitle', event.target.value)} />
                            </FormRow>
                            <FormRow label='Autores (separados por coma)'>
                                <Input value={form.authors} onChange={event => set('authors', event.target.value)} />
                            </FormRow>
                            <div className='grid grid-cols-[1fr_6rem] gap-3'>
                                <FormRow label='Serie'>
                                    <Input value={form.series_name} onChange={event => set('series_name', event.target.value)} />
                                </FormRow>
                                <FormRow label='Núm.'>
                                    <Input type='number' inputMode='decimal' value={form.series_index} onChange={event => set('series_index', event.target.value)} />
                                </FormRow>
                            </div>
                            <FormRow label='Editorial'>
                                <Input list='publisher-options' value={form.publisher} onChange={event => set('publisher', event.target.value)} />
                                <datalist id='publisher-options'>
                                    {publishers.map(item => (
                                        <option key={item.id} value={item.name} />
                                    ))}
                                </datalist>
                            </FormRow>
                            <div className='grid grid-cols-[1fr_6rem] gap-3'>
                                <FormRow label='Edición (2.ª ed., bolsillo…)'>
                                    <Input value={form.edition} onChange={event => set('edition', event.target.value)} />
                                </FormRow>
                                <FormRow label='Año ed.'>
                                    <Input type='number' inputMode='numeric' value={form.edition_year} onChange={event => set('edition_year', event.target.value)} />
                                </FormRow>
                            </div>
                            <FormRow label='Traductores (separados por coma)'>
                                <Input value={form.translators} onChange={event => set('translators', event.target.value)} />
                                {translatorSuggestions.length > 0 && (
                                    <div className='mt-1.5 flex flex-wrap gap-1.5'>
                                        {translatorSuggestions.map(item => (
                                            <button
                                                key={item.id}
                                                type='button'
                                                onClick={() => set('translators', [...form.translators.split(/[,;]/).slice(0, -1).map(name => name.trim()).filter(Boolean), item.name].join(', ') + ', ')}
                                                className='rounded-full border border-border px-2.5 py-0.5 text-xs hover:bg-brand/5'
                                            >
                                                {item.name}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </FormRow>
                            <div className='grid grid-cols-2 gap-3'>
                                <FormRow label='Título original'>
                                    <Input value={form.original_title} onChange={event => set('original_title', event.target.value)} />
                                </FormRow>
                                <FormRow label='Idioma original'>
                                    <Input value={form.original_language} onChange={event => set('original_language', event.target.value)} />
                                </FormRow>
                            </div>
                            <div className='grid grid-cols-3 gap-3'>
                                <FormRow label='Año'>
                                    <Input type='number' inputMode='numeric' value={form.published_year} onChange={event => set('published_year', event.target.value)} />
                                </FormRow>
                                <FormRow label='Páginas'>
                                    <Input type='number' inputMode='numeric' value={form.pages} onChange={event => set('pages', event.target.value)} />
                                </FormRow>
                                <FormRow label='Idioma'>
                                    <Input value={form.language} onChange={event => set('language', event.target.value)} />
                                </FormRow>
                            </div>
                            <FormRow label='ISBN'>
                                <Input inputMode='numeric' value={form.isbn13} onChange={event => set('isbn13', event.target.value)} />
                            </FormRow>
                            <FormRow label='Descripción'>
                                <Textarea rows={3} value={form.description} onChange={event => set('description', event.target.value)} />
                            </FormRow>
                        </Section>

                        <Section title='Mi ejemplar'>
                            <div className='grid grid-cols-2 gap-3'>
                                <FormRow label='Estado'>
                                    <OptionMenu
                                        value={form.status}
                                        onChange={value => set('status', value)}
                                        options={Object.entries(STATUS_OPTIONS).map(([value, label]) => ({ value, label }))}
                                    />
                                </FormRow>
                                <FormRow label='Cantidad (copias)'>
                                    <div className='flex items-center gap-1'>
                                        <Button type='button' variant='outline' size='icon' onClick={() => set('quantity', Math.max(1, Number(form.quantity) - 1))}>
                                            <MinusIcon />
                                        </Button>
                                        <Input className='text-center' type='number' inputMode='numeric' min={1} value={form.quantity} onChange={event => set('quantity', event.target.value)} />
                                        <Button type='button' variant='outline' size='icon' onClick={() => set('quantity', Number(form.quantity) + 1)}>
                                            <PlusIcon />
                                        </Button>
                                    </div>
                                </FormRow>
                                <FormRow label='Formato'>
                                    <OptionMenu value={form.format} options={optionsFor('format')} onChange={value => set('format', value)} />
                                </FormRow>
                                <FormRow label='Condición'>
                                    <OptionMenu value={form.condition} options={optionsFor('condition')} onChange={value => set('condition', value)} />
                                </FormRow>
                                <FormRow label='Precio'>
                                    <Input type='number' inputMode='decimal' value={form.purchase_price} onChange={event => set('purchase_price', event.target.value)} />
                                </FormRow>
                                <FormRow label='Adquirido'>
                                    <Input type='date' value={form.acquired_at} onChange={event => set('acquired_at', event.target.value)} />
                                </FormRow>
                            </div>
                            <FormRow label='Ubicación'>
                                <LocationPicker value={form.shelf_id} onChange={value => set('shelf_id', value)} />
                            </FormRow>
                            <FormRow label='Mi lectura (solo para ti)'>
                                <div className='flex flex-wrap gap-1.5'>
                                    {[[null, 'Sin marcar'], ...Object.entries(READING_STATUS).map(([value, info]) => [value, info.label])].map(([value, label]) => (
                                        <button
                                            key={label}
                                            type='button'
                                            onClick={() => setMyReading(value)}
                                            className={cn('rounded-full border px-3 py-1 text-xs transition-colors', {
                                                'border-brand bg-brand/10 text-brand': myReading === value,
                                                'border-border text-muted-foreground hover:bg-muted': myReading !== value,
                                            })}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </FormRow>
                            <FormRow label='Notas'>
                                <Textarea rows={3} value={form.notes} onChange={event => set('notes', event.target.value)} />
                            </FormRow>
                        </Section>

                        <Section title='Etiquetas'>
                            <TagPicker value={tagIds} onChange={setTagIds} suggestions={suggestedTags} />
                        </Section>

                        <Section title='Contenido (cuentos, ensayos…)'>
                            <div className='flex flex-col gap-2'>
                                {contents.map((content, index) => (
                                    <div key={content.key} className='flex items-center gap-2'>
                                        <span className='w-5 shrink-0 text-right text-xs text-muted-foreground'>{index + 1}</span>
                                        <Input placeholder='Título' value={content.title} onChange={event => updateContent(content.key, { title: event.target.value })} />
                                        <Input className='hidden w-32 sm:block' placeholder='Autor (si difiere)' value={content.author ?? ''} onChange={event => updateContent(content.key, { author: event.target.value })} />
                                        <Input className='w-16' type='number' placeholder='Pág.' value={content.page_start ?? ''} onChange={event => updateContent(content.key, { page_start: event.target.value })} />
                                        <Button type='button' variant='ghost' size='icon' onClick={() => setContents(current => current.filter(item => item.key !== content.key))}>
                                            <TrashIcon />
                                        </Button>
                                    </div>
                                ))}
                                <Button type='button' variant='outline' size='sm' className='self-start' onClick={() => setContents(current => [...current, { key: nanoid(6), title: '', author: '', page_start: '' }])}>
                                    <PlusIcon /> Agregar
                                </Button>
                            </div>
                        </Section>
                    </div>

                    <ResponsiveDialogFooter>
                        <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
                            Cancelar
                        </Button>
                        <Button type='button' onClick={handleSave} disabled={isBusy}>
                            {isBusy && <Spinner data-icon='inline-start' />}
                            Guardar
                        </Button>
                    </ResponsiveDialogFooter>
                </ResponsiveDialogContent>
            </ResponsiveDialog>

            <CoverExtractorDialog open={extractorOpen} onOpenChange={setExtractorOpen} onConfirm={handleExtracted} referenceUrl={referenceUrl} />

            {cover.cover_r2_key && (
                <PhotoCropDialog
                    open={cropOpen}
                    onOpenChange={setCropOpen}
                    src={photoUrl(cover.cover_r2_key, PHOTO_SIZE.LIGHTBOX)}
                    photo={cover.cover_crop}
                    aspect={Number(shape.cover_aspect) || 2 / 3}
                    title='Encuadrar portada'
                    onSave={crop => setCover(current => ({ ...current, cover_crop: crop }))}
                />
            )}
        </>
    );
};
