const STORAGE_KEY = 'books:invite-links';

const getAll = () => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch {
        return {};
    }
};

const setAll = all => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {}
};

// Remembers which library an invite token led to, so revisiting the same /invite/$token later
// still works as a shortcut into it even after the invite row expired, ran out or was deleted:
// the token becomes a bookmark, not a fresh grant.
export const inviteLinks = {
    get: token => getAll()[token] ?? null,
    set: (token, workspaceId) => {
        const all = getAll();
        all[token] = workspaceId;
        setAll(all);
    },
    remove: token => {
        const all = getAll();
        delete all[token];
        setAll(all);
    },
};
