# Two Friends, One Moon

Measure how far away the Moon is with two phone photos, taken at the same moment in two far-apart places.

You and a friend each see the Moon's face turned a tiny bit differently. For Dallas and London it's about one degree. This page measures that turn and works out the distance. The usual way to do this needs stars in the photo to line things up, and phone photos of the Moon almost never show stars.

Open `docs/index.html` through any web server, such as `python -m http.server`. It also tells you when both of you can see the Moon. Your photos stay on your device.

**Where it stands:** it reads the turn correctly on real photos. Nobody has used it yet to get the distance, because that takes two photos from the same moment.

## How it works

1. **Find the edge.** Fit a circle to the half of the edge that faces the Sun. The other half is the line between day and night, and it sits slightly inside the circle even when the Moon looks full.
2. **Turn one face onto the other.** Treat each photo as a globe. Turn one until its dark patches match the other. How far the globe had to turn, not counting the tilt of the phone, is the angle between the two of you as seen from the Moon.
3. **Solve the triangle.** Two cities, one angle, one distance. The page takes the Moon's *direction* from an astronomy library. It uses the true distance only to mark your answer.

## How good is it?

`npm install && npm run benchmark` draws 128 photo pairs with blur, noise, random tilt and real Sun angles, then measures them.

| Moon in the photo | Half the answers were within | Nine in ten were within | Worst |
|---|---:|---:|---:|
| 90 pixels across | 6.1% | 11.6% | 25.9% |
| 140 | 2.9% | 10.5% | 13.7% |
| 220 | 2.8% | 7.0% | 11.1% |
| 440 | 1.6% | 5.6% | 7.2% |

All pairs were Dallas with Santiago, London, Honolulu or Madrid. I set the method's knobs on pretend photos made the same way, so expect real ones to do worse.

### On real photos

`npm run real` compares seven public photos from Germany, France, South Africa, Malaysia, Taiwan and Turkey. They weren't taken at the same moment, so they can't give a distance. But the Moon rocks by a few degrees over a month and astronomers know exactly how much, so the right turn is known for every pair.

Over nine pairs the typical error was **0.13 degrees** and the worst was 0.23, with the Moon only 200 pixels across. Dallas and London are at most about 1.2 degrees apart, so one good pair should land roughly 11% from the true distance, and a bad one 20%. That's worse than the pretend photos promised. Several pairs averaged together should do better.

Seven photos isn't many, the nine pairs share them, and most were taken with real cameras and not phones. The photos and credits are in `tests/real`.

## What will go wrong

- **Overexposed photos.** If the dark patches are washed out, there's nothing to line up. The page says so.
- **Phones that paint the Moon.** Samsung's Scene Optimizer [adds Moon detail from a reference image](https://www.engadget.com/samsung-explains-its-fake-moon-photos-170233896.html). Turn it off.
- **A low Moon.** Air bends light and squashes the Moon near the horizon. The planner only offers times when it's at least 20° up for both people.
- **Friends too close together.** Dallas and New York only get a third of a degree.
- **Friends too far apart.** Dallas and Hyderabad are almost on opposite sides of the Earth, so the Moon is hardly ever well up for both.

## Has this been done before?

Measuring the Moon this way is more than 2,000 years old, and [students have done it](https://eric.ed.gov/?id=EJ825949) by comparing the Moon with background stars. In March 2026, an MIT Media Lab student [made a 3D picture of the Moon](https://www.media.mit.edu/projects/earth-is-the-oldest-stereoscope/overview/) from telescope photos taken at the same moment in Boston and Santiago. NASA [shows the face turning](https://svs.gsfc.nasa.gov/5320/) between Tokyo and Houston. People on the [Metabunk forum](https://www.metabunk.org/threads/using-moon-viewing-angles-to-demonstrate-a-distant-moon.12879/) worked out the same idea by hand, shifting one feature on the Moon's face. What's added here is doing it automatically on ordinary photos, telling you when to shoot, and testing how wrong it is.

## Files

| File | What it does |
|---|---|
| `docs/moon.js` | Finding the edge, turning the globe, solving the triangle, planning |
| `docs/camera.js` | The pretend phone camera, used by the demo and the tests |
| `docs/page.js` | The page itself |
| `tests/` | `npm test`, `npm run benchmark` and `npm run real` |

Astronomy by [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT). Moon map from the [three.js](https://github.com/mrdoob/three.js) examples (MIT). Fonts are Bagel Fat One and Karla (Open Font License).

Rehan Sheak, Frisco, Texas
