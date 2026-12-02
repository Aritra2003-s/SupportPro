import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { store } from '@/app/store';
import { SocketProvider } from '@/providers/SocketProvider';
import { ThemeProvider } from '@/providers/ThemeProvider';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import App from '@/App';
import '@/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ThemeProvider>
          <ErrorBoundary>
            <SocketProvider>
              <App />
            </SocketProvider>
          </ErrorBoundary>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'var(--sp-bg-elevated)',
                color: 'var(--sp-text-main)',
                border: '1px solid var(--sp-border)',
              },
              success: {
                iconTheme: {
                  primary: 'var(--sp-success)',
                  secondary: '#080D1B',
                },
              },
              error: {
                iconTheme: {
                  primary: 'var(--sp-danger)',
                  secondary: '#080D1B',
                },
              },
            }}
          />
        </ThemeProvider>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
