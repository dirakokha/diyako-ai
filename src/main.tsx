import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { AppProvider } from './state/AppContext';
import { ChatProvider } from './state/ChatContext';
import { MemoryProvider } from './state/MemoryContext';
import { PermissionsProvider } from './state/PermissionsContext';
import { SystemProvider } from './state/SystemContext';
import { AssistantSurface } from './surfaces/AssistantSurface';
import { isAssistantSurface } from './lib/desktop';

/**
 * Two windows share one bundle.
 *
 *  - default            → the full command center (browser or desktop main window)
 *  - `?surface=assistant` → the floating orb, a small independent tree
 *
 * The orb deliberately skips the chat/memory/system providers: it is a
 * lightweight surface and should not boot the whole simulation layer.
 */
const assistant = isAssistantSurface();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {assistant ? (
      <AppProvider>
        <AssistantSurface />
      </AppProvider>
    ) : (
      <AppProvider>
        <SystemProvider>
          <PermissionsProvider>
            <MemoryProvider>
              <ChatProvider>
                <App />
              </ChatProvider>
            </MemoryProvider>
          </PermissionsProvider>
        </SystemProvider>
      </AppProvider>
    )}
  </StrictMode>,
);
