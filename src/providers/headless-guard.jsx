import { parseUA } from '@/helpers/ua-parser';
import { DummyView } from '@/components/system/dummy-view';

const isHeadless = () => navigator.webdriver || parseUA(navigator.userAgent).device === 'bot';

// Vercel's OG-image/link-preview crawler runs a real headless Chrome that
// executes our JS like any visitor — without this gate it would silently
// trigger real writes (account provisioning, redirects) on every deploy or
// share. Sits right before AuthProvider so bots never reach it.
export const HeadlessGuard = ({ children }) => {
    if (isHeadless()) return <DummyView />;
    return children;
};
