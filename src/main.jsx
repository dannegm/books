import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from '@tanstack/react-router';
import { router } from '@/router';
import { settings } from '@/services/settings';
import { registerSW } from 'virtual:pwa-register';
import '@/css/index.css';

settings.registerDevTools();
registerSW({ immediate: true });

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <RouterProvider router={router} />
    </StrictMode>,
);
