import { toast } from 'sonner';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { BarcodeScanner } from '@/components/scan/barcode-scanner';
import { parseIsbn } from '@/helpers/isbn';

// Scans a barcode and hands back a valid ISBN-13 string. The camera is only mounted while open.
export const IsbnScanDialog = ({ open, onOpenChange, onIsbn }) => {
    const handleDetect = code => {
        const parsed = parseIsbn(code);
        if (!parsed) return toast.error('Ese código no es un ISBN válido. Intenta de nuevo.');
        onIsbn(parsed.isbn13);
        onOpenChange(false);
    };

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='IsbnScanDialog' className='sm:max-w-md'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle className='font-merriweather'>Escanear ISBN</ResponsiveDialogTitle>
                    <ResponsiveDialogDescription>Apunta la cámara al código de barras del reverso del libro.</ResponsiveDialogDescription>
                </ResponsiveDialogHeader>
                <div className='px-4 pb-4 sm:px-0'>{open && <BarcodeScanner onDetect={handleDetect} />}</div>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};
