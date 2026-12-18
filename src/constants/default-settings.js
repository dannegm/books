// Grows as features need local settings — nothing is pre-declared beyond
// what's actually in use. useSettings() paths are dot-notation, so a key can
// be flat or a nested object grouping a feature's settings.
export const defaultSettings = {
    theme: 'system', // 'system' | 'light' | 'dark'
    debug: false,
    // src/ui/sidebar.jsx's SidebarProvider expanded/collapsed (icon-only) state.
    sidebarOpen: true,
    // The active workspace (library). null until the user has picked or created one.
    workspaceId: null,
    // Library display mode, shared by every tab and the stand views (plan §8.3).
    libraryDisplay: 'cover', // 'cover' | 'list' | 'spine'
    // What the scan form's single save button does next: 'scan' (back to the scanner) | 'finish' (open the book).
    scanSaveMode: 'scan',
    // "Copiar valores" from a book form, waiting to be pasted into another (helpers/book-clipboard.js).
    bookClipboard: null,
    // Ids of the libreros folded on the home's Stands tab (this device).
    collapsedStands: [],
    // Bring-your-own-key AI config (src/services/ai.js, Ajustes). Never synced to the DB: it lives
    // in this browser only. `keys` is per provider so switching doesn't discard another token.
    ai: {
        provider: 'openrouter',
        model: '',
        keys: {},
    },
    // src/components/debug/breakpoint-indicator.jsx, configured on /admin/settings (this device only).
    debugTools: {
        breakpointIndicator: {
            enabled: false,
            position: 'bottom-right',
        },
    },
};
