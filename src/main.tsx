import { createRoot, hydrateRoot } from 'react-dom/client';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-ext-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/instrument-serif/latin-ext-400-italic.css';
import '@fontsource-variable/manrope';
import './styles.css';
import './atelier.css';
import { App } from './app';

import { demo, demoPage, en, slug } from './lang';

const root = document.getElementById('root')!;
if (demo && /[?&](lang|projekt)=/.test(location.search)) {
  location.replace(demoPage(slug, en) + location.hash);
} else if (root.hasChildNodes()) {
  hydrateRoot(root, <App />);
} else {
  createRoot(root).render(<App />);
}
