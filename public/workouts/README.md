# Muscle Map

Static gym companion served at `/workouts/`  
Live: https://alecmazo.github.io/application-hub/workouts/

Search exercises, tap a muscle on the 3D body, watch a looping demo of the lift, log sets on the phone, and check which groups a workout or the last 7 days missed.

## Data and assets

Exercise names, equipment, difficulty, and primary/secondary muscles come from [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db), released under [The Unlicense](DATA-LICENSE.txt) (public domain). The bundled file is [`exercises.json`](exercises.json). Upstream images are **not** included; their copyright is unclear.

The body figure is [Grab3D Human Muscles](https://grab3d.com/models/anatomy/human-muscles/), dedicated to the public domain under [CC0 1.0](models/HUMAN-MODEL-LICENSE.txt). Grab3D discloses that the base mesh and textures were AI-assisted (Meshy), then cleaned up in Blender. The shipped GLB is a simplified, meshopt-compressed copy of the rigged model.

The viewer uses [Three.js](https://threejs.org/) under the MIT license ([vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)). Exercise demos are original keyframed bone animations for this app.

This app adds:

- front / side / rear delt labels inferred from exercise names
- stabilizer guesses and movement patterns for coverage, alternatives, and demo fallbacks

Rebuild the JSON from the public dataset:

```bash
python3 scripts/build-workout-data.py
```

Workout history stays in `localStorage` on the device. Export and import use a JSON file.

These pages do not call musclesworked.com and do not embed an API key.
