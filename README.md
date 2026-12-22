# Cała Twoja Muzyka by Paker

[English](README.en.md)

**Twoja muzyka w jednym miejscu.** Windows i Linux. [Pobierz najnowsze wydanie](https://github.com/jkusa87-art/Music-by-Paker/releases/latest)

- **Serwisy:** YouTube Music, Spotify, TIDAL, Deezer, SoundCloud, Apple Music, Amazon Music, Qobuz i Bandcamp na ich własnych stronach. Każde okno ma osobną, zapamiętaną sesję.
- **Własne pliki:** MP3, FLAC, M4A, AAC, OGG, Opus, WAV; tagi, okładki, albumy, wykonawcy, ulubione, korektor, timer snu, miniodtwarzacz, listy odtwarzania (M3U), teksty utworów (LRC i tagi), wyrównanie głośności (ReplayGain), praca w zasobniku, klawisze multimedialne.
- Włączenie muzyki w jednym oknie programu zatrzymuje pozostałe. Nie dotyczy to okien przeglądarki Edge.
- Bez API serwisów, bez blokowania reklam i bez pobierania.

## DRM (Spotify, TIDAL, Apple Music)
Electron castLabs instaluje Widevine przy pierwszym uruchomieniu. Na Windows i macOS wydanie musi mieć jeszcze podpis VMP (plik `.sig` obok `.exe`).
Bez podpisu program sam otwiera te serwisy w oknie Edge. Podpis jest bezpłatny, wymaga konta castLabs EVS:

    pip install castlabs-evs
    python -m castlabs_evs.account signup
    npm run dist:win && npm run sign:drm

Podpis VMP musi powstać **po** podpisie Authenticode i **przed** zbudowaniem instalatora.

## Budowanie
    python3 tools/gen-i18n.py && python3 tools/gen-nsi.py
    node tests/test.js            # wymaga ffmpeg
    cd desktop && npm install && npm start
    npm run dist:win && node installer/generate-uninstall.js && makensis installer/music.nsi

Licencja: GNU GPL v3. Nazwy serwisów są znakami towarowymi ich właścicieli.
Biblioteki: Electron for Content Security (MIT), music-metadata (MIT).
Program trzyma się [standardu programów Paker](https://pakersoft.com/STANDARD.md).
