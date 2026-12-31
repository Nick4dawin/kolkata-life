# Rong Side Romance

A small 3D story game for the browser, set in New Town, Kolkata. Best on a laptop, with headphones.

**Play:** https://nick4dawin.github.io/kolkata-life/

## Run it locally

```
npm install
npm run dev
```

## Deploy

Push to `main`. GitHub Actions checks the types, builds the game and publishes it to GitHub Pages in a minute or two. If the build fails, the live version stays as it was.

## Voices

The spoken lines are sound files in `public/voices`, made offline from the text in `src`. After changing any dialogue, run `npm run voices` and push the new files along with the text. The setup is described at the top of `tools/voices.mjs`. A line with no recording still works; it plays a short blip instead.

Map data © OpenStreetMap contributors.
