# Taakjes

[Open de app](https://nl-kevin.github.io/taakjes-app/) in Safari en voeg hem toe aan het beginscherm. Open daarna de app via het nieuwe pictogram en kies een profiel.

Elk profiel kiest per dag één taak. Tot het afvinken kan die keuze veranderen. Elke stickerkaart begint zonder doel. Kies een plaatje en vul een doel in, ook als de kaart al vol is. Je kunt je cadeau uitpakken zodra de kaart zeven stickers én een doel heeft.

Open Instellingen via het tandwiel en de viercijferige code. De code is een lokaal kinderslot. Kies bij Planning losse dagen of hele weekdagen van de getoonde maand. Je kunt taken vanaf vandaag inplannen en wissen. Bij Afgevinkt kun je een vinkje en de bijbehorende sticker weghalen. Bij Animaties kies je per taakje een effect voor alle profielen op deze iPad.

De app bewaart de voortgang en instellingen op het apparaat in `localStorage`. Er is geen synchronisatie of online back-up. Als je de websitegegevens wist, verdwijnt ook de voortgang.

## Ontwikkelen

- Start lokaal met `npm start` (Python 3 en npm) en open [localhost](http://127.0.0.1:4173/).
- Draai `npm test` met Node.js 24.
- GitHub Pages publiceert de map `docs` op `main`. Er is geen buildstap. Verhoog bij wijzigingen aan de app de cacheversie in `docs/sw.js` en houd daar de lijst met offlinebestanden bij.
