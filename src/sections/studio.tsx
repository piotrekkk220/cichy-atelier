import { t } from '../lang';
import { Photo, TextLink } from '../components/ui';

export function Studio() {
  return (
    <div className="studio wrap">
      <div className="studio-copy">
        <p className="micro">{t('Pracownia', 'Studio')}</p>
        <h2 id="studio-heading">
          {t('Cisza ma', 'Silence')}
          <br />
          <em>{t('swój kształt.', 'takes shape.')}</em>
        </h2>
        <p>
          {t(
            'W Cichy Atelier projektujemy mieszkania i domy wokół tego, jak wygląda w nich zwykły dzień. Zaczynamy od układu i drogi, którą wędruje światło. Dopiero potem dobieramy materiały, których chce się dotykać.',
            'We design homes around ordinary days. First we trace the way you move through each room and the path of daylight. Then we choose the materials your hands will meet every day.',
          )}
        </p>
        <TextLink href="#proces">{t('Poznaj proces', 'Our process')}</TextLink>
      </div>
      <figure className="studio-figure">
        <div className="studio-media">
          <Photo
            name="sypialnia"
            alt={t(
              'Widok przez drewniany portal na sypialnię w naturalnym świetle',
              'Bedroom through a timber doorway',
            )}
            sizes="(max-width: 700px) 92vw, 42vw"
          />
        </div>
      </figure>
    </div>
  );
}
