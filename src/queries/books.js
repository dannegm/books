import { nanoid } from 'nanoid';
import { supabase } from '@/services/supabase';

const PAGE_SIZE = 1000;

// Supabase caps responses at 1000 rows, so the full workspace list is paged with .range().
export const booksQuery = (workspaceId, opts) => ({
    queryKey: ['books', workspaceId],
    queryFn: async () => {
        const rows = [];
        for (let from = 0; ; from += PAGE_SIZE) {
            const { data, error } = await supabase()
                .from('books')
                .select('*, book_tags(tag_id), book_contents(title), book_translators(translator_id), book_authors(author_id, position)')
                .eq('workspace_id', workspaceId)
                .order('created_at', { ascending: true })
                .range(from, from + PAGE_SIZE - 1);
            if (error) throw error;
            rows.push(...data);
            if (data.length < PAGE_SIZE) break;
        }
        return rows;
    },
    enabled: !!workspaceId,
    ...opts,
});

export const bookContentsQuery = (bookId, opts) => ({
    queryKey: ['book-contents', bookId],
    queryFn: async () => {
        const { data, error } = await supabase().from('book_contents').select('*').eq('book_id', bookId).order('position');
        if (error) throw error;
        return data;
    },
    enabled: !!bookId,
    ...opts,
});

const BOOK_COLUMNS = [
    'title', 'subtitle', 'authors', 'series_name', 'series_index', 'publisher', 'published_year', 'language',
    'pages', 'description', 'isbn13', 'isbn10', 'openlibrary_key', 'format', 'condition', 'notes', 'status',
    'quantity', 'purchase_price', 'acquired_at', 'shelf_id', 'shelf_order', 'cover_source', 'cover_ref',
    'cover_r2_key', 'cover_crop', 'spine_color', 'bookworms_libid', 'digital_available', 'cover_shape', 'cover_aspect',
    'size_class', 'width_mm', 'height_mm', 'depth_mm', 'cover_treatment', 'cover_ai_model', 'cover_ai_reviewed', 'cover_original_r2_key',
    'publisher_id', 'series_id', 'edition', 'edition_year', 'original_title', 'original_language', 'spine', 'cover_design',
    'traits', 'boxset_name',
];

const pickColumns = book => Object.fromEntries(BOOK_COLUMNS.filter(key => key in book).map(key => [key, book[key]]));

// Creates or updates one book plus its tag links and contents list in one go.
// `book.id` present => update; otherwise a new nanoid(8) is generated client-side.
export const saveBookMutation = () => ({
    mutationFn: async ({ workspaceId, book, tagIds = [], contents = [], translatorIds = null, authorIds = null }) => {
        const client = supabase();
        const isNew = !book.id;
        const id = book.id ?? nanoid(8);

        if (isNew) {
            const { error } = await client.from('books').insert({ id, workspace_id: workspaceId, ...pickColumns(book) });
            if (error) throw error;
        } else {
            const { error } = await client
                .from('books')
                .update({ ...pickColumns(book), updated_at: new Date().toISOString() })
                .eq('id', id);
            if (error) throw error;
        }

        const { error: deleteTagsError } = await client.from('book_tags').delete().eq('book_id', id);
        if (deleteTagsError) throw deleteTagsError;
        if (tagIds.length > 0) {
            const { error } = await client.from('book_tags').insert(tagIds.map(tagId => ({ book_id: id, tag_id: tagId })));
            if (error) throw error;
        }

        if (authorIds) {
            const { error: deleteAuthorsError } = await client.from('book_authors').delete().eq('book_id', id);
            if (deleteAuthorsError) throw deleteAuthorsError;
            if (authorIds.length > 0) {
                const { error } = await client.from('book_authors').insert(authorIds.map((authorId, position) => ({ book_id: id, author_id: authorId, position })));
                if (error) throw error;
            }
        }

        if (translatorIds) {
            const { error: deleteTranslatorsError } = await client.from('book_translators').delete().eq('book_id', id);
            if (deleteTranslatorsError) throw deleteTranslatorsError;
            if (translatorIds.length > 0) {
                const { error } = await client.from('book_translators').insert(translatorIds.map(translatorId => ({ book_id: id, translator_id: translatorId })));
                if (error) throw error;
            }
        }

        const { error: deleteContentsError } = await client.from('book_contents').delete().eq('book_id', id);
        if (deleteContentsError) throw deleteContentsError;
        const cleanContents = contents.filter(content => content.title?.trim());
        if (cleanContents.length > 0) {
            const { error } = await client.from('book_contents').insert(
                cleanContents.map((content, position) => ({
                    book_id: id,
                    title: content.title.trim(),
                    author: content.author?.trim() || null,
                    page_start: content.page_start ? Number(content.page_start) : null,
                    notes: content.notes?.trim() || null,
                    position,
                })),
            );
            if (error) throw error;
        }
        return { id, isNew };
    },
});

export const updateBookMutation = () => ({
    mutationFn: async ({ id, patch }) => {
        const { error } = await supabase()
            .from('books')
            .update({ ...patch, updated_at: new Date().toISOString() })
            .eq('id', id);
        if (error) throw error;
    },
});

export const deleteBookMutation = () => ({
    mutationFn: async id => {
        const { error } = await supabase().from('books').delete().eq('id', id);
        if (error) throw error;
    },
});

// One single-row UPDATE of (shelf_id, shelf_order) per moved book.
export const moveBooksMutation = () => ({
    mutationFn: async updates => {
        const client = supabase();
        const results = await Promise.all(
            updates.map(({ id, shelf_id, shelf_order }) => client.from('books').update({ shelf_id, shelf_order }).eq('id', id)),
        );
        const failed = results.find(result => result.error);
        if (failed) throw failed.error;
    },
});

export const addContentMutation = () => ({
    mutationFn: async ({ bookId, position, title, author, page_start }) => {
        const { error } = await supabase()
            .from('book_contents')
            .insert({ book_id: bookId, title: title.trim(), author: author?.trim() || null, page_start: page_start ? Number(page_start) : null, position });
        if (error) throw error;
    },
});

export const deleteContentMutation = () => ({
    mutationFn: async id => {
        const { error } = await supabase().from('book_contents').delete().eq('id', id);
        if (error) throw error;
    },
});
