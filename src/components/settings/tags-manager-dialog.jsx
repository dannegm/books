import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { TagsManager } from '@/components/settings/tags-manager';

// Tag administration (change kind, delete), opened from the home's Etiquetas view.
export const TagsManagerDialog = ({ open, onOpenChange }) => (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
        <ResponsiveDialogContent data-block='TagsManagerDialog'>
            <ResponsiveDialogHeader>
                <ResponsiveDialogTitle>Administrar etiquetas</ResponsiveDialogTitle>
                <ResponsiveDialogDescription>Cambia el tipo de una etiqueta o elimínala; se quita de todos los libros.</ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <div className='min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-0 sm:pb-0'>
                <TagsManager />
            </div>
        </ResponsiveDialogContent>
    </ResponsiveDialog>
);
