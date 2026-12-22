# Cichy Atelier

Dwujęzyczne portfolio koncepcyjnej pracowni architektury wnętrz. Three.js renderuje dom z czterema pomieszczeniami w sekcji spaceru. Na komputerze przewijanie prowadzi kamerę przez pokoje i korytarz. Przyciski i klawiatura pozwalają wybrać pokój, a ruch kursora zmienia perspektywę. W mobilnym układzie działają również gesty przesunięcia. Preferencja ograniczonego ruchu wyłącza animowanie kamery. Na urządzeniach bez WebGL 2 dostępna jest galeria statycznych kadrów.

Rzut domu znajduje się w `src/three/floorplan.json`, geometria wyposażenia w `src/three/model.ts`, a sterowanie kamerą w `src/three/viewer.ts`. W trybie przewijania kamera łagodnie przyspiesza i hamuje. Łącze „Pomiń spacer” prowadzi bezpośrednio do kolejnej sekcji.

Blender Cycles wylicza rozproszone światło dzienne i lokalne zacienienie wnętrz. Three.js odczytuje te mapy z `public/materials/atelier-daylight.webp` i `atelier-daylight-ao.webp`, a światło słońca i lampy oblicza podczas renderowania. Skrypt `scripts/bake-daylight.py` odtwarza mapy PNG z uproszczonej geometrii wspólnego rzutu. Obie mapy są dostarczone z projektem.

Kompilacja generuje stronę główną i trzy studia projektu w językach PL i EN. Motyw dobiera HTML na podstawie parametrów lang oraz projekt. Przy konfiguracji cache zachowaj oba parametry w kluczu. Kadry galerii powstały z modelu Three.js przy użyciu scripts/studies.ts.

## Układ projektu

- W katalogu atelier-source znajdują się źródła aplikacji. Plik src/app.tsx składa widoki z src/sections. Wspólne elementy są w src/components, sterowanie przewijaniem w src/hooks, a scena w src/three.
- Nazwy plików zapisujemy małymi literami z myślnikami. Komponenty mają nazwy PascalCase, funkcje TypeScript camelCase, a funkcje PHP zaczynają się od cichy_atelier_. PHP ma cztery spacje wcięcia, TypeScript i CSS po dwie.
- wordpress/cichy-atelier zawiera źródła motywu. functions.php ładuje konfigurację i obsługę plików z inc/theme oraz formularz z inc/content/contact.php. front-page.php łączy nagłówek, template-parts/home/experience.php i stopkę.
- Po npm ci uruchom npm run build:wp w atelier-source. Polecenie sprawdza typy i tworzy w dist osiem stron HTML (strona główna i trzy projekty w dwóch językach) oraz zasoby. W aktywnym motywie cichy-atelier umieść zawartość wordpress/cichy-atelier i skopiuj zawartość dist do site/. Pliki w site/ powstają automatycznie.
- Plik scripts/studies.ts zawiera dane czytane przez render.py jako JSON. Zachowaj ich składnię przy edycji.

## Podgląd lokalny

```sh
npm ci
npm run dev
```

`npm run build` sprawdza typy i tworzy statyczną stronę w `dist`. `npm run preview` uruchamia podgląd tej kompilacji.

## Kontakt

Formularz wysyła POST na /wp-json/atelier/v1/contact w WordPressie. Adres odbiorcy ustaw w wordpress/cichy-atelier/inc/content/contact.php, a adres widoczny na stronie przez VITE_CONTACT_EMAIL. Wersja statyczna bez WordPressa wymaga obsługi tego samego endpointu.

## Światło i odbicia

Odbicia metali korzystają z lokalnej mapy HDRI [Forest Slope z Poly Haven](https://polyhaven.com/a/forest_slope). Lustro w łazience renderuje odbicie sceny z pozycji kamery.

Po zmianie geometrii wyposażenia można ponownie wyliczyć kierunkowe zacienienie mebli i korytarza. W katalogu projektu uruchom kolejno:

```sh
node scripts/export-light-geometry.mjs .npm-cache/lighting-mesh.json
blender -b --python scripts/bake-irradiance.py
```

Skrypt zapisuje gotowe pole światła w `public/materials/room-irradiance-refined.bin`.

## Fotografie

Zdjęcia są materiałem referencyjnym do koncepcji. Źródła i autorzy:

- Otwarcie strony - [Clay Banks](https://unsplash.com/photos/q6OZdkVVCPA).
- Salon - [Ariel Domenden](https://unsplash.com/photos/E1NWTbYYofk).
- Kuchnia - [Scott Goodwill](https://unsplash.com/photos/fWDI8PEtZrA).
- Sypialnia - [Caroline Badran](https://unsplash.com/photos/aH_EykwSvFk).
- Łazienka - [Franco Debartolo](https://unsplash.com/photos/Ns3T2jCfQFk).
- Pracownia - [Thuan Tran](https://unsplash.com/photos/Wmo8hpd9XhI).
- Detal - [Pedro Nogueira](https://unsplash.com/photos/S8HTIv01u-c).
- Apartament - [fotografia na Unsplash](https://unsplash.com/photos/-E2-jiwSthQ).
- Taras - [Clay Banks](https://unsplash.com/photos/TiusMwLsRyM).
- Fotografia w scenie 3D - [Diego Marín](https://unsplash.com/photos/zAxwONpb8JM).

Fotograficzne tekstury 3D pochodzą z Poly Haven: [Rough Linen](https://polyhaven.com/a/rough_linen) i [Forest Ground 01](https://polyhaven.com/a/forrest_ground_01). Len został przefarbowany na ciepły neutralny odcień.

Za oknami widać panoramę [Forest Slope z Poly Haven](https://polyhaven.com/a/forest_slope). Scena ładuje teksturę o szerokości 4096 px na telefonie i 6144 px na komputerze, zależnie od możliwości GPU. Panorama ma sferyczne odwzorowanie, a nieprzezroczysta powierzchnia ściółki przy tarasie płynnie przechodzi w zdjęcie. Cienkie przeszklenie korzysta z osobnej mapy PMREM wnętrza. Na wydajniejszych urządzeniach desktopowych działa subtelny bloom.

Ściółka wykorzystuje fotograficzny materiał [Forest Leaves 04](https://polyhaven.com/a/forest_leaves_04). Rośliny we wnętrzach korzystają z modeli CC0 [Calathea Orbifolia 01](https://polyhaven.com/a/calathea_orbifolia_01) i [Potted Plant 04](https://polyhaven.com/a/potted_plant_04).

## Detale i wygładzanie

Na komputerach z obsługą odpowiedniego formatu bufora renderer stosuje MSAA do czterech próbek. Przy eksporcie wyposażenia z Blendera ustaw skalę w metrach, stosuj Bevel około 2-4 mm dla profili, 5-10 mm dla lameli i około 10-30 mm dla blatu, z 2-3 segmentami i wygładzonymi normalnymi. Normalne i chropowatość zapisuj jako dane liniowe. Materiały sceny wykorzystują [Travertine001 z ambientCG](https://ambientcg.com/view?id=Travertine001) i [Ceramic Vase 01 z Poly Haven](https://polyhaven.com/a/ceramic_vase_01).

Scena 3D ładuje się po zbliżeniu sekcji do widoku. W trakcie ładowania wyświetlany jest pasek stanu. Tryb mobilny korzysta z panoramy do 4K, mniejszej mapy cieni i mniejszego bufora lustra. Kamera renderuje podczas interakcji z limitem około 30 klatek na sekundę. Gest przesunięcia poziomego zmienia pomieszczenie.
