# Muscle Map

Static gym companion served at `/workouts/`  
Live: https://alecmazo.github.io/application-hub/workouts/

Search exercises, tap a muscle on the body map, log sets on the phone, and check which groups a workout or the last 7 days missed.

## Data

Exercise names, equipment, difficulty, and primary/secondary muscles come from [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db), released under [The Unlicense](DATA-LICENSE.txt) (public domain). The bundled file is [`exercises.json`](exercises.json). Upstream images are **not** included; their copyright is unclear.

This app adds:

- front / side / rear delt labels inferred from exercise names
- stabilizer guesses and movement patterns for coverage and alternatives
- original SVG body maps

Rebuild the JSON from the public dataset:

```bash
python3 scripts/build-workout-data.py
```

Workout history stays in `localStorage` on the device. Export and import use a JSON file.

These pages do not call musclesworked.com and do not embed an API key.
