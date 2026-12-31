# Rong Side Romance

A small 3D story game for the browser, set in New Town, Kolkata. It plays on a laptop with a keyboard, or on a phone held sideways. Headphones help.

**Play:** https://nick4dawin.github.io/kolkata-life/

## Run it locally

```
npm install
npm run dev
```

Add `?touch` to the address to try the phone controls with a mouse, or `?low` for the lighter graphics that phones get.

## Deploy

Push to `main`. GitHub Actions checks the types, builds the game and publishes it to GitHub Pages in a minute or two. If the build fails, the live version stays as it was.

## Voices

The spoken lines are sound files in `public/voices`, made offline from the text in `src` with [svara-TTS](https://huggingface.co/kenpath/svara-tts-v1), a voice model trained on Indian speakers. After changing any dialogue, run `npm run voices` and push the new files along with the text. Only new or changed lines are recorded.

- `tools/voice-cast.json` says which speaker each character uses. After a change there, run `npm run voices -- --who raina`.
- `tools/voice-script.txt` holds the mood of each line and, for Bengali and Hindi, how it is pronounced.
- To use your own voice for a line, put a recording in `private/my-voice`. The file name is the line's `key` in `private/voice-lines.json`.

The setup is described at the top of `tools/voices.mjs`. A line with no recording still works; it plays a short blip instead.

Map data © OpenStreetMap contributors.
