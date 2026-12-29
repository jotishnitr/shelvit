import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { PartnerStoreProvider } from './context/PartnerStoreContext.jsx';
import './index.css';
import './dark-theme.css';
import './responsive.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PartnerStoreProvider>
          <App />
        </PartnerStoreProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
