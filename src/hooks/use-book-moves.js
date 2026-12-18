import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { moveBooksMutation } from '@/queries/books';
import { useLibraryData } from '@/providers/library-provider';
import { planMove } from '@/helpers/library';

export const TRAY = '__tray';
export const containerOf = book => book.shelf_id ?? TRAY;

// Shared by the stand editor and the home's stands tab: persists book moves (shelf + midpoint order)
// optimistically via TanStack Query with rollback, and turns a dnd-kit drop into (container, index).
// `byContainer`: Map(containerId -> books sorted by shelf_order), containerId = shelf id or TRAY.
export const useBookMoves = byContainer => {
    const { workspaceId } = useLibraryData();
    const queryClient = useQueryClient();
    const move = useMutation(moveBooksMutation());
    const refreshKey = ['books', workspaceId];

    const applyMoves = async updates => {
        const previous = queryClient.getQueryData(refreshKey);
        const byId = new Map(updates.map(update => [update.id, update]));
        queryClient.setQueryData(refreshKey, current => current.map(book => (byId.has(book.id) ? { ...book, ...byId.get(book.id) } : book)));
        try {
            await move.mutateAsync(updates);
        } catch {
            queryClient.setQueryData(refreshKey, previous);
            toast.error('No se pudo mover; se deshizo el cambio');
        } finally {
            queryClient.invalidateQueries({ queryKey: refreshKey });
        }
    };

    const moveTo = (movedIds, containerId, index) => {
        const siblings = (byContainer.get(containerId) ?? []).filter(book => !movedIds.includes(book.id));
        const shelfId = containerId === TRAY ? null : containerId;
        const updates = planMove({ movedIds, siblings, index: Math.min(index, siblings.length), shelfId });
        return applyMoves(updates);
    };

    // Returns { containerId, index } for a dnd-kit drop, or null when it is not a valid book drop.
    const resolveDrop = (active, over, movedIds, allBooks) => {
        const overId = String(over.id);
        let containerId;
        let index;
        if (overId.startsWith('drop:')) {
            containerId = overId.slice(5);
            index = byContainer.get(containerId)?.length ?? 0;
        } else {
            const overBook = allBooks.find(book => book.id === overId);
            if (!overBook) return null;
            // Dropping a book on itself is a cancel, not "move to the start".
            if (movedIds.includes(overId)) return null;
            containerId = containerOf(overBook);
            const list = (byContainer.get(containerId) ?? []).filter(book => !movedIds.includes(book.id));
            const overIndex = list.findIndex(book => book.id === overId);
            // Decide by the dragged book's corners against the hovered book's: its left edge past the hovered
            // book's left edge puts it before; its right edge past the hovered book's right edge puts it after.
            // If it sits inside the hovered book (neither edge passes), the side its centre is on decides.
            const dragged = active.rect.current.translated;
            const full = byContainer.get(containerId) ?? [];
            const fromIndex = movedIds.length === 1 ? full.findIndex(book => book.id === String(active.id)) : -1;
            let isAfter = false;
            if (fromIndex !== -1) {
                // Same repisa: the animation (dnd-kit sortable) puts the book exactly where the hovered one is
                // (arrayMove), so the drop must do the same or it lands somewhere other than what was shown.
                // Moving right it ends after the hovered book, moving left before it.
                isAfter = full.findIndex(book => book.id === overId) > fromIndex;
            } else if (dragged) {
                const draggedRight = dragged.left + dragged.width;
                const overRight = over.rect.left + over.rect.width;
                if (dragged.left <= over.rect.left) isAfter = false;
                else if (draggedRight >= overRight) isAfter = true;
                else isAfter = dragged.left + dragged.width / 2 > over.rect.left + over.rect.width / 2;
            }
            index = overIndex + (isAfter ? 1 : 0);
        }
        if (!byContainer.has(containerId)) return null;
        return { containerId, index };
    };

    return { applyMoves, moveTo, resolveDrop };
};
