import { useEffect, useRef, useState } from 'react';
import { useFloatingBar } from '@/hooks/use-floating-bar';
import { useSettings } from '@/hooks/use-settings';
import { useFileDrop } from '@/hooks/use-file-drop';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
    ArrowsHorizontalIcon,
    ArrowsVerticalIcon,
    BarcodeIcon,
    ClipboardTextIcon,
    DotsThreeVerticalIcon,
    CopyIcon,
    MagicWandIcon,
    BookOpenTextIcon,
    BookmarkSimpleIcon,
    BookIcon,
    BuildingsIcon,
    CalendarBlankIcon,
    CheckCircleIcon,
    CoinsIcon,
    CurrencyDollarIcon,
    FloppyDiskIcon,
    FrameCornersIcon,
    HandshakeIcon,
    HashIcon,
    HeartIcon,
    ImageSquareIcon,
    ListNumbersIcon,
    NotePencilIcon,
    PackageIcon,
    PaletteIcon,
    ProhibitIcon,
    QuestionIcon,
    RectangleIcon,
    RulerIcon,
    SquareIcon,
    StackIcon,
    TagIcon,
    TextAlignLeftIcon,
    TranslateIcon,
    UserIcon,
    XCircleIcon,
} from '@phosphor-icons/react';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { LANGUAGES, normalizeLanguage } from '@/helpers/languages';
import { Button } from '@/ui/button';
import { ResponsiveDropdownMenu, ResponsiveDropdownMenuContent, ResponsiveDropdownMenuItem, ResponsiveDropdownMenuTrigger } from '@/ui/responsive-dropdown-menu';
import { BookPasteDialog } from '@/components/books/book-paste-dialog';
import { COPY_KEYS, COVER_KEYS, DATA_KEYS, makeSnapshot } from '@/helpers/book-clipboard';
import { Input } from '@/ui/input';
import { Textarea } from '@/ui/textarea';
import { Spinner } from '@/ui/spinner';
import { NumberScrubber } from '@/ui/number-scrubber';
import { DatePicker } from '@/ui/date-picker';
import { StepperInput } from '@/ui/stepper-input';
import { ComboField } from '@/ui/combo-field';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/ui/input-group';
import { PageHeader } from '@/components/layout/page-header';
import { TraitPicker } from '@/components/books/trait-chips';
import { CoverExtractorDialog } from '@/components/covers/cover-extractor-dialog';
import { OpenLibraryCoverSearchDialog } from '@/components/covers/openlibrary-cover-search-dialog';
import { PhotoCropDialog } from '@/components/photos/photo-crop-dialog';
import { IsbnScanDialog } from '@/components/scan/isbn-scan-dialog';
import { CoverPanel, CoverPreview } from '@/components/books/cover-panel';
import { BookCover } from '@/components/books/book-cover';
import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/ui/drawer';
import { IsbnHero } from '@/components/books/isbn-hero';
import { NameListInput } from '@/components/books/name-list-input';
import { FieldGrid, FieldRow, FormCard, IconSegments, OptionSelect, PillToggle } from '@/components/books/form-primitives';
import { LocationPicker } from '@/components/books/location-picker';
import { TagPicker } from '@/components/books/tag-picker';
import { CoverDesigner } from '@/components/books/cover-designer';
import { SpineDesigner } from '@/components/books/spine-designer';
import { ContentsEditor } from '@/components/books/contents-editor';
import { SHAPES, SIZE_CLASSES, shapeFromAspect } from '@/helpers/book-shape';
import { getOpenLibraryCoverUrl, pickDefaultCover } from '@/helpers/book-cover';
import { uploadImage } from '@/services/uploads';
import { resolveIsbn } from '@/services/resolve-isbn';
import { ensureCatalogEntry } from '@/queries/catalogs';
import { bookContentsQuery, saveBookMutation } from '@/queries/books';
import { optionListsQuery } from '@/queries/options';
import { setReadingMutation } from '@/queries/reading';
import { uploadCover } from '@/queries/photos';
import { useLibraryData } from '@/providers/library-provider';
import { useAuth } from '@/providers/auth-provider';
import { computeSpineColor, getCoverAspect } from '@/helpers/spine';
import { endOrder } from '@/helpers/library';
import { parseIsbn } from '@/helpers/isbn';
import { photoUrl, PHOTO_SIZE } from '@/helpers/photos';
import { cn } from '@/helpers/utils';

const TABS = [
    { id: 'ficha', label: 'Ficha', icon: BookOpenTextIcon },
    { id: 'diseno', label: 'Diseño', icon: ImageSquareIcon },
    { id: 'contenido', label: 'Contenido', icon: ListNumbersIcon },
];

const STATUS_OPTIONS = [
    { value: 'owned', label: 'En mi biblioteca', icon: CheckCircleIcon },
    { value: 'wishlist', label: 'Lista de deseos', icon: HeartIcon },
    { value: 'lent', label: 'Prestado', icon: HandshakeIcon },
    { value: 'sold', label: 'Vendido', icon: CoinsIcon },
    { value: 'lost', label: 'Perdido', icon: QuestionIcon },
];

const READING_OPTIONS = [
    { id: 'none', label: 'Sin marcar', icon: ProhibitIcon },
    { id: 'want', label: 'Quiero leerlo', icon: BookmarkSimpleIcon },
    { id: 'reading', label: 'Leyendo', icon: BookOpenTextIcon },
    { id: 'read', label: 'Leído', icon: CheckCircleIcon },
    { id: 'dnf', label: 'Abandonado', icon: XCircleIcon },
];

const PortraitIcon = ({ className, ...props }) => <RectangleIcon className={cn('rotate-90', className)} {...props} />;

const SHAPE_OPTIONS = [
    { id: 'portrait', label: SHAPES.portrait.name, icon: PortraitIcon },
    { id: 'landscape', label: SHAPES.landscape.name, icon: RectangleIcon },
    { id: 'square', label: SHAPES.square.name, icon: SquareIcon },
    { id: 'free', label: SHAPES.free.name, icon: FrameCornersIcon },
];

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
    original_language: normalizeLanguage(book.original_language) ?? '',
    published_year: book.published_year ?? '',
    language: normalizeLanguage(book.language) ?? '',
    pages: book.pages ?? '',
    isbn13: book.isbn13 ?? book.isbn10 ?? '',
    format: book.format ?? '',
    condition: book.condition ?? '',
    status: book.status ?? 'owned',
    quantity: book.quantity ?? 1,
    purchase_price: book.purchase_price ?? '',
    acquired_at: book.acquired_at ?? '',
    shelf_id: book.shelf_id ?? null,
    notes: book.notes ?? '',
    description: book.description ?? '',
    traits: book.traits ?? [],
    boxset_name: book.boxset_name ?? '',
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

const splitNames = text => text.split(/[,;]/).map(name => name.trim()).filter(Boolean);

// Real-size silhouettes: the taller the bar, the bigger the book (same scale the shelves use).
const SizePicker = ({ value, onChange }) => (
    <div role='radiogroup' className='grid grid-cols-3 gap-1.5 sm:grid-cols-6'>
        {Object.entries(SIZE_CLASSES).map(([id, item]) => {
            const active = value === id;
            return (
                <button
                    key={id}
                    type='button'
                    role='radio'
                    aria-checked={active}
                    onClick={() => onChange(id)}
                    style={{ '--h': `${Math.max(0.8, item.scale * 2)}rem` }}
                    className={cn('flex flex-col items-center gap-1 rounded-xl border px-1 py-2 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50', {
                        'border-brand bg-brand/10 text-brand': active,
                        'border-border/60 bg-background/50 text-muted-foreground hover:bg-brand/5': !active,
                    })}
                >
                    <span className='flex h-14 items-end'>
                        <span className='h-(--h) w-3.5 rounded-[2px] bg-current' />
                    </span>
                    <span className='max-w-full truncate text-xs'>{item.name}</span>
                </button>
            );
        })}
    </div>
);

// The editable form: ISBN first (scan or type, then "Autocompletar" fills the rest), cover + identity, edition, my copy, extras.
// Used as a full page (add/edit) and as the scan review sheet. `initial` = existing book (with id) or prefilled metadata;
// `candidates` = cover options [{ source, ref }]; `suggestedTags` = Open Library subjects (suggestions only).
export const BookFormSheet = ({ open = true, onOpenChange = () => {}, page = false, onCancel, trail, initial = {}, initialTagIds = [], candidates = [], suggestedTags = [], bookworms, onSaved, scanMode = false }) => {
    const { workspaceId, books, readingByBook, publishers, translators, translatorsById, authors: authorEntries, seriesList } = useLibraryData();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const isEdit = Boolean(initial.id);

    const [form, setForm] = useState(() => toForm(initial, translatorsById));
    const [cover, setCover] = useState({ cover_source: 'none', cover_ref: null, cover_r2_key: null, cover_crop: null, ...NO_TREATMENT });
    const [shape, setShape] = useState(() => toShape(initial));
    const [tab, setTab] = useState('ficha');
    const [coverOpen, setCoverOpen] = useState(false);
    // Once the big cover scrolls out of view (mobile) a thumbnail takes its place inside the sticky tab bar.
    const [coverEl, setCoverEl] = useState(null);
    const [coverHidden, setCoverHidden] = useState(false);
    useEffect(() => {
        if (!coverEl) return undefined;
        const observer = new IntersectionObserver(([entry]) => setCoverHidden(!entry.isIntersecting));
        observer.observe(coverEl);
        return () => observer.disconnect();
    }, [coverEl]);
    const [extractorOpen, setExtractorOpen] = useState(false);
    const [isbnScanOpen, setIsbnScanOpen] = useState(false);
    const [olSearchOpen, setOlSearchOpen] = useState(false);
    const [customCovers, setCustomCovers] = useState([]);
    const [autoCandidates, setAutoCandidates] = useState([]);
    const [autoTags, setAutoTags] = useState([]);
    const [olKey, setOlKey] = useState(initial.openlibrary_key ?? null);
    const [bookwormsMatch, setBookwormsMatch] = useState(null);
    const [autofill, setAutofill] = useState({ status: 'idle', summary: null });
    const [spine, setSpine] = useState(() => initial.spine ?? {});
    const [coverDesign, setCoverDesign] = useState(() => initial.cover_design ?? null);
    const [spineColor, setSpineColor] = useState(initial.spine_color ?? null);
    const [spineAuto, setSpineAuto] = useState(!initial.id || !initial.spine?.manual_color);
    const [tagIds, setTagIds] = useState(initialTagIds);
    const [contents, setContents] = useState([]);
    const [myReading, setMyReading] = useState(null);
    const [cropOpen, setCropOpen] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const $lastResult = useRef(null);

    const existingContents = useQuery(bookContentsQuery(isEdit ? initial.id : null));
    const options = useQuery(optionListsQuery(workspaceId));
    const save = useMutation(saveBookMutation());
    const setReading = useMutation(setReadingMutation());

    useEffect(() => {
        if (!open) return;
        setForm(toForm(initial, translatorsById));
        setSpine(initial.spine ?? {});
        setCoverDesign(initial.cover_design ?? null);
        setSpineColor(initial.spine_color ?? null);
        setSpineAuto(!initial.id || !initial.spine?.manual_color);
        setTagIds(initialTagIds);
        setMyReading(initial.id ? (readingByBook.get(initial.id)?.status ?? null) : null);
        setAutofill({ status: 'idle', summary: null });
        setAutoCandidates([]);
        setAutoTags([]);
        setBookwormsMatch(null);
        setOlKey(initial.openlibrary_key ?? null);
        const preferred = initial.cover_source
            ? { source: initial.cover_source, ref: initial.cover_ref }
            : pickDefaultCover(candidates);
        const startCover = {
            cover_source: preferred.source,
            cover_ref: preferred.ref ?? null,
            cover_r2_key: initial.cover_r2_key ?? null,
            cover_crop: initial.cover_crop ?? null,
            cover_treatment: initial.cover_treatment ?? 'none',
            cover_ai_model: initial.cover_ai_model ?? null,
            cover_ai_reviewed: initial.cover_ai_reviewed ?? false,
            cover_original_r2_key: initial.cover_original_r2_key ?? null,
        };
        setCover(startCover);
        setShape(toShape(initial));
        // A new book starts with its default cover: measure it too (existing books keep their saved shape and colour).
        if (!initial.id && startCover.cover_source !== 'none') deriveFromCover(startCover);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, initial.id]);

    useEffect(() => {
        if (open) setContents((existingContents.data ?? []).map(content => ({ ...content, key: content.id })));
    }, [open, existingContents.data]);

    const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
    const setShapeKey = (key, value) => setShape(current => ({ ...current, [key]: value }));
    const optionsFor = field => (options.data ?? []).filter(option => option.field === field).map(option => ({ value: option.value, label: option.value }));

    const allCandidates = [...candidates, ...autoCandidates.filter(auto => !candidates.some(candidate => candidate.source === auto.source && candidate.ref === auto.ref))];
    const bookId = initial.id ?? 'draft';
    const title = form.title || 'Sin título';
    const spineBook = { id: bookId, title, authors: splitNames(form.authors), pages: numberOrNull(form.pages), size_class: shape.size_class, height_mm: numberOrNull(shape.height_mm), depth_mm: numberOrNull(shape.depth_mm), spine_color: spineColor, spine };
    const coverBook = { id: bookId, title, authors: splitNames(form.authors), ...cover, cover_design: coverDesign, cover_aspect: shape.cover_aspect };
    const olCandidate = allCandidates.find(candidate => candidate.source === 'openlibrary');
    const referenceUrl = olCandidate?.ref ? getOpenLibraryCoverUrl(olCandidate.ref, 'L') : null;
    const coverChoices = [
        ...allCandidates.filter(candidate => candidate.source !== 'upload').map(candidate => ({ ...candidate, key: `${candidate.source}:${candidate.ref}` })),
        ...customCovers.filter(custom => !allCandidates.some(candidate => candidate.source === custom.source && candidate.ref === custom.ref)).map(custom => ({ ...custom, key: `${custom.source}:${custom.ref}` })),
        ...(cover.cover_r2_key ? [{ source: 'upload', ref: null, key: 'upload' }] : []),
        { source: 'none', ref: null, key: 'none' },
    ];
    const tagSuggestions = [...new Set([...suggestedTags, ...autoTags])];

    // A cover was just set (picked, uploaded, extracted): measure it. The proportion goes to the shape (unless the
    // caller already knows it) and, while the spine colour is on Auto, the colour is recomputed from the new image.
    // Takes the cover explicitly because state isn't updated yet when this runs.
    const deriveFromCover = async (nextCover, { aspect = true } = {}) => {
        const probe = { id: bookId, title, cover_design: coverDesign, ...nextCover };
        const [measured, color] = await Promise.all([aspect ? getCoverAspect(probe) : null, spineAuto ? computeSpineColor(probe) : null]);
        if (measured) setShape(current => ({ ...current, cover_aspect: measured, cover_shape: shapeFromAspect(measured) }));
        if (color) setSpineColor(color);
    };

    // "Auto" in Formato y medidas: take the proportion from the current cover image again.
    const autoShape = async () => {
        const measured = await getCoverAspect({ id: bookId, title, cover_design: coverDesign, ...cover });
        if (!measured) return toast.info('Esta portada no tiene una imagen de la que medir la proporción');
        setShape(current => ({ ...current, cover_aspect: measured, cover_shape: shapeFromAspect(measured) }));
    };

    const pickCover = choice => {
        const next = {
            ...cover,
            cover_source: choice.source,
            cover_ref: choice.ref ?? null,
            cover_crop: choice.source === 'upload' ? cover.cover_crop : null,
            ...(choice.source === 'upload' ? {} : NO_TREATMENT),
        };
        setCover(next);
        deriveFromCover(next, { aspect: choice.source !== 'none' });
    };

    // Fills the form from an ISBN lookup. Without `replace`, only empty fields are filled; whatever differs from what
    // is already there is counted as `skipped` so the hero can offer "Reemplazar todo".
    const applyMeta = ({ meta, bookworms: bookwormsResult, candidates: found }, replace) => {
        const filled = [];
        let skipped = 0;
        const patch = {};
        const take = (key, label, value) => {
            if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) return;
            const next = Array.isArray(value) ? value.join(', ') : value;
            const current = String(form[key] ?? '').trim();
            if (current === String(next).trim()) return;
            if (!current || replace) {
                patch[key] = next;
                filled.push(label);
            } else {
                skipped += 1;
            }
        };
        take('title', 'Título', meta.title);
        take('subtitle', 'Subtítulo', meta.subtitle);
        take('authors', 'Autores', meta.authors);
        take('series_name', 'Serie', meta.series_name);
        take('publisher', 'Editorial', meta.publisher);
        take('published_year', 'Año', meta.published_year);
        take('pages', 'Páginas', meta.pages);
        take('language', 'Idioma', normalizeLanguage(meta.language));
        take('description', 'Descripción', meta.description);
        if (Object.keys(patch).length > 0) setForm(current => ({ ...current, ...patch }));

        const preferred = pickDefaultCover(found);
        setAutoCandidates(found);
        if (preferred.source !== 'none' && !(cover.cover_source === preferred.source && cover.cover_ref === preferred.ref)) {
            const hasCover = cover.cover_source !== 'none' || Boolean(cover.cover_r2_key);
            if (!hasCover || replace) {
                pickCover(preferred);
                filled.push('Portada');
            } else {
                skipped += 1;
            }
        }

        if (bookwormsResult?.match) setBookwormsMatch(bookwormsResult.match);
        if (meta.openlibrary_key && (replace || !olKey)) setOlKey(meta.openlibrary_key);
        if (meta.subjects?.length > 0) {
            setAutoTags(meta.subjects);
            filled.push('Etiquetas sugeridas');
        }
        return { filled, skipped };
    };

    const handleAutofill = async () => {
        const parsed = parseIsbn(form.isbn13);
        if (!parsed) return toast.error('El ISBN no es válido');
        setAutofill({ status: 'loading', summary: null });
        try {
            const result = await resolveIsbn({ workspaceId, isbn13: parsed.isbn13 });
            $lastResult.current = result;
            if (!result.meta?.title) return setAutofill({ status: 'empty', summary: null });
            setAutofill({ status: 'found', summary: applyMeta(result, false) });
        } catch {
            setAutofill({ status: 'error', summary: null });
        }
    };

    const handleReplaceAll = () => {
        if (!$lastResult.current?.meta) return;
        setAutofill({ status: 'found', summary: applyMeta($lastResult.current, true) });
    };

    const handleIsbn = value => {
        set('isbn13', value);
        if (autofill.status !== 'idle') setAutofill({ status: 'idle', summary: null });
    };

    const handleUpload = event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) uploadCoverFile(file);
    };

    const uploadCoverFile = async file => {
        setIsUploading(true);
        try {
            const r2Key = await uploadCover({ workspaceId, file });
            const next = { cover_source: 'upload', cover_ref: null, cover_r2_key: r2Key, cover_crop: null, ...NO_TREATMENT };
            setCover(next);
            setCropOpen(true);
            deriveFromCover(next);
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
            const next = {
                cover_source: 'upload',
                cover_ref: null,
                cover_r2_key: r2Key,
                cover_crop: null,
                cover_treatment: treatment,
                cover_ai_model: model,
                cover_ai_reviewed: false,
                cover_original_r2_key: originalKey,
            };
            setCover(next);
            setShape(current => ({ ...current, cover_aspect: aspect, cover_shape: detectedShape }));
            deriveFromCover(next, { aspect: false });
        } catch (error) {
            toast.error(error.message ?? 'No se pudo guardar la portada');
        } finally {
            setIsUploading(false);
        }
    };

    const handleRevertAi = () =>
        setCover(current => ({ ...current, cover_r2_key: current.cover_original_r2_key, cover_crop: null, ...NO_TREATMENT }));

    const coverDrop = useFileDrop({ onFile: uploadCoverFile, disabled: isUploading });

    // Copiar / pegar valores between books (clipboard lives on this device, see helpers/book-clipboard.js).
    const [clipboard, setClipboard] = useSettings('bookClipboard', null);
    const [pasteOpen, setPasteOpen] = useState(false);

    const handleCopyValues = () => {
        setClipboard(makeSnapshot({ form, cover, coverDesign, shape, spine, spineColor, spineAuto, tagIds }));
        toast.success(`Valores copiados de “${form.title || 'Sin título'}”`);
    };

    const handlePasteValues = groups => {
        const snap = clipboard;
        if (!snap) return;
        if (groups.has('data')) setForm(current => ({ ...current, ...Object.fromEntries(DATA_KEYS.map(key => [key, snap.data[key]])) }));
        if (groups.has('copy')) setForm(current => ({ ...current, ...Object.fromEntries(COPY_KEYS.map(key => [key, snap.copy[key]])) }));
        if (groups.has('cover')) {
            const nextCover = Object.fromEntries(COVER_KEYS.map(key => [key, snap.cover[key] ?? null]));
            setCover(current => ({ ...current, ...nextCover }));
            setCoverDesign(snap.cover.cover_design ?? null);
            if (!groups.has('spine') && spineAuto) deriveFromCover({ ...nextCover, cover_design: snap.cover.cover_design }, { aspect: false });
        }
        if (groups.has('shape')) setShape({ ...snap.shape });
        if (groups.has('spine')) {
            setSpine(snap.spine.spine ?? {});
            setSpineColor(snap.spine.spine_color ?? null);
            setSpineAuto(snap.spine.spine_auto ?? true);
        }
        if (groups.has('tags')) setTagIds(snap.tags ?? []);
        setPasteOpen(false);
        toast.success('Valores pegados. Guarda el libro para conservarlos.');
    };

    const handleSave = async (action = 'finish') => {
        if (!form.title.trim()) return toast.error('El título es obligatorio');
        const parsedIsbn = form.isbn13 ? parseIsbn(form.isbn13) : null;
        if (form.isbn13 && !parsedIsbn) return toast.error('El ISBN no es válido');

        const shelfChanged = !isEdit || form.shelf_id !== (initial.shelf_id ?? null);
        const coverChanged = !isEdit || cover.cover_source !== initial.cover_source || cover.cover_ref !== initial.cover_ref || cover.cover_r2_key !== initial.cover_r2_key || (cover.cover_source === 'none' && coverDesign?.bg !== initial.cover_design?.bg);

        let publisherEntry = null;
        let translatorIds = [];
        let authorIds = [];
        let seriesEntry = null;
        const authorNames = splitNames(form.authors);
        try {
            const authorRows = [];
            for (const name of authorNames) {
                const entry = await ensureCatalogEntry({ table: 'authors', workspaceId, name, existing: [...authorEntries, ...authorRows] });
                if (!authorRows.some(item => item.id === entry.id)) authorRows.push(entry);
            }
            authorIds = authorRows.map(entry => entry.id);
            if (form.series_name.trim()) seriesEntry = await ensureCatalogEntry({ table: 'series', workspaceId, name: form.series_name, existing: seriesList });
            if (form.publisher.trim()) publisherEntry = await ensureCatalogEntry({ table: 'publishers', workspaceId, name: form.publisher, existing: publishers });
            const names = splitNames(form.translators);
            const entries = [];
            for (const name of names) {
                const entry = await ensureCatalogEntry({ table: 'translators', workspaceId, name, existing: [...translators, ...entries] });
                if (!entries.some(item => item.id === entry.id)) entries.push(entry);
            }
            translatorIds = entries.map(entry => entry.id);
        } catch (error) {
            return toast.error(error.message ?? 'No se pudo guardar la editorial o los traductores');
        }

        const linkedLibid = bookwormsMatch?.libid ?? bookworms?.libid ?? initial.bookworms_libid ?? null;
        const book = {
            ...(isEdit ? { id: initial.id } : {}),
            title: form.title.trim(),
            subtitle: form.subtitle.trim() || null,
            authors: authorNames,
            series_name: seriesEntry?.name ?? null,
            series_id: seriesEntry?.id ?? null,
            series_index: numberOrNull(form.series_index),
            publisher: publisherEntry?.name ?? null,
            publisher_id: publisherEntry?.id ?? null,
            edition: form.edition.trim() || null,
            edition_year: numberOrNull(form.edition_year),
            original_title: form.original_title.trim() || null,
            original_language: normalizeLanguage(form.original_language),
            published_year: numberOrNull(form.published_year),
            language: normalizeLanguage(form.language),
            pages: numberOrNull(form.pages),
            description: form.description.trim() || null,
            isbn13: parsedIsbn?.isbn13 ?? null,
            isbn10: parsedIsbn?.isbn10 ?? null,
            openlibrary_key: olKey ?? null,
            format: form.format || null,
            condition: form.condition || null,
            notes: form.notes.trim() || null,
            traits: form.traits,
            boxset_name: form.traits.includes('boxset') ? form.boxset_name.trim() || null : null,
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
            bookworms_libid: linkedLibid,
            digital_available: Boolean(linkedLibid),
            spine_color: spineAuto ? (initial.spine_color ?? null) : spineColor,
            spine: { ...spine, manual_color: !spineAuto },
            cover_design: cover.cover_source === 'none' ? coverDesign : null,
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
            if (!page) onOpenChange(false);
            onSaved?.({ id, shelf_id: book.shelf_id, isNew: !isEdit, action });
        } catch (error) {
            toast.error(error.message ?? 'No se pudo guardar');
        }
    };

    const isBusy = save.isPending || setReading.isPending;
    useFloatingBar(page);
    const languageOptions = LANGUAGES.map(language => ({ value: language.name, label: language.name }));
    const readingLabel = READING_OPTIONS.find(option => option.id === (myReading ?? 'none'))?.label;

    const stickyTop = page ? 'top-(--sticky-below,var(--app-header-h))' : 'top-0';
    const panels = {
        ficha: (
            <>
                <IsbnHero value={form.isbn13} onChange={handleIsbn} onScan={() => setIsbnScanOpen(true)} onAutofill={handleAutofill} onReplace={handleReplaceAll} status={autofill.status} summary={autofill.summary} />
                    <FormCard icon={BookOpenTextIcon} title='Libro'>
                        <FieldRow label='Título *'>
                            <Input value={form.title} onChange={event => set('title', event.target.value)} className='h-11 font-merriweather text-base md:text-base' />
                        </FieldRow>
                        <FieldRow label='Subtítulo'>
                            <Input value={form.subtitle} onChange={event => set('subtitle', event.target.value)} />
                        </FieldRow>
                        <FieldRow label='Autores' as='div'>
                            <NameListInput value={form.authors} onChange={value => set('authors', value)} icon={UserIcon} entries={authorEntries} placeholder='Autores' />
                        </FieldRow>
                        <div className='grid grid-cols-[minmax(0,1fr)_9rem] gap-3'>
                            <FieldRow label='Serie' as='div'>
                                <ComboField value={form.series_name} onChange={value => set('series_name', value)} options={seriesList.map(item => item.name)} placeholder='Sin serie' clearLabel='Quitar serie' />
                            </FieldRow>
                            <FieldRow label='Volumen'>
                                <StepperInput className='h-9 w-full' min={0} max={999} placeholder='—' value={form.series_index === '' || form.series_index == null ? null : Number(form.series_index)} onChange={value => set('series_index', value)} />
                            </FieldRow>
                        </div>
                    </FormCard>

                    <FormCard icon={BuildingsIcon} title='Edición'>
                        <FieldRow label='Editorial' as='div'>
                            <ComboField value={form.publisher} onChange={value => set('publisher', value)} options={publishers.map(item => item.name)} placeholder='Sin editorial' clearLabel='Quitar editorial' />
                        </FieldRow>
                        <FieldGrid>
                            <FieldRow label='Edición'>
                                <Input value={form.edition} onChange={event => set('edition', event.target.value)} placeholder='2.ª ed., bolsillo…' />
                            </FieldRow>
                            <FieldRow label='Año de la edición'>
                                <StepperInput className='h-9 w-full' min={0} max={2100} placeholder='—' initial={new Date().getFullYear()} value={form.edition_year === '' || form.edition_year == null ? null : Number(form.edition_year)} onChange={value => set('edition_year', value)} />
                            </FieldRow>
                            <FieldRow label='Año de publicación'>
                                <StepperInput className='h-9 w-full' min={-3000} max={2100} placeholder='—' initial={new Date().getFullYear()} value={form.published_year === '' || form.published_year == null ? null : Number(form.published_year)} onChange={value => set('published_year', value)} />
                            </FieldRow>
                            <FieldRow label='Idioma' as='div'>
                                <OptionSelect icon={TranslateIcon} value={form.language} options={languageOptions} onChange={value => set('language', value)} clearLabel='Sin idioma' placeholder='Elegir' />
                            </FieldRow>
                        </FieldGrid>
                        <FieldRow label='Traductores' as='div'>
                            <NameListInput value={form.translators} onChange={value => set('translators', value)} icon={TranslateIcon} entries={translators} placeholder='Traductores' />
                        </FieldRow>
                        <FieldGrid>
                            <FieldRow label='Título original'>
                                <Input value={form.original_title} onChange={event => set('original_title', event.target.value)} />
                            </FieldRow>
                            <FieldRow label='Idioma original' as='div'>
                                <OptionSelect icon={TranslateIcon} value={form.original_language} options={languageOptions} onChange={value => set('original_language', value)} clearLabel='Sin idioma' placeholder='Elegir' />
                            </FieldRow>
                        </FieldGrid>
                    </FormCard>

                    <FormCard icon={PackageIcon} title='Mi ejemplar'>
                        <FieldGrid>
                            <FieldRow label='Estado' as='div'>
                                <OptionSelect value={form.status} options={STATUS_OPTIONS} onChange={value => set('status', value)} />
                            </FieldRow>
                            <FieldRow label='Copias' as='div'>
                                <StepperInput className='h-9 w-full' min={1} value={Math.max(1, Number(form.quantity) || 1)} onChange={value => set('quantity', value)} />
                            </FieldRow>
                            <FieldRow label='Formato' as='div'>
                                <OptionSelect value={form.format} options={optionsFor('format')} onChange={value => set('format', value)} clearLabel='Sin definir' placeholder='Elegir' />
                            </FieldRow>
                            <FieldRow label='Condición' as='div'>
                                <OptionSelect value={form.condition} options={optionsFor('condition')} onChange={value => set('condition', value)} clearLabel='Sin definir' placeholder='Elegir' />
                            </FieldRow>
                            <FieldRow label='Precio'>
                                <InputGroup>
                                    <InputGroupAddon>
                                        <InputGroupText>$</InputGroupText>
                                    </InputGroupAddon>
                                    <InputGroupInput type='number' inputMode='decimal' min={0} step='0.01' className='[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none' value={form.purchase_price} onChange={event => set('purchase_price', event.target.value)} placeholder='Opcional' />
                                    <InputGroupAddon align='inline-end'>
                                        <InputGroupText>mxn</InputGroupText>
                                    </InputGroupAddon>
                                </InputGroup>
                            </FieldRow>
                            <FieldRow label='Adquirido' as='div'>
                                <DatePicker clearable value={form.acquired_at} onChange={value => set('acquired_at', value)} max={new Date().toISOString().slice(0, 10)} />
                            </FieldRow>
                        </FieldGrid>
                        <FieldRow label='Ubicación' as='div'>
                            <LocationPicker value={form.shelf_id} onChange={value => set('shelf_id', value)} />
                        </FieldRow>
                        <FieldRow label='Rasgos' as='div'>
                            <div className='flex flex-col gap-2'>
                                <TraitPicker value={form.traits} onChange={value => set('traits', value)} />
                                {form.traits.includes('boxset') && <Input value={form.boxset_name} onChange={event => set('boxset_name', event.target.value)} placeholder='Nombre del boxset' />}
                            </div>
                        </FieldRow>
                        <FieldRow label='Mi lectura' as='div'>
                            <div className='flex flex-wrap items-center gap-3'>
                                <IconSegments value={myReading ?? 'none'} options={READING_OPTIONS} onChange={value => setMyReading(value === 'none' ? null : value)} />
                                <span className='text-xs text-muted-foreground'>{readingLabel}</span>
                            </div>
                        </FieldRow>
                    </FormCard>

                    <FormCard icon={TagIcon} title='Etiquetas y notas'>
                        <TagPicker value={tagIds} onChange={setTagIds} suggestions={tagSuggestions} />
                        <FieldRow label='Notas'>
                            <Textarea rows={3} value={form.notes} onChange={event => set('notes', event.target.value)} />
                        </FieldRow>
                    </FormCard>

            </>
        ),
        diseno: (
            <>
                    <FormCard icon={ImageSquareIcon} title='Portada' className='relative' {...coverDrop.dropProps}>
                        {coverDrop.isOver && (
                            <div className='flex-center pointer-events-none absolute -inset-px z-10 rounded-2xl border-2 border-dashed border-brand bg-brand/10 text-sm font-medium text-brand backdrop-blur-md'>Suelta la imagen para subirla</div>
                        )}
                        <CoverPanel
                            cover={cover}
                            choices={coverChoices}
                            title={form.title}
                            bookId={bookId}
                            isUploading={isUploading}
                            onPick={pickCover}
                            onUpload={handleUpload}
                            onSearch={() => setOlSearchOpen(true)}
                            onExtract={() => setExtractorOpen(true)}
                            onCrop={() => setCropOpen(true)}
                            onReviewed={checked => setCover(current => ({ ...current, cover_ai_reviewed: checked }))}
                            onRevert={handleRevertAi}
                        />
                    </FormCard>

                    {cover.cover_source === 'none' && (
                        <FormCard icon={PaletteIcon} title='Diseño de portada'>
                            <CoverDesigner book={coverBook} design={coverDesign} onChange={setCoverDesign} />
                        </FormCard>
                    )}

                    <FormCard icon={RulerIcon} title='Formato y medidas'>
                        <div className='flex flex-wrap items-center gap-2'>
                            <IconSegments
                                value={shape.cover_shape}
                                options={SHAPE_OPTIONS}
                                onChange={id => setShape(current => ({ ...current, cover_shape: id, cover_aspect: SHAPES[id].aspect ?? current.cover_aspect }))}
                            />
                            <PillToggle active={false} icon={MagicWandIcon} onClick={autoShape}>
                                Auto
                            </PillToggle>
                            <span className='text-xs text-muted-foreground tabular-nums'>
                                Aspect: {Number(shape.cover_aspect || 2 / 3).toFixed(3)}
                            </span>
                        </div>
                        {shape.cover_shape === 'free' && (
                            <FieldRow label='Proporción' as='div'>
                                <NumberScrubber wrapperClassName='w-full' className='w-full' min={0.25} max={4} step={0.01} value={shape.cover_aspect ?? ''} onChange={value => setShapeKey('cover_aspect', value)} />
                            </FieldRow>
                        )}
                        <SizePicker value={shape.size_class} onChange={value => setShapeKey('size_class', value)} />
                        <FieldGrid cols={2}>
                            {[
                                ['height_mm', 'Alto (mm)', 450, 5],
                                ['width_mm', 'Ancho (mm)', 350, 5],
                            ].map(([key, label, max, sens]) => (
                                <FieldRow key={key} label={label} as='div'>
                                    <NumberScrubber wrapperClassName='w-full' className='w-full' min={0} max={max} step={1} scrubSensitivity={sens > 1 ? 1 : 0.5} value={shape[key] ?? ''} onChange={value => setShapeKey(key, value)} />
                                </FieldRow>
                            ))}
                        </FieldGrid>
                    </FormCard>

                    <FormCard icon={BookIcon} title='Lomo'>
                        <SpineDesigner book={spineBook} spine={spine} onSpine={setSpine} depth={shape.depth_mm ?? ''} onDepth={value => setShapeKey('depth_mm', value)} spineColor={spineColor} spineAuto={spineAuto} onSpineColor={setSpineColor} onSpineAuto={auto => { setSpineAuto(auto); if (auto) computeSpineColor({ id: bookId, title, cover_design: coverDesign, ...cover }).then(setSpineColor); }} />
                    </FormCard>
            </>
        ),
        contenido: (
            <>
                    <FormCard icon={TextAlignLeftIcon} title='Descripción'>
                        <Textarea rows={5} value={form.description} onChange={event => set('description', event.target.value)} />
                    </FormCard>

                    <FormCard icon={HashIcon} title='Páginas'>
                        <FieldRow as='div'>
                            <StepperInput className='h-9 w-full' min={0} max={20000} step={10} initial={100} placeholder='—' value={form.pages === '' || form.pages == null ? null : Number(form.pages)} onChange={value => set('pages', value)} />
                        </FieldRow>
                    </FormCard>

                    <FormCard icon={ListNumbersIcon} title='Índice' aside={contents.length > 0 ? contents.length : null}>
                        <ContentsEditor contents={contents} onChange={setContents} />
                    </FormCard>
            </>
        ),
    };

    const formBody = (
        <div data-block='BookFormBody' aria-busy={isBusy} className={cn('flex flex-col gap-4 transition-opacity', { 'pointer-events-none opacity-60 select-none': isBusy })}>
            <div className='grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start'>
                <div className={cn('flex justify-center lg:sticky', page ? 'lg:top-[calc(var(--sticky-below,var(--app-header-h))+2rem)]' : 'lg:top-8')}>
                    <div ref={setCoverEl} className='w-32 sm:w-40 lg:w-full lg:max-w-56'>
                        <CoverPreview book={spineBook} coverBook={coverBook} isUploading={isUploading} />
                    </div>
                </div>

                <div className='flex min-w-0 flex-col gap-4'>
                    <Tabs value={tab} onValueChange={setTab} className={cn('sticky z-20 -mx-4 gap-0 border-b border-border bg-background px-4 pt-2 sm:mx-0 sm:px-0', stickyTop)}>
                        <div className='flex items-center gap-2'>
                            <button
                                type='button'
                                aria-label='Ver portada'
                                onClick={() => setCoverOpen(true)}
                                className={cn('mb-2 w-0 shrink-0 overflow-hidden rounded-[0.3rem] opacity-0 transition-all duration-200 lg:hidden', { 'w-8 opacity-100': coverHidden })}
                            >
                                <BookCover book={coverBook} className='rounded-[0.3rem]' />
                            </button>
                            <TabsList variant='line' className='h-10 flex-1 justify-start gap-5 p-0'>
                                {TABS.map(({ id, label, icon: Icon }) => (
                                    <TabsTrigger key={id} value={id} className='h-full flex-none gap-1.5 px-0.5 text-sm data-active:text-foreground'>
                                        <Icon />
                                        {label}
                                    </TabsTrigger>
                                ))}
                            </TabsList>
                        </div>
                    </Tabs>
                    {panels[tab]}
                </div>
            </div>

            <Drawer open={coverOpen} onOpenChange={setCoverOpen}>
                <DrawerContent>
                    <DrawerHeader>
                        <DrawerTitle className='font-merriweather'>{title}</DrawerTitle>
                    </DrawerHeader>
                    <div className='mx-auto w-3/4 max-w-xs pb-8'>
                        <BookCover book={coverBook} size={PHOTO_SIZE.LIGHTBOX} className='rounded-md ring-1 shadow-black/30 ring-black/10' />
                    </div>
                </DrawerContent>
            </Drawer>
        </div>
    );

    // Copiar / pegar valores: one menu (dropdown on desktop, drawer on mobile) on the title's line.
    const valuesControls = (
        <ResponsiveDropdownMenu>
            <ResponsiveDropdownMenuTrigger render={<Button type='button' variant='outline' size='icon' aria-label='Copiar y pegar valores' />}>
                <DotsThreeVerticalIcon weight='bold' />
            </ResponsiveDropdownMenuTrigger>
            <ResponsiveDropdownMenuContent align='end'>
                <ResponsiveDropdownMenuItem onClick={handleCopyValues}>
                    <CopyIcon /> Copiar valores
                </ResponsiveDropdownMenuItem>
                <ResponsiveDropdownMenuItem disabled={!clipboard} onClick={() => setPasteOpen(true)}>
                    <ClipboardTextIcon /> Pegar valores
                </ResponsiveDropdownMenuItem>
            </ResponsiveDropdownMenuContent>
        </ResponsiveDropdownMenu>
    );

    const heading = isEdit ? 'Editar libro' : page ? 'Nuevo libro' : 'Revisar y guardar';
    const cancel = onCancel ?? (() => onOpenChange(false));
    // In the scan flow there is ONE save button; what it does afterwards (scan another / finish) is a device setting.
    const [scanSaveMode] = useSettings('scanSaveMode', 'scan');
    const saveButtons = className =>
        scanMode ? (
            <Button type='button' className={className} onClick={() => handleSave(scanSaveMode)} disabled={isBusy}>
                {isBusy ? <Spinner data-icon='inline-start' /> : scanSaveMode === 'scan' ? <BarcodeIcon data-icon='inline-start' /> : <FloppyDiskIcon data-icon='inline-start' />}
                {isBusy ? 'Guardando…' : scanSaveMode === 'scan' ? 'Guardar y escanear otro' : 'Guardar y terminar'}
            </Button>
        ) : (
            <Button type='button' className={className} onClick={() => handleSave()} disabled={isBusy}>
                {isBusy ? <Spinner data-icon='inline-start' /> : <FloppyDiskIcon data-icon='inline-start' />}
                {isBusy ? 'Guardando…' : 'Guardar'}
            </Button>
        );
    const saveButton = saveButtons();

    return (
        <>
            {page && (
                <div data-block='BookFormPage' className='mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pb-4'>
                    <PageHeader
                        trail={trail}
                        title={heading}
                        actions={
                            <>
                                <div className='hidden items-center gap-2 md:flex'>
                                    <Button type='button' variant='ghost' onClick={cancel}>
                                        Cancelar
                                    </Button>
                                    {saveButton}
                                </div>
                                {valuesControls}
                            </>
                        }
                    />
                    {formBody}
                    <div className='sticky bottom-(--bottom-nav-h,5rem) z-10 -mx-4 -mb-4 flex gap-2 border-t bg-background px-4 pt-2 pb-2 md:hidden'>
                        <Button type='button' variant='outline' onClick={cancel}>
                            Cancelar
                        </Button>
                        {saveButtons('flex-1')}
                    </div>
                </div>
            )}
            {!page && (
                <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
                    <ResponsiveDialogContent data-block='BookFormSheet' className='max-h-[92dvh] sm:max-w-3xl'>
                        <ResponsiveDialogHeader>
                            <div className='flex items-center justify-between gap-2'>
                                <ResponsiveDialogTitle className='font-merriweather'>{heading}</ResponsiveDialogTitle>
                                {valuesControls}
                            </div>
                        </ResponsiveDialogHeader>

                        <div className='flex max-h-[68dvh] flex-col gap-4 overflow-y-auto px-4 pb-2 sm:px-0'>{formBody}</div>

                        <ResponsiveDialogFooter className='flex-row sm:justify-end'>
                            {!scanMode && (
                                <Button type='button' variant='outline' onClick={cancel}>
                                    Cancelar
                                </Button>
                            )}
                            {saveButtons('flex-1 sm:flex-none')}
                        </ResponsiveDialogFooter>
                    </ResponsiveDialogContent>
                </ResponsiveDialog>
            )}

            <BookPasteDialog open={pasteOpen} onOpenChange={setPasteOpen} snapshot={clipboard} onApply={handlePasteValues} />
            <OpenLibraryCoverSearchDialog
                open={olSearchOpen}
                onOpenChange={setOlSearchOpen}
                initialQuery={[form.title, splitNames(form.authors)[0]].filter(Boolean).join(' ')}
                onPick={choice => {
                    setCustomCovers(current => (current.some(item => item.ref === choice.ref) ? current : [...current, choice]));
                    pickCover(choice);
                }}
            />
            <IsbnScanDialog
                open={isbnScanOpen}
                onOpenChange={setIsbnScanOpen}
                onIsbn={isbn => {
                    handleIsbn(isbn);
                }}
            />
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
