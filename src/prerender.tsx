import { renderToString } from 'react-dom/server';
import { App } from './app';

export function render() {
  return renderToString(<App />);
}

import { projects } from './content';
import { slug, t } from './lang';
const study = projects.find((item) => item.id === slug);
export const meta = {
  title: 'Cichy Atelier - ' + (study?.title ?? t('Architektura wnętrz', 'Interior architecture')),
  description:
    study?.copy ??
    t(
      'Poznaj pracownię Cichy Atelier i odwiedź cztery pomieszczenia Domu wśród drzew.',
      'Discover Cichy Atelier and explore the four rooms of the House among trees.',
    ),
};
