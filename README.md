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
| `js/render.js` | the picture: light, shadows, water, glow, and a depth of field for whoever turns it on |
| `js/hero.js`, `blade.js`, `chaos.js`, `held.js` | how he moves, cuts, takes too much, stops time |
| `js/eye.js` | the camera |
| `js/heights.js`, `clouds.js`, `titans.js`, `titanbin.js` | the sea of clouds, riding, the seven great ones and their shapes |
| `js/realm.js`, `lands.js`, `lands_b.js`, `lands_c.js` | how a land is raised on a titan, and the seven plans |
| `js/doors.js`, `house.js`, `rounds.js` | the house of five doors: going in and out, the hall, and what all the encounters have in common |
| `js/road_a.js` to `road_d.js` | the five roads: winter, canyon, cliffs and night shore, arena |
| `js/vista.js`, `bodies.js`, `bodybin.js` | the far country round a road with its sea, and the big bodies put together from pieces |
| `js/songs.js`, `chart.js`, `powers.js`, `gifts.js` | the songs, the band, when a stroke is in tune (read off the score), what a whole phrase does, and what every single stroke in tune does |
| `js/more.js`, `tracks2.js`, `gifts2.js` | twenty-eight instruments on trial: who they are and how they sound under the blade, what they play (one page each), what a single stroke brings |
| `js/storms.js`, `storms2.js` | what comes when the blade has gathered long enough and is let go in time: one for each instrument |
| `js/storms_d.js`, `storms3.js` | the same when it is not in time: a dark one for each |
| `js/flesh.js`, `large.js` | bodies that are only there for a moment, solid and lit: tubes and slabs; and what is made of them: people, hands, horses, a bull, a bell, a train |
| `js/cries.js` | an eagle, a herd, a bell, a train, breaking wood, and weight |
| `js/drums.js` | quick cuts that play a drum, on the beat and on the half of it |
| `js/hand.js` | the instrument in his hands: how each of them plays a long stroke, a quick one, and the beat |
| `js/fall.js` | the stroke that runs on from where he lands |
| `js/pad.js` | the controller: finding it, menus, teaching it the buttons, vibration |
| `js/yard.js` | the testing ground |
| `js/takes.js`, `snd/` | players who were recorded: violin, strings, choir, horns, brass, drums (made by `tools/takes.py`) |
| `js/synth.js`, `voices.js`, `tracks.js` | the instruments (strings, horn, electric guitar, fiddle, pan flute, ocarina, synths, a choir and more), computed in the browser on a thread of their own; how one note of them is asked for; and the eight scores |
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

## Songs, strokes and the moment they meet

Forty-three songs, each with an instrument, a tune and a light of its own. Fifteen belong to the story, twenty-eight are on trial (`more.js`): in the row of songs 1, 2 and 3 say whether one stays, and C copies the list. A stroke in time is played on that instrument (`hand.js`, always with notes of the chord that is sounding), brings something small with it (`gifts.js`), and a whole phrase ends in something large (`powers.js`). An ocarina lies beside the door in the vale, a pan flute on the table in the hall.

The steeper the line, the higher the note (`Hand.tilt`, always a note of the chord). A stroke is in tune when the one who carries the tune plays a note. `Band.ahead` asks the score a few seconds early what will be played (`T.bar` with a desk that only listens), `Chart.pick` says whose notes count: his own instrument where his own piece plays, elsewhere the tune of the place, for a drum the beat. `Chart.list` leaves out what lies too close together: a quick instrument keeps notes from .30 s apart, a slow one from .72 s, and while he gathers with `Shift` only the strong ones stay, at least .80 s apart. `Rhythm.at` is the only place that says where he is between two of them. The circle round his feet, the two lights on the line, the lights over his head and the judgement itself all read the same number, so they cannot come apart.

A quick cut strikes when the key goes down (holding on turns it into the long line). On a note (`Band.hit`) it plays that very note (`Hand.along`), goes through whole rows, every fourth in a row brings a gift, eight without a miss are a phrase (`Drum.play`). `E` and `X` together: he goes up, turning. When time stops, the two lights come in once (`Held.call`), and a tap as they meet is a stroke in tune, with nothing to hold; so is every tap on a note after it.

## When the blade has gathered long enough

`Shift` and `X` held call something that belongs to the instrument: a tree whose roots go looking for everybody, an eagle fifty metres wide, a hammer, two hands of stone, a train, a herd, a clock that falls over. They are made of twelve kinds of one surface (`Veils` in `storms.js`: one shader, eighteen of them at once at most, one draw call each) and of bodies that are built anew in every picture (`Flesh`: one list of corners, one draw call, sun and shadows as for everything else). `slam` is what they have in common: the ground gives way, slabs stand up, pieces fly and roll, dust runs outwards, and for a moment nobody moves.

Let go at the wrong moment, the same instrument answers in the dark: larger, faster, and it does not care whom it hits. It is paid for with `Chaos.mad`, from 0 to 1. Nothing is taken away any more. Instead there is a second clock for everything musical (`Clock` in `songs.js`, `S.mt`): the more he has taken, the more it limps, for the band, the lights and the beat he has to meet alike, so the two never come apart. The moments wander off to where nobody expects them (`Rhythm.astray`), single notes come out wrong (`Desk.now`), the band is played from a tape that does not run evenly, somebody else begins to play underneath (`Band.eerie`), and the day goes grey, the sky first. Strokes in tune take it back (`Chaos.soothe`).

Every place keeps its own music (`Rhythm.host`, or the score of the road), and whatever he plays goes along with its tune, with its own voice and its own power. `E` in the row of songs (`Rhythm.ov`, kept for each place) lets a place play his song instead. The old bell lies under every instrument (`Hand.bell`), a little more of it on the backs of the great ones; the menu says how much.

A bowed string needs up to a tenth of a second before one hears it as there, and the sound card adds a little more. So every note in `synth.js` and `takes.js` knows when it is really heard, `voices.js` starts it that much sooner, and `Band.ear` takes off what the sound card adds. In the running game sound and circles were 4 to 10 ms apart after that (measured before the loudspeaker). What is left, for instance with wireless headphones that do not tell the browser how slow they are, can be set by hand in the menu: "Music and circles".

The music has a desk of its own (`Sound.mus`); the noise of the powers has another. Nothing may silence either of them: a heavy blow only makes the music step back a little (`Sound.duck`, `quiet`). It used to be switched off for a moment at every blow, up to forty times in one power, and one heard that as a fault.

## The testing ground

A round meadow in still water where the dark comes back as often as he likes (menu: "Testing ground", or the Workshop). Every instrument lies ready there, and gives itself back when he leaves. A board counts for each of them how many strokes it has made, how many it struck with one, and how many in a second. The menu says how many foes there are and who they are; "Figures that stand still" is the fairest measure. His own music plays there first; `E` in the row of songs goes back and forth between it and the music of the meadow, which the menu can change. `0` takes the darkness away again.

## Controller

Everything works with it, the menus too. The buttons are written in the menu under "Controller", and so is what the browser sees. A controller whose order of buttons the browser does not know can be taught there.

## How to look at everything quickly

`T` opens the Workshop: nothing hurts, fly through everything, always in tune, and buttons that go anywhere, above the clouds and to every single encounter behind the five doors too. `L` opens the performance log: it can walk through every place by itself and writes down what each part of the picture costs.

## Thanks

Giants, places, words and sound come from the first Leviathan Vale. Sword sound: "Sword slash and swing" by DavidDumaisAudio, from Pixabay. The violin, strings, horns, brass and drums in `snd/` are cut from VSCO 2 Community Edition by Versilian Studios (CC0); flutes, reeds, saxophone, piano, organ, harpsichord, zither, kalimba, bells and most drums from the Versilian Community Sample Library (CC0) and, for some of the winds, VSCO 2 again; the choir and the solo cello from Sonatina Symphonic Orchestra by Mattias Westlund and Peter Eastman (CC Sampling Plus 1.0). Details in `licenses/SOUNDS.txt`. The light on the sea bed goes back to "Atoll: Outer reef" by Gianfranco Barone and "Abyssal Garden" by Maksymilian Dendura (MIT, see `licenses/`). Lighter versions of the giants were made with [meshoptimizer](https://github.com/zeux/meshoptimizer).
