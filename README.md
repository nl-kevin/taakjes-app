# Taakjes

[Open de app](https://nl-kevin.github.io/taakjes-app/) in Safari en voeg hem toe aan het beginscherm. Open daarna de app via het nieuwe pictogram en kies een profiel.

Elk profiel kiest per dag één taak. Tot het afvinken kan die keuze veranderen. Zeven afgeronde dagen leveren een volle stickerkaart op. Met het potlood op de kaart kies je de beloning. Verdiende beloningen blijven bij hun kaart.

De app bewaart keuzes en stickers op het apparaat in `localStorage`. Er is geen synchronisatie of online back-up. Als je de websitegegevens wist, verdwijnt ook de voortgang.

## Ontwikkelen

- Start lokaal met `npm start` (Python 3 en npm) en open [localhost](http://127.0.0.1:4173/).
- Draai `npm test` met Node.js 24.
- GitHub Pages publiceert de map `docs` op `main`. Er is geen buildstap. Verhoog bij wijzigingen aan de app de cacheversie in `docs/sw.js` en houd daar de lijst met offlinebestanden bij.
