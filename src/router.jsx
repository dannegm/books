import { createRootRoute, createRoute, createRouter, lazyRouteComponent, Outlet } from '@tanstack/react-router';
import { Providers } from '@/providers/providers';
import { AppShell } from '@/components/layout/app-shell';
import { HomePage } from '@/pages/home';
import { LoginPage } from '@/pages/login';
import { InvitePage } from '@/pages/invite';
import { SettingsPage } from '@/pages/settings';
import { SettingsDevicePage } from '@/pages/settings-device';
import { ProfilePage } from '@/pages/profile';
import { WorkspacesPage } from '@/pages/workspaces';
import { WorkspaceNewPage } from '@/pages/workspace-new';
import { WorkspaceDetailPage } from '@/pages/workspace-detail';
import { AdminOverviewPage } from '@/pages/admin-overview';
import { StatsPage } from '@/pages/stats';
import { BookEditPage, BookNewPage } from '@/pages/book-edit';
import { WishlistPage } from '@/pages/wishlist';
import { SearchPage } from '@/pages/search';
import { BookDetailPage } from '@/pages/book-detail';
import { AuthorPage, SeriePage, TagPage } from '@/pages/collection';
import { PublisherPage, TranslatorPage } from '@/pages/catalog';
import { CollaboratorsPage } from '@/pages/collaborators';
import { WorkspaceSettingsPage } from '@/pages/workspace-settings';
import { AdminLayout } from '@/pages/admin-layout';
import { AdminSettingsPage } from '@/pages/admin-settings';
import { AdminUsersPage } from '@/pages/admin-users';
import { AdminWorkspacesPage } from '@/pages/admin-workspaces';
import { NotFoundPage } from '@/pages/not-found';

const rootRoute = createRootRoute({
    component: () => (
        <Providers>
            <Outlet />
        </Providers>
    ),
    notFoundComponent: NotFoundPage,
});

const loginRoute = createRoute({ getParentRoute: () => rootRoute, path: '/login', component: LoginPage });
const inviteRoute = createRoute({ getParentRoute: () => rootRoute, path: '/invite/$token', component: InvitePage });

const shellRoute = createRoute({ getParentRoute: () => rootRoute, id: 'shell', component: AppShell });

const child = (path, component, extra = {}) => createRoute({ getParentRoute: () => shellRoute, path, component, ...extra });

const homeRoute = child('/', HomePage);
// Heavy pages (camera scanner, drag-and-drop editor) load on demand.
const scanRoute = child('/scan', lazyRouteComponent(() => import('@/pages/scan'), 'ScanPage'), {
    validateSearch: search => ({ status: search.status === 'wishlist' ? 'wishlist' : undefined }),
});
const wishlistRoute = child('/wishlist', WishlistPage);
const searchRoute = child('/search', SearchPage);
const deckRoute = child('/deck', lazyRouteComponent(() => import('@/pages/deck'), 'DeckPage'));
const settingsRoute = child('/settings', SettingsPage);
const settingsDeviceRoute = child('/settings/device', SettingsDevicePage);
const profileRoute = child('/profile', ProfilePage);
const workspacesRoute = child('/workspaces', WorkspacesPage);
const statsRoute = child('/stats', StatsPage);
const bookRoute = child('/book/$id', BookDetailPage);
const bookNewRoute = child('/book/new', BookNewPage, { validateSearch: search => ({ status: search.status === 'wishlist' ? 'wishlist' : undefined }) });
const bookEditRoute = child('/book/$id/edit', BookEditPage);
const standRoute = child('/stand/$id', lazyRouteComponent(() => import('@/pages/stand'), 'StandPage'));
const standEditRoute = child('/stand/$id/edit', lazyRouteComponent(() => import('@/pages/stand-edit'), 'StandEditPage'));
const standDesignRoute = child('/stand/$id/design', lazyRouteComponent(() => import('@/pages/stand-design'), 'StandDesignPage'));
const authorRoute = child('/author/$key', AuthorPage);
const serieRoute = child('/serie/$key', SeriePage);
const tagRoute = child('/tag/$id', TagPage);
const collaboratorsRoute = child('/collaborators', CollaboratorsPage);
const workspaceSettingsRoute = child('/workspace/settings', WorkspaceSettingsPage);
const workspaceNewRoute = child('/workspace/new', WorkspaceNewPage);
const workspaceDetailRoute = child('/workspace/$id', WorkspaceDetailPage);
// Admin mode: /admin is a gated layout (tabs); /admin alone is the overview.
const adminRoute = child('/admin', AdminLayout);
const adminChild = (path, component) => createRoute({ getParentRoute: () => adminRoute, path, component });
const adminIndexRoute = adminChild('/', AdminOverviewPage);
const adminUsersRoute = adminChild('/users', AdminUsersPage);
const adminWorkspacesRoute = adminChild('/workspaces', AdminWorkspacesPage);
const adminSettingsRoute = adminChild('/settings', AdminSettingsPage);
const publisherRoute = child('/publisher/$id', PublisherPage);
const translatorRoute = child('/translator/$id', TranslatorPage);

const routeTree = rootRoute.addChildren([
    loginRoute,
    inviteRoute,
    shellRoute.addChildren([homeRoute, scanRoute, wishlistRoute, searchRoute, deckRoute, settingsRoute, settingsDeviceRoute, profileRoute, workspacesRoute, statsRoute, bookRoute, bookNewRoute, bookEditRoute, standRoute, standEditRoute, standDesignRoute, authorRoute, serieRoute, tagRoute, publisherRoute, translatorRoute, collaboratorsRoute, workspaceSettingsRoute, workspaceNewRoute, workspaceDetailRoute, adminRoute.addChildren([adminIndexRoute, adminWorkspacesRoute, adminUsersRoute, adminSettingsRoute])]),
]);

export const router = createRouter({ routeTree });
