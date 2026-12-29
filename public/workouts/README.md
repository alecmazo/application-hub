# Muscle Map

Static gym companion served at `/workouts/`  
Live: https://alecmazo.github.io/application-hub/workouts/

The first screen is the body. Tap a muscle, filter by equipment, then tap an exercise to watch a real demonstration video with the equipment. The workout log and weekly coverage are in the Log and Week buttons.

Only exercises with a checked demonstration video are listed. Each video title and channel was confirmed with YouTube oEmbed, and the player is the official YouTube embed (`youtube-nocookie.com`). Videos are not downloaded or rehosted.

## Data and assets

The exercise list is [`demos.json`](demos.json). Each entry names the muscle, equipment, three cues, and the YouTube video.

The body figure is [Grab3D Human Muscles](https://grab3d.com/models/anatomy/human-muscles/), dedicated to the public domain under [CC0 1.0](models/HUMAN-MODEL-LICENSE.txt). Grab3D discloses that the base mesh and textures were AI-assisted (Meshy), then cleaned up in Blender. The shipped GLB is a simplified, meshopt-compressed copy of the rigged model. The figure stays in its standing pose and only highlights the selected muscle.

The viewer uses [Three.js](https://threejs.org/) under the MIT license ([vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)).

Workout history stays in `localStorage` on the device. Export and import use a JSON file.

These pages do not call musclesworked.com and do not embed an API key.
