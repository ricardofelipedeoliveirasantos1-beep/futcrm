import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AppProvider } from './store/AppContext.tsx';
import { AuthProvider } from './store/AuthContext.tsx';
import { OrganizationProvider } from './store/OrganizationContext.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';

document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1) {
      e.preventDefault();
    }
  },
  { passive: false }
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <OrganizationProvider>
          <AppProvider>
            <App />
          </AppProvider>
        </OrganizationProvider>
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>
);
