# Manik Sharma, portfolio

My website: https://manikatlantis.github.io. A small 3D world in which every island is a project I worked on, with a paper bird to follow. Plain JavaScript modules and three.js, no build step, no trackers, no cookies.

**Run it:** `python3 -m http.server` in this folder, then open http://localhost:8000. Opening `index.html` straight from disk will not work, because browsers block modules there.

**Change it**

- Words, facts and links: `js/content.js`. Afterwards run `node tools/make-pages.mjs`, which writes the plain pages (`resume.html`, `404.html`) from the same words.
- One file per island: `js/worlds/`. Flight, visits and the guided tour: `js/main.js`. Buttons, panels, letter and résumé: `js/ui.js`.
- The view from above: `js/setting.js`. The sea: `js/deep.js`. Lanterns, the great fish and the ending: `js/wonders.js`. Sound, all of it made in code: `js/audio.js`.
- `js/plain.js` runs without the 3D part and offers the résumé if that part cannot load.
- `?hour=6` (0 to 23) shows the sky at another time of day.

**Keys:** arrows or A and D steer, W boosts, 1 to 9 pick a project, N next, V view from above, M sound, R résumé, Escape close.

**Safety:** the page only runs its own files (see the Content-Security-Policy line at the top of `index.html`), asks for no permissions and sends nothing anywhere.

© 2026 Manik Sharma. Credits: three.js (MIT, imports changed to relative paths). Rozha One and Anek Latin (SIL Open Font License). Campus footprints © OpenStreetMap contributors (ODbL).
