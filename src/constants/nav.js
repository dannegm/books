import { BooksIcon, BarcodeIcon, CardsIcon, ChartBarIcon, GearIcon, HeartIcon, ShieldCheckIcon, TagIcon, UsersIcon, BuildingsIcon, SquaresFourIcon } from '@phosphor-icons/react';

// `match(pathname, view)` decides the active row. `view` = the home's ?view= value, so
// "Etiquetas" (home, view=tags) and "Libros" (home, any other view) don't light up together.
const onHome = (pathname, view) => pathname === '/' && view !== 'tags';

// Sidebar (desktop), same grouping idea as stuffbox: primary links, then library tools, then admin.
export const SIDEBAR_MAIN = [
    { to: '/', label: 'Libros', icon: BooksIcon, match: onHome },
    { to: '/scan', label: 'Escanear', icon: BarcodeIcon, match: pathname => pathname.startsWith('/scan') },
    { to: '/deck', label: 'Calificar', icon: CardsIcon, match: pathname => pathname.startsWith('/deck') },
    { to: '/wishlist', label: 'Deseos', icon: HeartIcon, match: pathname => pathname.startsWith('/wishlist') },
];

export const SIDEBAR_LIBRARY = [
    { to: '/stats', label: 'Estadísticas', icon: ChartBarIcon, match: pathname => pathname.startsWith('/stats') },
    { to: '/', search: { view: 'tags' }, label: 'Etiquetas', icon: TagIcon, match: (pathname, view) => pathname === '/' && view === 'tags' || pathname.startsWith('/tag/') },
    { to: '/collaborators', label: 'Colaboradores', icon: UsersIcon, match: pathname => pathname.startsWith('/collaborators') },
    { to: '/settings', label: 'Ajustes', icon: GearIcon, match: pathname => ['/settings', '/profile', '/workspace'].some(prefix => pathname.startsWith(prefix)) },
];

export const SIDEBAR_ADMIN = [
    { to: '/admin', label: 'Resumen', icon: SquaresFourIcon, match: pathname => pathname === '/admin' || pathname === '/admin/' },
    { to: '/admin/users', label: 'Usuarios', icon: ShieldCheckIcon, match: pathname => pathname.startsWith('/admin/users') },
    { to: '/admin/workspaces', label: 'Bibliotecas', icon: BuildingsIcon, match: pathname => pathname.startsWith('/admin/workspaces') },
    { to: '/admin/settings', label: 'Ajustes admin', icon: GearIcon, match: pathname => pathname.startsWith('/admin/settings') },
];

// Mobile bottom nav has room for 5.
export const BOTTOM_NAV_ITEMS = [
    { to: '/', label: 'Libros', icon: BooksIcon, exact: true },
    { to: '/scan', label: 'Escanear', icon: BarcodeIcon },
    { to: '/deck', label: 'Calificar', icon: CardsIcon },
    { to: '/wishlist', label: 'Deseos', icon: HeartIcon },
    { to: '/settings', label: 'Ajustes', icon: GearIcon, also: ['/profile', '/workspace', '/collaborators', '/admin'] },
];
