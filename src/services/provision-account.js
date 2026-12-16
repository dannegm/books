const PENDING_IDENTITY_KEY = 'books:pending-identity';

// Stashed by the login page right before signInWithOtp(), so the
// pregenerated name/color/gender/avatar the user saw becomes their actual
// profile — read here regardless of which caller wins the race between the
// page's own await and AuthProvider's automatic call.
export const setPendingIdentity = identity => {
    sessionStorage.setItem(PENDING_IDENTITY_KEY, JSON.stringify(identity));
};

const popPendingIdentity = () => {
    const raw = sessionStorage.getItem(PENDING_IDENTITY_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_IDENTITY_KEY);
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
};

const CONDITION_OPTIONS = ['Nuevo', 'Como nuevo', 'Muy bueno', 'Bueno', 'Aceptable', 'Desgastado', 'Dañado', 'Vintage'];

const FORMAT_OPTIONS = ['Tapa dura', 'Tapa blanda', 'Bolsillo', 'Otro'];

// Call on every authenticated session (AuthProvider on any session event),
// not only right after signup — with email codes there is no session (and no
// auth.uid() for RLS) until the user verifies. Idempotent: it only creates
// the profile when it doesn't exist yet.
//
// Deliberately does NOT create a workspace — workspaces only come from an
// explicit user action (the "Crear biblioteca" empty state) or from claiming
// an invite link. A profile with zero workspaces is a normal state.
export const ensureAccountProvisioned = async (supabase, user) => {
    const { data: profile } = await supabase
        .from('profiles')
        .select('uuid')
        .eq('uuid', user.id)
        .maybeSingle();

    if (profile) return;

    const pending = popPendingIdentity();
    await supabase.from('profiles').insert({
        uuid: user.id,
        name: pending?.name ?? user.email.split('@')[0],
        email: user.email,
        gender: pending?.gender ?? (Math.random() < 0.5 ? 'male' : 'female'),
        avatar_seed: pending?.avatarSeed ?? user.id,
        ...(pending?.color ? { color: pending.color } : {}),
    });
};

// Every workspace, wherever it's created from, gets the same seeded
// condition/format option lists.
export const seedWorkspaceOptionLists = async (supabase, workspaceId) => {
    await supabase.from('option_lists').insert([
        ...CONDITION_OPTIONS.map((value, index) => ({
            workspace_id: workspaceId,
            field: 'condition',
            value,
            sort_order: index + 1,
        })),
        ...FORMAT_OPTIONS.map((value, index) => ({
            workspace_id: workspaceId,
            field: 'format',
            value,
            sort_order: index + 1,
        })),
    ]);
};
