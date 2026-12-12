import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { AppProvider } from './state/AppContext';
import { ChatProvider } from './state/ChatContext';
import { MemoryProvider } from './state/MemoryContext';
import { PermissionsProvider } from './state/PermissionsContext';
import { SystemProvider } from './state/SystemContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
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
  </StrictMode>,
);
