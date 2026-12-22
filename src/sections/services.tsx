import { useState } from 'react';
import { t } from '../lang';
import { services } from '../content';
import { Photo, Icon } from '../components/ui';

export function Services() {
  const [expanded, setExpanded] = useState<number | null>(0);

  return (
    <section className="services wrap" id="uslugi" aria-labelledby="services-heading" tabIndex={-1}>
      <div data-reveal>
        <p className="micro">{t('Usługi', 'Services')}</p>
        <h2 id="services-heading">
          {t('Zakres', 'Working')}
          <br />
          <em>{t('współpracy.', 'together.')}</em>
        </h2>
        <div className="service-image">
          <Photo
            name="detal"
            alt={t('Rośliny w popołudniowym świetle przy oknie', 'Plants in the afternoon light')}
            sizes="(max-width: 700px) 55vw, 352px"
          />
        </div>
      </div>
      <div className="service-list">
        {services.map(({ title, copy }, index) => (
          <div className="service" key={title}>
            <h3>
              <button
                type="button"
                aria-expanded={expanded === index}
                aria-controls={`service-${index}`}
                onClick={() => setExpanded(expanded === index ? null : index)}
              >
                {title}
                <Icon name="plus" />
              </button>
            </h3>
            <div className="service-panel" id={`service-${index}`} aria-hidden={expanded !== index}>
              <div>
                <p>{copy}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
