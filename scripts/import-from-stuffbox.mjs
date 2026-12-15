// Imports the books under one stuffbox location (and all its sub-locations) into `books`.
// Read-only on stuffbox. Dry-run by default: it prints the plan and writes nothing.
//
//   pnpm import:stuffbox --location=<stuffbox location id> [--workspace=<books workspace id>]          (dry run)
//   pnpm import:stuffbox --location=... --workspace=... --apply [--copy-photos] [--stand-name="Sala"]
//
// Uses the same credentials as the app (VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY): it
// signs you in with an email code, so RLS applies exactly as in the app (you must be a member of
// both workspaces). No service role key needed. With --copy-photos it also uses the R2_* vars.
// Re-running is safe: items already imported are skipped.
import readline from 'node:readline/promises';
import { createClient } from '@supabase/supabase-js';
import { CopyObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { nanoid } from 'nanoid';
import { parseIsbn } from '../src/helpers/isbn.js';

const args = Object.fromEntries(
    process.argv.slice(2).map(arg => {
        const [key, ...rest] = arg.replace(/^--/, '').split('=');
        return [key, rest.length ? rest.join('=') : true];
    }),
);

const fail = message => {
    console.error(`\n✖ ${message}\n`);
    process.exit(1);
};

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !publishableKey) fail('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en .env.');
if (!args.location) fail('Falta --location=<id de la location raíz de stuffbox>.');

// Sign in with the email OTP flow so every query runs as you (RLS), like in the app.
const login = async () => {
    const auth = createClient(url, publishableKey, { auth: { persistSession: false } }).auth;
    const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
    const email = (args.email && String(args.email)) || (await prompt.question('Correo de tu cuenta: ')).trim();
    const sent = await auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (sent.error) fail(`No se pudo enviar el código: ${sent.error.message}`);
    const token = (await prompt.question('Código que llegó a tu correo: ')).trim();
    prompt.close();
    const verified = await auth.verifyOtp({ email, token, type: 'email' });
    if (verified.error) fail(`Código inválido: ${verified.error.message}`);
    return verified.data.session.access_token;
};
const accessToken = await login();

const make = schema =>
    createClient(url, publishableKey, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${accessToken}` } }, db: { schema } });
const stuffbox = make('stuffbox');
const books = make('books');

const check = ({ data, error }, what) => {
    if (error) fail(`${what}: ${error.message}`);
    return data;
};

const MARKER = id => `[stuffbox:${id}]`;
const apply = Boolean(args.apply);

// ---- Read stuffbox ----------------------------------------------------------------------------

const root = check(await stuffbox.from('locations').select('*').eq('id', args.location).maybeSingle(), 'Leer location');
if (!root) fail(`No existe la location ${args.location} en stuffbox.`);

// Walk the tree breadth-first. path = names relative to the root.
const locations = [{ ...root, path: [] }];
for (let index = 0; index < locations.length; index++) {
    const children = check(await stuffbox.from('locations').select('*').eq('parent_id', locations[index].id).order('name'), 'Leer sub-locations');
    children.forEach(child => locations.push({ ...child, path: [...locations[index].path, child.name], top: locations[index].id === root.id ? child.id : locations[index].top }));
}
const locationById = new Map(locations.map(location => [location.id, location]));

const items = check(
    await stuffbox.from('items').select('*').in('location_id', locations.map(location => location.id)).order('created_at'),
    'Leer items',
);
const itemIds = items.map(item => item.id);
const photos = itemIds.length ? check(await stuffbox.from('item_photos').select('*').in('item_id', itemIds).order('order'), 'Leer fotos') : [];
const itemTags = itemIds.length ? check(await stuffbox.from('item_tags').select('item_id, tags(name)').in('item_id', itemIds), 'Leer etiquetas') : [];

// ---- Plan ---------------------------------------------------------------------------------------

// Every direct child of the root becomes a repisa (even empty ones). Deeper descendants
// (boxes inside a shelf, etc.) roll up into their top-level ancestor's repisa.
const shelfLocations = locations.filter(location => location.parent_id === root.id);
const shelfLocationOf = location => (location.id === root.id ? null : (locationById.get(location.top) ?? null));
const directItems = items.filter(item => item.location_id === root.id);
const standName = typeof args['stand-name'] === 'string' ? args['stand-name'] : root.name;

console.log(`\nOrigen: "${root.name}" (${locations.length} locations, ${items.length} items, ${photos.length} fotos)`);
console.log(`Destino: stand "${standName}" con ${shelfLocations.length} repisas`);
shelfLocations.forEach(location => console.log(`  · ${location.name}  (${items.filter(item => shelfLocationOf(locationById.get(item.location_id))?.id === location.id).length} libros)`));
if (directItems.length) console.log(`  · ${directItems.length} libros directamente en la raíz → quedan "sin ubicar"`);

// Workspace: --workspace wins; otherwise infer it. Stuffbox and books workspaces are different
// ids, so match through people: the books workspaces whose owner/members also belong to the
// stuffbox workspace of this location. Exactly one match => use it, else list and ask.
const resolveWorkspaceId = async () => {
    if (args.workspace) return args.workspace;
    const members = check(await stuffbox.from('workspace_members').select('user_id').eq('workspace_id', root.workspace_id), 'Leer miembros de stuffbox');
    const userIds = members.map(member => member.user_id);
    const candidates = userIds.length ? check(await books.from('workspace_members').select('workspace_id, workspaces(id, name)').in('user_id', userIds), 'Buscar workspaces de books') : [];
    const unique = [...new Map(candidates.map(row => [row.workspace_id, row.workspaces])).values()].filter(Boolean);
    if (unique.length === 1) {
        console.log(`\nWorkspace de books inferido: "${unique[0].name}" (${unique[0].id})`);
        return unique[0].id;
    }
    const list = unique.length ? unique : check(await books.from('workspaces').select('id, name'), 'Leer workspaces de books');
    console.log('\nNo pude inferir un único workspace de books. Pasa --workspace=<id>. Candidatos:');
    list.forEach(workspace => console.log(`  ${workspace.id}  ${workspace.name}`));
    process.exit(0);
};
const workspaceId = await resolveWorkspaceId();
const workspace = check(await books.from('workspaces').select('id, name').eq('id', workspaceId).maybeSingle(), 'Leer workspace');
if (!workspace) fail(`No existe el workspace ${workspaceId} en books.`);

if (!apply) {
    console.log(`\nDry-run: no se escribió nada en "${workspace.name}". Agrega --apply para importar (y --copy-photos para copiar las fotos).\n`);
    process.exit(0);
}

// ---- Apply --------------------------------------------------------------------------------------

const already = check(await books.from('books').select('notes').eq('workspace_id', workspaceId).ilike('notes', '%[stuffbox:%'), 'Detectar importados');
const imported = new Set(already.map(row => row.notes.match(/\[stuffbox:([^\]]+)\]/)?.[1]).filter(Boolean));
const pending = items.filter(item => !imported.has(item.id));
console.log(`\nImportando ${pending.length} libros (${items.length - pending.length} ya estaban importados)…`);

const existingStands = check(await books.from('stands').select('id, name').eq('workspace_id', workspaceId), 'Leer stands');
let stand = existingStands.find(item => item.name === standName);
let shelfIdByLocation = new Map();
if (!stand) {
    stand = { id: nanoid(8), name: standName };
    check(await books.from('stands').insert({ id: stand.id, workspace_id: workspaceId, name: standName, sort_order: existingStands.length + 1 }), 'Crear stand');
    const rows = shelfLocations.map((location, index) => ({ id: nanoid(8), workspace_id: workspaceId, stand_id: stand.id, name: location.name, sort_order: index + 1 }));
    if (rows.length) check(await books.from('shelves').insert(rows), 'Crear repisas');
    shelfIdByLocation = new Map(shelfLocations.map((location, index) => [location.id, rows[index].id]));
} else {
    const shelves = check(await books.from('shelves').select('id, name').eq('stand_id', stand.id), 'Leer repisas existentes');
    shelfIdByLocation = new Map(shelfLocations.map(location => [location.id, shelves.find(shelf => shelf.name === location.name)?.id ?? null]));
}

// Tags: match by name or create.
const tagNames = [...new Set(itemTags.map(row => row.tags?.name).filter(Boolean))];
const existingTags = check(await books.from('tags').select('id, name').eq('workspace_id', workspaceId), 'Leer etiquetas');
const tagIdByName = new Map(existingTags.map(tag => [tag.name.toLowerCase(), tag.id]));
for (const name of tagNames) {
    if (tagIdByName.has(name.toLowerCase())) continue;
    const created = check(await books.from('tags').insert({ workspace_id: workspaceId, name }).select().single(), 'Crear etiqueta');
    tagIdByName.set(name.toLowerCase(), created.id);
}

const r2 = args['copy-photos']
    ? new S3Client({
          region: 'auto',
          endpoint: process.env.R2_ENDPOINT,
          forcePathStyle: true,
          credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
      })
    : null;
if (r2 && (!process.env.R2_BUCKET || !process.env.R2_ENDPOINT)) fail('--copy-photos necesita R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID y R2_SECRET_ACCESS_KEY.');

const orderByShelf = new Map();
let created = 0;
let copied = 0;
for (const item of pending) {
    const id = nanoid(8);
    const location = locationById.get(item.location_id);
    const shelfLocation = shelfLocationOf(location);
    const shelfId = shelfLocation ? (shelfIdByLocation.get(shelfLocation.id) ?? null) : null;
    const order = (orderByShelf.get(shelfId) ?? 0) + 1;
    orderByShelf.set(shelfId, order);

    const isbn = parseIsbn(item.sku);
    const notes = [item.description && `Descripción en stuffbox: ${item.description}`, item.sku && !isbn && `SKU: ${item.sku}`, item.serial_number && `N.º de serie: ${item.serial_number}`, `Importado de stuffbox: ${location.path.join(' / ') || root.name} ${MARKER(item.id)}`]
        .filter(Boolean)
        .join('\n');

    check(
        await books.from('books').insert({
            id,
            workspace_id: workspaceId,
            title: item.name,
            quantity: Math.max(1, item.quantity ?? 1),
            condition: item.condition ?? null,
            isbn13: isbn?.isbn13 ?? null,
            isbn10: isbn?.isbn10 ?? null,
            purchase_price: item.purchase_price ?? null,
            acquired_at: item.acquired_year ? `${item.acquired_year}-${String(item.acquired_month || 1).padStart(2, '0')}-01` : null,
            notes,
            status: 'owned',
            shelf_id: shelfId,
            shelf_order: shelfId ? order : 0,
        }),
        `Crear libro "${item.name}"`,
    );

    const tagRows = itemTags.filter(row => row.item_id === item.id && row.tags?.name).map(row => ({ book_id: id, tag_id: tagIdByName.get(row.tags.name.toLowerCase()) }));
    if (tagRows.length) check(await books.from('book_tags').insert(tagRows), 'Vincular etiquetas');

    const itemPhotos = photos.filter(photo => photo.item_id === item.id);
    for (const photo of itemPhotos) {
        let key = photo.r2_key;
        if (r2) {
            key = `books/${workspaceId}/uploads/${crypto.randomUUID()}.jpg`;
            await r2.send(new CopyObjectCommand({ Bucket: process.env.R2_BUCKET, CopySource: `${process.env.R2_BUCKET}/${photo.r2_key}`, Key: key }));
            copied++;
        }
        check(
            await books.from('book_photos').insert({ book_id: id, r2_key: key, crop_x: photo.crop_x, crop_y: photo.crop_y, zoom: photo.zoom, rotation: photo.rotation, flip_x: photo.flip_x, flip_y: photo.flip_y, order: photo.order }),
            'Copiar foto',
        );
    }
    created++;
}

console.log(`\n✔ ${created} libros creados${r2 ? `, ${copied} fotos copiadas a books/${workspaceId}/uploads/` : ''}.`);
if (!r2 && photos.length) console.log('  Las fotos quedaron apuntando a los archivos originales de stuffbox; usa --copy-photos para duplicarlas bajo books/.');
console.log('  Completa autor, ISBN, portada, etc. desde la app (el título viene del nombre del item).\n');
