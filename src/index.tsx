import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {HelmetProvider} from 'react-helmet-async';
import {Provider} from 'react-redux';
import {BrowserRouter} from 'react-router';
import App from './App';
import GlobalStyles from './GlobalStyles';
import './i18n/i18n';
import {setupStore} from './store/store';

const store = setupStore();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <HelmetProvider>
          <App />
          <GlobalStyles />
        </HelmetProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
