export const links = [
  { href: '#studio', label: 'Studio' },
  { href: '#portfolio', label: 'Portfolio' },
  { href: '#uslugi', label: 'Usługi' },
  { href: '#proces', label: 'Proces' },
]

export const rooms = [
  { name: 'Salon', image: 'salon', alt: 'Salon z dużym oknem i sofą', note: 'Miękkie tkaniny, drewno orzechowe i światło z ogrodu.' },
  { name: 'Kuchnia', image: 'kuchnia', alt: 'Otwarta kuchnia z wyspą i częścią jadalnianą', note: 'Kamienna wyspa łączy gotowanie i wspólne posiłki.' },
  { name: 'Sypialnia', image: 'sypialnia', alt: 'Sypialnia z drewnianą zabudową', note: 'Matowe wykończenia rozpraszają popołudniowe światło.' },
  { name: 'Łazienka', image: 'lazienka', alt: 'Łazienka z wolnostojącą wanną przy dużym oknie', note: 'Wapień i półcień tworzą kameralną przestrzeń.' },
]

export const projects = [
  { title: 'Dom wśród drzew', category: 'Dom prywatny', image: 'salon', alt: rooms[0].alt, copy: 'Otwarta strefa dzienna kadruje ogród. Orzechowa zabudowa, trawertyn i naturalny len budują ciągłość między salonem, kuchnią i strefą prywatną. Przez cały dzień to samo wnętrze zmienia się wraz ze światłem.', tour: true },
  { title: 'Apartament w półcieniu', category: 'Apartament', image: 'apartament', alt: 'Jasny apartament z salonem połączonym z kuchnią', copy: 'Orzechowy portal prowadzi od jasnego salonu do prywatnej części apartamentu. Rysunek drewna, wapienna posadzka i pleciony fotel wprowadzają trzy wyraźnie różne faktury do spokojnego wnętrza.', tour: false },
  { title: 'Dom z wapienia', category: 'Dom letni', image: 'wapien', alt: 'Kamienny taras z otwartym przejściem do ogrodu', copy: 'Głęboka wnęka przy oknie staje się miejscem do czytania. Prosta paleta wapienia, ciemnego drewna i tkanin pozwala skupić uwagę na świetle oraz widoku ogrodu.', tour: false },
]

export const services = [
  { title: 'Projektowanie wnętrz', copy: 'Układ funkcjonalny, dobór materiałów, oświetlenie i wizualizacje. Koncepcja pozwala sprawdzić, jak wnętrze odpowiada na Twoje codzienne potrzeby.' },
  { title: 'Projekt kompleksowy', copy: 'Koncepcja i dokumentacja wykonawcza, w tym rysunki zabudowy, zestawienia wyposażenia oraz wytyczne dla wykonawców.' },
  { title: 'Konsultacje architektoniczne', copy: 'Spotkanie poświęcone konkretnym decyzjom. Możemy przyjrzeć się układowi mieszkania przed zakupem, rozplanować oświetlenie lub przeanalizować próbki materiałów.' },
  { title: 'Nadzór nad realizacją', copy: 'Wizyty na budowie, konsultacje z wykonawcami i sprawdzanie zgodności kluczowych elementów z dokumentacją. Zakres ustalamy przed rozpoczęciem prac.' },
]

export const process = [
  { title: 'Rozmowa', copy: 'Poznajemy Twoje potrzeby, rytm dnia, miejsce i ramy budżetu.' },
  { title: 'Koncepcja', copy: 'Ustalamy układ, materiały oraz kierunek światła. Pokazujemy je na wizualizacjach.' },
  { title: 'Dokumentacja', copy: 'Przygotowujemy rysunki wykonawcze, specyfikacje i listy wyposażenia.' },
  { title: 'Realizacja', copy: 'Uzgadniamy kluczowe detale z wykonawcami i wspieramy Cię podczas prac.' },
]
