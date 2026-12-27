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
| `js/doors.js`, `house.js`, `rounds.js` | the house of five doors: going in and out, the hall, and what all the encounters have in common |
| `js/road_a.js` to `road_d.js` | the five roads: winter, canyon, cliffs and night shore, arena |
| `js/vista.js`, `bodies.js`, `bodybin.js` | the far country round a road with its sea, and the big bodies put together from pieces |
| `js/songs.js`, `powers.js` | the songs with their beats, the band, and what a whole phrase does |
| `js/voices.js`, `tracks.js` | the instruments of the roads (strings, electric guitar, fiddle, synths, a choir) and their six scores, all computed in the browser |
| `js/flock.js`, `rubble.js` | thousands of things drawn in a few calls |
| `js/giants.js`, `life.js`, `sea.js`, `nest.js`, `duel.js`, `worlds.js` | who lives there |
| `js/secrets.js` | do not look |
| `js/wheel.js`, `goals.js` | the row of songs (hold Tab), and the sign in the corner that says how far he is |
| `js/cheat.js`, `rec.js` | the Workshop (T) and the performance log (L) |
| `js/audio.js` | all sound is made while it plays, except one recorded blade |
| `tools/bodies.c`, `mkbody.mjs` | how the bodies behind the doors were modelled (signed distances, surface nets) and packed |
| `tools/cumulus.c`, `pack.py` | how the great clouds were made: `gcc -O3 -march=native -ffast-math -fopenmp cumulus.c -o cumulus -lm`, `./cumulus lv 0 8 8 512 .07 0`, `./cumulus hi 4 8 8 256 .60 .388`, `python3 pack.py` |

## The house of five doors

A door stands by the path near where he wakes (the menu goes there too: "To the house of five doors"). It leads to a part of the game that has nothing to do with the rest: a hall with five tall doors, and behind each a road with its own weather, its own kind of music and three round places where something waits that happens to everybody. A new road is one call of `road({...})`: the shape of the ground, what lies far off, and three rounds, each a small script that runs on the world's clock.

| Road | Music | Who waits |
|---|---|---|
| The Winter Road | strings | The Coat Nobody Wears, The Frost, The One That Will Not Lie Down |
| The Red Road | electric guitars | The Stone, The Clock, The Foreman |
| The White Cliffs | fiddle, whistle, drums | The Thing Behind Him, The Ground That Asks, The Drop |
| The Shore at Night | synthesizers, slow bass | The Tide, Four in the Morning, The Far Light |
| The Hill of Seats | a choir in Latin, drums | The Ring of Shields, The Beast Nobody Mentions, The Judge |

Whoever has been met once can be met again, from the journal or by standing still in the middle of the empty ring, and with any song. `Doors.marks` keeps which songs have ended whom and the best time; every song leaves a light of its own colour there and a star over the door in the hall. A second meeting builds the road afresh with `Doors.re` set, so that nothing left over from the first one can be in the way, and it never touches how far he is.

## How to look at everything quickly

`T` opens the Workshop: nothing hurts, fly through everything, always in tune, and buttons that go anywhere, above the clouds and to every single encounter behind the five doors too. `L` opens the performance log: it can walk through every place by itself and writes down what each part of the picture costs.

## Thanks

Giants, places, words and sound come from the first Leviathan Vale. Sword sound: "Sword slash and swing" by DavidDumaisAudio, from Pixabay. The light on the sea bed goes back to "Atoll: Outer reef" by Gianfranco Barone and "Abyssal Garden" by Maksymilian Dendura (MIT, see `licenses/`). Lighter versions of the giants were made with [meshoptimizer](https://github.com/zeux/meshoptimizer).
