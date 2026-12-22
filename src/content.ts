import { en, t } from './lang';
export const links = [
  { href: '#studio', label: 'Studio' },
  { href: '#portfolio', label: t('Projekty', 'Projects') },
  { href: '#spacer', label: t('Spacer 3D', '3D tour') },
  { href: '#materialy', label: t('Materiały', 'Materials') },
  { href: '#uslugi', label: t('Usługi', 'Services') },
  { href: '#proces', label: t('Proces', 'Process') },
];

export const rooms = en
  ? [
      { name: 'Living room', note: 'Soft linen, walnut and light from the garden.' },
      { name: 'Kitchen', note: 'A stone island for cooking and eating together.' },
      { name: 'Bedroom', note: 'Matt finishes soften the afternoon light.' },
      { name: 'Bathroom', note: 'Limestone and shade give the bath a sense of privacy.' },
    ]
  : [
      {
        name: 'Salon',
        image: 'salon',
        alt: 'Salon z dużym oknem i sofą',
        note: 'Miękkie tkaniny, drewno orzechowe i światło z ogrodu.',
      },
      {
        name: 'Kuchnia',
        image: 'kuchnia',
        alt: 'Otwarta kuchnia z wyspą i częścią jadalnianą',
        note: 'Kamienna wyspa łączy gotowanie i wspólne posiłki.',
      },
      {
        name: 'Sypialnia',
        image: 'sypialnia',
        alt: 'Sypialnia z drewnianą zabudową',
        note: 'Matowe wykończenia rozpraszają popołudniowe światło.',
      },
      {
        name: 'Łazienka',
        image: 'lazienka',
        alt: 'Łazienka z wolnostojącą wanną przy dużym oknie',
        note: 'Wapień i półcień tworzą kameralną przestrzeń.',
      },
    ];

export const projects = [
  {
    id: 'dom',
    views: [0, 4, 5, 1, 2, 3],
    title: t('Dom wśród drzew', 'House among trees'),
    category: t('Cały dom', 'The house'),
    copy: t(
      'Z fotela przy kominku widać ścieżkę między pniami. Dlatego oparcia mebli są niskie, a lampa kończy się tuż nad linią okna. Przez środek salonu prowadzi wolne przejście na taras.',
      'From the fireside chair you can see a path between the trees. Low seats and a paper pendant just above the window line keep that view open. A clear path runs through the living room to the terrace.',
    ),
  },
  {
    id: 'stol',
    views: [10, 6, 7, 8, 9, 11],
    title: t('Wokół stołu', 'Around the table'),
    category: t('Kuchnia i jadalnia', 'Kitchen and dining'),
    copy: t(
      'Przy wyspie dwie osoby mogą szykować kolację, nie mijając się z gorącymi naczyniami. Płytę i zlew dzieli blat roboczy. Okrągły stół przesunęliśmy pod okno, poza drogę do ogrodu.',
      'Two people can prepare dinner at the island without crossing paths with hot dishes. A worktop separates the hob and sink. The round table sits by the window, clear of the garden route.',
    ),
  },
  {
    id: 'cisza',
    views: [12, 13, 14, 15, 16, 17],
    title: t('Po zmroku', 'After dusk'),
    category: t('Sypialnia i łazienka', 'Bedroom and bath'),
    copy: t(
      'Drewniany zagłówek osłania łóżko i mieści dwie niezależne lampki. Wieczorem można czytać bez włączania górnego światła. W łazience ten sam rytm pionów wraca w przesłonie z drewna.',
      'A walnut headboard shelters the bed and holds two independent lights for reading after dark. In the bathroom a timber screen echoes the vertical rhythm of the headboard.',
    ),
  },
];

export const services = en
  ? [
      {
        title: 'Interior design',
        copy: 'We test the floor plan, light and materials in visualisations of daily life in your home.',
      },
      {
        title: 'Full design package',
        copy: 'The concept, construction drawings, joinery details, a furnishings schedule and instructions for trades.',
      },
      {
        title: 'Design consultation',
        copy: 'Bring a floor plan before you buy, compare material samples or work through a lighting decision with us.',
      },
      {
        title: 'Site supervision',
        copy: 'We agree a schedule of visits, meet contractors and check key details against the drawings.',
      },
    ]
  : [
      {
        title: 'Projektowanie wnętrz',
        copy: 'Układ funkcjonalny, dobór materiałów, oświetlenie i wizualizacje. Koncepcja pozwala sprawdzić, jak wnętrze odpowiada na Twoje codzienne potrzeby.',
      },
      {
        title: 'Projekt kompleksowy',
        copy: 'Koncepcja i dokumentacja wykonawcza, w tym rysunki zabudowy, zestawienia wyposażenia oraz wytyczne dla wykonawców.',
      },
      {
        title: 'Konsultacje architektoniczne',
        copy: 'Spotkanie poświęcone konkretnym decyzjom. Możemy przyjrzeć się układowi mieszkania przed zakupem, rozplanować oświetlenie lub przeanalizować próbki materiałów.',
      },
      {
        title: 'Nadzór nad realizacją',
        copy: 'Wizyty na budowie, konsultacje z wykonawcami i sprawdzanie zgodności kluczowych elementów z dokumentacją. Zakres ustalamy przed rozpoczęciem prac.',
      },
    ];

export const process = en
  ? [
      {
        title: 'Conversation',
        copy: 'Where do you read? What happens on a busy morning? We talk about what is missing in your home today and agree on priorities and a budget.',
      },
      {
        title: 'Concept',
        copy: 'We test the size of the table and the route from the kitchen. Visualisations show how wood, stone and fabrics work together in daylight.',
      },
      {
        title: 'Drawings',
        copy: 'We draw the joinery and locate lights and sockets. A detailed schedule gives contractors a basis for pricing and helps you plan purchases.',
      },
      {
        title: 'On site',
        copy: 'We work with trades on floor junctions and hidden lighting. When a change is needed, we review the options and costs with you.',
      },
    ]
  : [
      {
        title: 'Rozmowa',
        copy: 'Jak spędzasz poranki? Gdzie najchętniej siadasz z książką? Rozmawiamy o codziennych zwyczajach i o tym, czego dziś brakuje Ci w domu. Wspólnie ustalamy priorytety i budżet.',
      },
      {
        title: 'Koncepcja',
        copy: 'Na planie sprawdzamy, gdzie zmieści się duży stół i jak połączyć kuchnię z salonem. Na wizualizacjach pokazujemy, jak wybrane drewno, kamień i tkaniny wyglądają razem w świetle dnia.',
      },
      {
        title: 'Dokumentacja',
        copy: 'Rysujemy zabudowy, zaznaczamy punkty światła i ustalamy wysokość gniazdek. Do rysunków dołączamy listę materiałów i wyposażenia, która ułatwia wycenę prac i planowanie zakupów.',
      },
      {
        title: 'Realizacja',
        copy: 'Na budowie sprawdzamy z wykonawcami, jak połączyć posadzkę z progiem czy ukryć oświetlenie w zabudowie. Gdy coś wymaga zmiany, omawiamy z Tobą dostępne rozwiązania i ich koszt.',
      },
    ];
