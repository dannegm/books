import { ArchiveIcon, BandaidsIcon, BookBookmarkIcon, BookmarkSimpleIcon, GiftIcon, HeartIcon, MedalIcon, NotePencilIcon, PackageIcon, PaintBrushIcon, PenNibIcon, SealCheckIcon, ShieldIcon, SkullIcon } from '@phosphor-icons/react';

// Special traits of one physical copy (books.traits text[] holds the ids). `badge`: shown as a tiny icon on the
// cover in grids, because it changes how you treat the copy; the rest only show in the detail page and the form.
export const BOOK_TRAITS = [
    { id: 'signed', label: 'Autografiado', icon: PenNibIcon, badge: true },
    { id: 'damaged', label: 'Dañado', icon: BandaidsIcon, badge: true },
    { id: 'dust_jacket', label: 'Con sobrecubierta', icon: ShieldIcon },
    { id: 'bookmark', label: 'Con separador', icon: BookmarkSimpleIcon },
    { id: 'slipcase', label: 'Con estuche (case)', icon: PackageIcon },
    { id: 'boxset', label: 'Parte de un boxset', icon: ArchiveIcon, badge: true },
    { id: 'annotated', label: 'Con anotaciones', icon: NotePencilIcon },
    { id: 'extras', label: 'Contenido extra', icon: GiftIcon },
    { id: 'dedication', label: 'Con dedicatoria', icon: HeartIcon },
    { id: 'first_edition', label: 'Primera edición', icon: MedalIcon, badge: true },
    { id: 'limited', label: 'Edición limitada', icon: SealCheckIcon },
    { id: 'sprayed_edges', label: 'Cantos decorados', icon: PaintBrushIcon },
    { id: 'pirated', label: 'Pirata', icon: SkullIcon, badge: true },
    { id: 'ribbon', label: 'Con cinta marcapáginas', icon: BookBookmarkIcon },
];

export const TRAITS_BY_ID = new Map(BOOK_TRAITS.map(trait => [trait.id, trait]));

export const traitsOf = book => (book.traits ?? []).map(id => TRAITS_BY_ID.get(id)).filter(Boolean);
