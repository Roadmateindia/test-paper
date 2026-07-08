import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './styles/globals.css';
import { LangProvider } from './contexts/LangContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <LangProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#13131F',
              color: '#F0F0FF',
              border: '1px solid #2A2A3E',
              borderRadius: '12px',
              fontFamily: 'Space Grotesk, sans-serif',
            },
            success: { iconTheme: { primary: '#22C55E', secondary: '#13131F' } },
            error: { iconTheme: { primary: '#EF4444', secondary: '#13131F' } },
          }}
        />
      </LangProvider>
    </BrowserRouter>
  </React.StrictMode>
);
