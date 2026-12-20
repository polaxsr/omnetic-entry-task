import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Provider} from 'react-redux';
import {BrowserRouter} from 'react-router';
import App from './App';
import GlobalStyles from './GlobalStyles';
import './i18n/i18n';
import {syncSessionAcrossTabs} from './store/sessionSync';
import {setupStore} from './store/store';

const store = setupStore();
syncSessionAcrossTabs(store, new BroadcastChannel('zentask-session'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
        <GlobalStyles />
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
