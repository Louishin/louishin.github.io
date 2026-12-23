# Manik Sharma, portfolio

My website: https://manikatlantis.github.io. A small 3D world in which every island is a project I worked on. A 3D figure of me rides along on a paper bird and explains each project out loud. Plain JavaScript modules and three.js, no build step, no trackers, no cookies.

**Run it:** `python3 -m http.server` in this folder, then open http://localhost:8000. Opening `index.html` straight from disk will not work, because browsers block modules there.

**Change it**

- Words, facts and links: `js/content.js`. Afterwards run `node tools/make-pages.mjs`, which writes the plain pages (`resume.html`, `404.html`) from the same words.
- One file per island: `js/worlds/`. Flight, visits and the guided tour: `js/main.js`. Buttons, panels, letter and résumé: `js/ui.js`.
- The view from above: `js/setting.js`. The sea: `js/deep.js`. Lanterns, the great fish and the ending: `js/wonders.js`. Music and sound effects, all of them made in code: `js/audio.js`.
- The figure: head and collar are a picture of my own character, laid over a real 3D surface; the rest of the body is modelled in the same style. `js/me.js` builds it from `data/me.json`, `me.bin` (shapes), `me.webp` and `me-edge.png` (picture and outlines). `js/guide.js` decides where it sits, how it moves and when it speaks.
- What it says: one recording per project in `voice/`. To change a line, record it again and run `python3 tools/make-voice.py FOLDER`, which also sets the captions and the lip movements.
- `js/plain.js` runs without the 3D part and offers the résumé if that part cannot load.
- `?hour=6` (0 to 23) shows the sky at another time of day.

**Keys:** arrows or A and D steer, W boosts, 1 to 9 pick a project, N next, V view from above, M sound, R résumé, Escape close.

**Safety:** the page only runs its own files (see the Content-Security-Policy line at the top of `index.html`), asks for no permissions and sends nothing anywhere.

© 2026 Manik Sharma. Credits: the voice is a ready-made one from ElevenLabs. three.js (MIT, imports changed to relative paths). Rozha One and Anek Latin (SIL Open Font License). Campus footprints © OpenStreetMap contributors (ODbL).
