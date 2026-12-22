import { useState, type CSSProperties } from 'react';
import { frame, t } from '../lang';

import { ChangingImage } from '../components/ui';
const samples = [
  [
    'orzech',
    t('Orzech', 'Walnut'),
    t(
      'Zaokrąglona krawędź stolika odsłania przekrój drewna. Olej podkreśla ciemne pasma słojów.',
      'A rounded edge reveals the end grain. Oil brings out the dark ribbons of walnut.',
    ),
    5,
  ],
  [
    'trawertyn',
    t('Trawertyn', 'Travertine'),
    t(
      'Pasy kamienia biegną wzdłuż wyspy. Boczne światło wydobywa drobne pory.',
      'Stone veins follow the length of the island. Side light reveals tiny pores.',
    ),
    6,
  ],
  [
    'len',
    t('Len', 'Linen'),
    t(
      'Prany len na łóżku zachowuje miękkie zagniecenia. W oknie ten sam splot filtruje światło.',
      'Washed linen holds soft creases on the bed. The same weave filters light at the window.',
    ),
    12,
  ],
  [
    'tynk',
    t('Tynk', 'Plaster'),
    t(
      'Ściana za półkami ma drobne ziarno. Po południu widać na nim cień każdej krawędzi.',
      'Fine plaster behind the shelves catches the shadow of each edge in the afternoon.',
    ),
    8,
  ],
  [
    'bath-stone-color',
    t('Wapień', 'Limestone'),
    t(
      'Na wyoblonym brzegu wanny widać kolejne warstwy wapienia. Matowa powierzchnia łagodnie odbija światło.',
      'The curved rim reveals layers of limestone. Its matt surface reflects a soft glow.',
    ),
    15,
  ],
] as const;

const locations = [
  t('Salon', 'Living room'),
  t('Kuchnia', 'Kitchen'),
  t('Sypialnia', 'Bedroom'),
  t('Jadalnia', 'Dining room'),
  t('Łazienka', 'Bathroom'),
];
const texture = (file: string) => import.meta.env.BASE_URL + 'materials/' + file + '.webp';

export function Materials() {
  const [selected, select] = useState(0);
  const [file, title, copy, view] = samples[selected];
  return (
    <section className="materials wrap" id="materialy" tabIndex={-1} aria-labelledby="library-title">
      <div className="swatch-book">
        <p className="micro" id="library-title">
          {t('Biblioteka materiałów', 'Material library')}
        </p>
        <div className="fan" role="group" aria-labelledby="library-title">
          {samples.map(([key, label], i) => (
            <button
              key={key}
              type="button"
              aria-label={label}
              style={{ '--angle': (i - 2) * 23 + 'deg' } as CSSProperties}
              aria-pressed={i === selected}
              onClick={() => select(i)}
            >
              <img src={texture(key)} alt="" loading="lazy" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div aria-live="polite" className="sample-copy">
          <h2 key={file}>
            {title}
            <em>.</em>
          </h2>
          <p>{copy}</p>
        </div>
      </div>
      <figure>
        <div className="sample-view">
          <ChangingImage src={frame(view)} />
        </div>
        <div className="macro">
          <ChangingImage src={texture(file)} />
        </div>
        <figcaption className="micro">
          {locations[selected]} · {title}
        </figcaption>
      </figure>
    </section>
  );
}
