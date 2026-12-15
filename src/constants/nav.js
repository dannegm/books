import { BooksIcon, BarcodeIcon, CardsIcon, ChartBarIcon, GearIcon, HeartIcon, ShieldCheckIcon, UsersIcon, BuildingsIcon, SquaresFourIcon } from '@phosphor-icons/react';

// `match(pathname, view)` decides the active row. `view` = the home's ?view= value, so
// "Etiquetas" (home, view=tags) and "Libros" (home, any other view) don't light up together.
const onHome = pathname => pathname === '/' || pathname.startsWith('/tag/');

// Sidebar (desktop): primary (daily actions) / library (insights + organisation) / account / admin. `label` on the group feeds the group heading.
export const SIDEBAR_MAIN = [
    { to: '/', label: 'Libros', icon: BooksIcon, match: onHome },
    { to: '/scan', label: 'Escanear', icon: BarcodeIcon, match: pathname => pathname.startsWith('/scan') },
    { to: '/deck', label: 'Calificar', icon: CardsIcon, match: pathname => pathname.startsWith('/deck') },
    { to: '/wishlist', label: 'Deseos', icon: HeartIcon, match: pathname => pathname.startsWith('/wishlist') },
];

export const SIDEBAR_LIBRARY = [
    { to: '/stats', label: 'Estadísticas', icon: ChartBarIcon, match: pathname => pathname.startsWith('/stats') },
    { to: '/collaborators', label: 'Colaboradores', icon: UsersIcon, match: pathname => pathname.startsWith('/collaborators') },
];

export const SIDEBAR_ACCOUNT = [{ to: '/settings', label: 'Ajustes', icon: GearIcon, match: pathname => ['/settings', '/profile', '/workspace'].some(prefix => pathname.startsWith(prefix)) }];

export const SIDEBAR_ADMIN = [
    { to: '/admin', label: 'Resumen', icon: SquaresFourIcon, match: pathname => pathname === '/admin' || pathname === '/admin/' },
    { to: '/admin/users', label: 'Usuarios', icon: ShieldCheckIcon, match: pathname => pathname.startsWith('/admin/users') },
    { to: '/admin/workspaces', label: 'Bibliotecas', icon: BuildingsIcon, match: pathname => pathname.startsWith('/admin/workspaces') },
    { to: '/admin/settings', label: 'Ajustes admin', icon: GearIcon, match: pathname => pathname.startsWith('/admin/settings') },
];

// Mobile bottom nav: 5 slots, Escanear in the centre as the prominent action (`primary: true`).
export const BOTTOM_NAV_ITEMS = [
    { to: '/', label: 'Libros', icon: BooksIcon, exact: true },
    { to: '/wishlist', label: 'Deseos', icon: HeartIcon },
    { to: '/scan', label: 'Escanear', icon: BarcodeIcon, primary: true },
    { to: '/deck', label: 'Calificar', icon: CardsIcon },
    { to: '/settings', label: 'Ajustes', icon: GearIcon, also: ['/profile', '/workspace', '/collaborators', '/admin'] },
];

// Section name for the top bar: the first sidebar row that matches the current route.
export const sectionLabel = (pathname, view) => {
    const all = [...SIDEBAR_MAIN, ...SIDEBAR_LIBRARY, ...SIDEBAR_ACCOUNT, ...SIDEBAR_ADMIN];
    if (pathname.startsWith('/admin')) return 'Administración';
    if (pathname.startsWith('/collaborators')) return 'Colaboradores';
    return all.find(item => item.match(pathname, view))?.label ?? 'Libros';
};
