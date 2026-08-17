import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AppProvider } from './store/AppContext.tsx';
import { AuthProvider } from './store/AuthContext.tsx';
import { OrganizationProvider } from './store/OrganizationContext.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <OrganizationProvider>
        <AppProvider>
          <App />
        </AppProvider>
      </OrganizationProvider>
    </AuthProvider>
  </StrictMode>
);
