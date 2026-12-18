import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import App from './App';
import './index.css';
import { startInstallPromptCapture } from './utils/installPrompt';
import { detectPlayApp } from './utils/storeApp';

// Opened from the Play Store app? (decides whether payments are shown)
detectPlayApp();

// Catch Chrome's install prompt before any screen mounts.
startInstallPromptCapture();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
