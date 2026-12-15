import { BooksIcon, CardsIcon, HeartIcon, BarcodeIcon, GearIcon } from '@phosphor-icons/react';

// Mobile bottom nav + desktop sidebar share this list. Stands is a tab of the
// home, not a nav item.
export const NAV_ITEMS = [
    { to: '/', label: 'Estantería', icon: BooksIcon, exact: true },
    { to: '/scan', label: 'Escanear', icon: BarcodeIcon },
    { to: '/deck', label: 'Calificar', icon: CardsIcon },
    { to: '/wishlist', label: 'Deseos', icon: HeartIcon },
    { to: '/settings', label: 'Ajustes', icon: GearIcon },
];
