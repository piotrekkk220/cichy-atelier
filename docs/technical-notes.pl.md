# Cichy Atelier

Polskojęzyczne portfolio koncepcyjnej pracowni architektury wnętrz. Three.js renderuje dom z czterema pomieszczeniami w otwarciu strony i w spacerze. Na komputerze przewijanie prowadzi kamerę przez pokoje i korytarz. Przyciski i klawiatura pozwalają wybrać pokój, a ruch kursora zmienia perspektywę. W mobilnym układzie działają również gesty przesunięcia. Preferencja ograniczonego ruchu wyłącza animowanie kamery. Na urządzeniach bez WebGL 2 pojawia się komunikat o niedostępności sceny.

Rzut domu znajduje się w `src/three/floorplan.json`, geometria wyposażenia w `src/three/model.ts`, a sterowanie kamerą w `src/three/viewer.ts`. W trybie przewijania kamera łagodnie przyspiesza i hamuje. Łącze „Pomiń spacer” prowadzi bezpośrednio do kolejnej sekcji.

Blender Cycles wylicza rozproszone światło dzienne i lokalne zacienienie wnętrz. Three.js odczytuje te mapy z `public/materials/refined-daylight.webp` i `refined-daylight-ao.webp`, a światło słońca i lampy oblicza podczas renderowania. Skrypt `scripts/bake-daylight.py` odtwarza mapy PNG z uproszczonej geometrii wspólnego rzutu. Obie mapy są dostarczone z projektem.

Kompilacja produkcyjna zapisuje także treść strony w HTML.

## Podgląd lokalny

```sh
npm ci
npm run dev
```

`npm run build` sprawdza typy i tworzy statyczną stronę w `dist`. `npm run preview` uruchamia podgląd tej kompilacji.

## Kontakt

W trybie demonstracyjnym formularz pobiera wiadomość jako plik `.eml`. Aby wyświetlić adres studia i otwierać uzupełnioną wiadomość w aplikacji pocztowej, wpisz publiczny adres do `VITE_CONTACT_EMAIL` w pliku `.env.local` na podstawie `.env.example`. Po zmianie uruchom ponownie Vite lub zbuduj stronę jeszcze raz.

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

- Otwarcie strony — [Clay Banks](https://unsplash.com/photos/q6OZdkVVCPA).
- Salon — [Ariel Domenden](https://unsplash.com/photos/E1NWTbYYofk).
- Kuchnia — [Scott Goodwill](https://unsplash.com/photos/fWDI8PEtZrA).
- Sypialnia — [Caroline Badran](https://unsplash.com/photos/aH_EykwSvFk).
- Łazienka — [Franco Debartolo](https://unsplash.com/photos/Ns3T2jCfQFk).
- Pracownia — [Thuan Tran](https://unsplash.com/photos/Wmo8hpd9XhI).
- Detal — [Pedro Nogueira](https://unsplash.com/photos/S8HTIv01u-c).
- Apartament — [fotografia na Unsplash](https://unsplash.com/photos/-E2-jiwSthQ).
- Taras — [Clay Banks](https://unsplash.com/photos/TiusMwLsRyM).
- Fotografia w scenie 3D — [Diego Marín](https://unsplash.com/photos/zAxwONpb8JM).

Fotograficzne tekstury 3D pochodzą z Poly Haven: [Rough Linen](https://polyhaven.com/a/rough_linen) i [Forest Ground 01](https://polyhaven.com/a/forrest_ground_01). Len został przefarbowany na ciepły neutralny odcień.

Za oknami widać panoramę [Forest Slope z Poly Haven](https://polyhaven.com/a/forest_slope) w wersji 2K, 4K lub 6K z fotograficznego źródła 8K. Panorama ma sferyczne odwzorowanie, a osobna, nieprzezroczysta powierzchnia ściółki przy tarasie płynnie przechodzi w zdjęcie. Scena korzysta z osobnych map PMREM do szyb i pozostałych materiałów. Na wydajniejszych urządzeniach desktopowych włączone są transmisja szyby i subtelny bloom.

Ściółka wykorzystuje fotograficzny materiał [Forest Leaves 04](https://polyhaven.com/a/forest_leaves_04). Rośliny we wnętrzach korzystają z modeli CC0 [Calathea Orbifolia 01](https://polyhaven.com/a/calathea_orbifolia_01) i [Potted Plant 04](https://polyhaven.com/a/potted_plant_04).



## Detale i wygładzanie

Na komputerach z obsługą odpowiedniego formatu bufora renderer stosuje MSAA do czterech próbek. Przy eksporcie wyposażenia z Blendera ustaw skalę w metrach, stosuj Bevel około 2–4 mm dla profili, 5–10 mm dla lameli i około 10–30 mm dla blatu, z 2–3 segmentami i wygładzonymi normalnymi. Normalne i chropowatość zapisuj jako dane liniowe. Materiały sceny wykorzystują [Travertine001 z ambientCG](https://ambientcg.com/view?id=Travertine001) i [Ceramic Vase 01 z Poly Haven](https://polyhaven.com/a/ceramic_vase_01).


Scena 3D ładuje się po zbliżeniu sekcji do widoku. W trakcie ładowania wyświetlany jest pasek stanu. Tryb mobilny korzysta z panoramy 2K, mniejszej mapy cieni i mniejszego bufora lustra. Kamera renderuje podczas interakcji z limitem około 30 klatek na sekundę. Gest przesunięcia poziomego zmienia pomieszczenie.
