# Leviathan Vale 2.5D

A valley beside an ocean that stands on its edge. Stop time, cut what is in the way, and wait for the two lights to meet.

An HD-2D / 2.5D game for the browser: pixel figures and pixel ground in real light, with giants, a blade, held time and music that decides how far a stroke goes. Plain JavaScript modules and [three.js](https://threejs.org) 0.180, no build step.

## Play it locally

The modules need a web server, opening the file directly does not work:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. It needs WebGL 2. The keys are listed in the menu (Esc). `P` shows the frame rate.

## What is where

| | |
|---|---|
| `js/main.js` | loading, one frame, the story |
| `js/land.js`, `terrain.js`, `flora.js`, `solids.js` | the shape of the land, how it is drawn, plants, everything that can be cut |
| `js/render.js` | the picture: light, shadows, water, blur, glow |
| `js/hero.js`, `blade.js`, `chaos.js`, `held.js` | how he moves, cuts, takes too much, stops time |
| `js/eye.js` | the camera |
| `js/heights.js`, `clouds.js`, `titans.js`, `titanbin.js` | the sea of clouds, riding, the seven great ones and their shapes |
| `js/realm.js`, `lands.js`, `lands_b.js`, `lands_c.js` | how a land is raised on a titan, and the seven plans |
| `js/songs.js`, `powers.js` | the songs with their beats, the band, and what a whole phrase does |
| `js/flock.js`, `rubble.js` | thousands of things drawn in a few calls |
| `js/giants.js`, `life.js`, `sea.js`, `nest.js`, `duel.js`, `worlds.js` | who lives there |
| `js/secrets.js` | do not look |
| `js/cheat.js`, `rec.js` | the Workshop (T) and the performance log (L) |
| `js/audio.js` | all sound is made while it plays, except one recorded blade |
| `tools/cumulus.c`, `pack.py` | how the great clouds were made: `gcc -O3 -march=native -ffast-math -fopenmp cumulus.c -o cumulus -lm`, `./cumulus lv 0 8 8 512 .07 0`, `./cumulus hi 4 8 8 256 .60 .388`, `python3 pack.py` |

## How to look at everything quickly

`T` opens the Workshop: nothing hurts, fly through everything, always in tune, and buttons that go anywhere, above the clouds too. `L` opens the performance log: it can walk through every place by itself and writes down what each part of the picture costs.

## Thanks

Giants, places, words and sound come from the first Leviathan Vale. Sword sound: "Sword slash and swing" by DavidDumaisAudio, from Pixabay. The light on the sea bed goes back to "Atoll: Outer reef" by Gianfranco Barone and "Abyssal Garden" by Maksymilian Dendura (MIT, see `licenses/`). Lighter versions of the giants were made with [meshoptimizer](https://github.com/zeux/meshoptimizer).
