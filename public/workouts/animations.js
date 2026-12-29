/** Keyframed exercise demos calibrated to the Grab3D muscle rig. */

const D = Math.PI / 180;

function pose(bones = {}, root = {}) {
  return { bones, root };
}

function clip(name, duration, frames, prop = null, camera = "front") {
  return { name, duration, frames, prop, camera };
}

const STAND = pose();

const SQUAT_BOTTOM = pose(
  {
    LeftUpLeg: [42 * D, 0, 6 * D],
    RightUpLeg: [42 * D, 0, -6 * D],
    LeftLeg: [-78 * D, 0, 0],
    RightLeg: [-78 * D, 0, 0],
    LeftFoot: [22 * D, 0, 0],
    RightFoot: [22 * D, 0, 0],
    Spine: [16 * D, 0, 0],
    Spine01: [8 * D, 0, 0],
    LeftArm: [-40 * D, 40 * D, 20 * D],
    RightArm: [-40 * D, -40 * D, -20 * D],
    LeftForeArm: [0, 0, 90 * D],
    RightForeArm: [0, 0, -90 * D],
  },
  { y: -0.24 }
);

const HINGE = pose(
  {
    LeftUpLeg: [28 * D, 0, 4 * D],
    RightUpLeg: [28 * D, 0, -4 * D],
    LeftLeg: [32 * D, 0, 0],
    RightLeg: [32 * D, 0, 0],
    Spine: [72 * D, 0, 0],
    Spine01: [16 * D, 0, 0],
    Spine02: [8 * D, 0, 0],
    LeftArm: [62 * D, 0, 4 * D],
    RightArm: [62 * D, 0, -4 * D],
    neck: [-16 * D, 0, 0],
  },
  { y: -0.12, z: 0.04 }
);

const RDL = pose(
  {
    LeftUpLeg: [16 * D, 0, 0],
    RightUpLeg: [16 * D, 0, 0],
    LeftLeg: [14 * D, 0, 0],
    RightLeg: [14 * D, 0, 0],
    Spine: [68 * D, 0, 0],
    Spine01: [14 * D, 0, 0],
    LeftArm: [58 * D, 0, 6 * D],
    RightArm: [58 * D, 0, -6 * D],
    neck: [-18 * D, 0, 0],
  },
  { y: -0.06, z: 0.05 }
);

const BENCH_DOWN = pose(
  {
    LeftArm: [0, 0, 78 * D],
    RightArm: [0, 0, -78 * D],
    LeftForeArm: [-78 * D, 0, 0],
    RightForeArm: [-78 * D, 0, 0],
  },
  { lie: true }
);

const BENCH_UP = pose(
  {
    LeftArm: [-12 * D, 0, 18 * D],
    RightArm: [-12 * D, 0, -18 * D],
    LeftForeArm: [-8 * D, 0, 0],
    RightForeArm: [-8 * D, 0, 0],
  },
  { lie: true }
);

const OHP_DOWN = pose({
  LeftArm: [-20 * D, 0, 70 * D],
  RightArm: [-20 * D, 0, -70 * D],
  LeftForeArm: [-20 * D, 0, 80 * D],
  RightForeArm: [-20 * D, 0, -80 * D],
});

const OHP_UP = pose({
  LeftArm: [-18 * D, 0, 158 * D],
  RightArm: [-18 * D, 0, -158 * D],
  LeftForeArm: [-6 * D, 0, 8 * D],
  RightForeArm: [-6 * D, 0, -8 * D],
});

const ROW_OUT = pose(
  {
    Spine: [52 * D, 0, 0],
    Spine01: [12 * D, 0, 0],
    LeftUpLeg: [12 * D, 0, 0],
    RightUpLeg: [12 * D, 0, 0],
    LeftLeg: [16 * D, 0, 0],
    RightLeg: [16 * D, 0, 0],
    LeftArm: [42 * D, 0, 10 * D],
    RightArm: [42 * D, 0, -10 * D],
  },
  { y: -0.05 }
);

const ROW_IN = pose(
  {
    Spine: [52 * D, 0, 0],
    Spine01: [12 * D, 0, 0],
    LeftUpLeg: [12 * D, 0, 0],
    RightUpLeg: [12 * D, 0, 0],
    LeftLeg: [16 * D, 0, 0],
    RightLeg: [16 * D, 0, 0],
    LeftArm: [-20 * D, 0, 36 * D],
    RightArm: [-20 * D, 0, -36 * D],
    LeftForeArm: [-95 * D, 0, 0],
    RightForeArm: [-95 * D, 0, 0],
  },
  { y: -0.05 }
);

const HANG = pose(
  {
    LeftArm: [-8 * D, 0, 168 * D],
    RightArm: [-8 * D, 0, -168 * D],
    LeftForeArm: [-8 * D, 0, 0],
    RightForeArm: [-8 * D, 0, 0],
  },
  { y: 0.08 }
);

const PULL_TOP = pose(
  {
    LeftArm: [-16 * D, 0, 150 * D],
    RightArm: [-16 * D, 0, -150 * D],
    LeftForeArm: [-115 * D, 0, 0],
    RightForeArm: [-115 * D, 0, 0],
    Spine: [-6 * D, 0, 0],
  },
  { y: 0.32 }
);

const LUNGE = pose(
  {
    LeftUpLeg: [58 * D, 0, 4 * D],
    LeftLeg: [72 * D, 0, 0],
    LeftFoot: [-16 * D, 0, 0],
    RightUpLeg: [-12 * D, 0, -4 * D],
    RightLeg: [58 * D, 0, 0],
    RightFoot: [-8 * D, 0, 0],
    Spine: [6 * D, 0, 0],
    LeftArm: [-40 * D, 40 * D, 16 * D],
    RightArm: [-40 * D, -40 * D, -16 * D],
    LeftForeArm: [0, 0, 80 * D],
    RightForeArm: [0, 0, -80 * D],
  },
  { y: -0.22, z: 0.08 }
);

const CURL_DOWN = pose({
  LeftArm: [8 * D, 0, 6 * D],
  RightArm: [8 * D, 0, -6 * D],
});

const CURL_UP = pose({
  LeftArm: [8 * D, 0, 6 * D],
  RightArm: [8 * D, 0, -6 * D],
  LeftForeArm: [-100 * D, 0, 0],
  RightForeArm: [-100 * D, 0, 0],
});

const PUSH_UP = pose(
  {
    LeftArm: [0, 0, 72 * D],
    RightArm: [0, 0, -72 * D],
    LeftForeArm: [-72 * D, 0, 0],
    RightForeArm: [-72 * D, 0, 0],
  },
  { lie: true, prone: true }
);

const PUSH_DOWN = pose(
  {
    LeftArm: [0, 0, 28 * D],
    RightArm: [0, 0, -28 * D],
    LeftForeArm: [-18 * D, 0, 0],
    RightForeArm: [-18 * D, 0, 0],
  },
  { lie: true, prone: true }
);

function cycle(name, duration, start, end, prop, camera = "front") {
  return clip(
    name,
    duration,
    [
      { t: 0, pose: start },
      { t: 0.42, pose: end },
      { t: 0.58, pose: end },
      { t: 1, pose: start },
    ],
    prop,
    camera
  );
}

export const CLIPS = {
  squat: cycle("squat", 2.6, STAND, SQUAT_BOTTOM, "bar", "side"),
  deadlift: cycle("deadlift", 2.8, HINGE, STAND, "bar", "side"),
  rdl: cycle("rdl", 2.6, STAND, RDL, "bar", "side"),
  bench: cycle("bench", 2.4, BENCH_DOWN, BENCH_UP, "bar", "side"),
  pushup: cycle("pushup", 2.3, PUSH_UP, PUSH_DOWN, null, "side"),
  overhead: cycle("overhead", 2.4, OHP_DOWN, OHP_UP, "bar"),
  row: cycle("row", 2.4, ROW_OUT, ROW_IN, "bar", "side"),
  pullup: cycle("pullup", 2.6, HANG, PULL_TOP, "bar"),
  lunge: cycle("lunge", 2.6, STAND, LUNGE, "bar", "side"),
  curl: cycle("curl", 2.2, CURL_DOWN, CURL_UP, "dumbbells"),
  triceps: cycle(
    "triceps",
    2.2,
    pose({
      LeftArm: [0, 0, 16 * D],
      RightArm: [0, 0, -16 * D],
      LeftForeArm: [-90 * D, 0, 0],
      RightForeArm: [-90 * D, 0, 0],
    }),
    pose({
      LeftArm: [0, 0, 10 * D],
      RightArm: [0, 0, -10 * D],
      LeftForeArm: [-8 * D, 0, 0],
      RightForeArm: [-8 * D, 0, 0],
    }),
    "bar"
  ),
  lateral: cycle(
    "lateral",
    2.3,
    STAND,
    pose({
      LeftArm: [0, 0, 88 * D],
      RightArm: [0, 0, -88 * D],
    }),
    "dumbbells"
  ),
  hipthrust: cycle(
    "hipthrust",
    2.5,
    pose(
      {
        LeftUpLeg: [70 * D, 0, 8 * D],
        RightUpLeg: [70 * D, 0, -8 * D],
        LeftLeg: [88 * D, 0, 0],
        RightLeg: [88 * D, 0, 0],
      },
      { lie: true, y: -0.08 }
    ),
    pose(
      {
        LeftUpLeg: [38 * D, 0, 6 * D],
        RightUpLeg: [38 * D, 0, -6 * D],
        LeftLeg: [62 * D, 0, 0],
        RightLeg: [62 * D, 0, 0],
      },
      { lie: true, y: 0.04 }
    ),
    "bar"
  ),
  plank: clip(
    "plank",
    2.8,
    [
      { t: 0, pose: PUSH_DOWN },
      { t: 0.5, pose: pose({ ...PUSH_DOWN.bones, Spine: [3 * D, 0, 0] }, PUSH_DOWN.root) },
      { t: 1, pose: PUSH_DOWN },
    ],
    null
  ),
  crunch: cycle(
    "crunch",
    2.3,
    pose(
      {
        LeftUpLeg: [62 * D, 0, 6 * D],
        RightUpLeg: [62 * D, 0, -6 * D],
        LeftLeg: [84 * D, 0, 0],
        RightLeg: [84 * D, 0, 0],
      },
      { lie: true }
    ),
    pose(
      {
        Spine: [-26 * D, 0, 0],
        Spine01: [-14 * D, 0, 0],
        LeftUpLeg: [62 * D, 0, 6 * D],
        RightUpLeg: [62 * D, 0, -6 * D],
        LeftLeg: [84 * D, 0, 0],
        RightLeg: [84 * D, 0, 0],
      },
      { lie: true }
    ),
    null
  ),
  calf: cycle(
    "calf",
    2.0,
    STAND,
    pose({ LeftFoot: [-26 * D, 0, 0], RightFoot: [-26 * D, 0, 0] }, { y: 0.05 }),
    null
  ),
};

export function clipForExercise(exercise) {
  const name = (exercise.name || "").toLowerCase();
  const pattern = exercise.pattern || "";
  if (/hip thrust|glute bridge/.test(name)) return CLIPS.hipthrust;
  if (/romanian|rdl|stiff.?leg/.test(name)) return CLIPS.rdl;
  if (/deadlift|good morning|swing/.test(name)) return CLIPS.deadlift;
  if (/push-?up|push up/.test(name)) return CLIPS.pushup;
  if (/bench|chest press|fly|flye|pec deck/.test(name)) return CLIPS.bench;
  if (/overhead|shoulder press|military|arnold|push press/.test(name)) return CLIPS.overhead;
  if (/pull-?up|chin-?up|pulldown|pull down/.test(name)) return CLIPS.pullup;
  if (/row|face pull|rear delt/.test(name)) return CLIPS.row;
  if (/lunge|split squat|step-?up/.test(name)) return CLIPS.lunge;
  if (/squat|leg press|hack/.test(name)) return CLIPS.squat;
  if (/curl/.test(name) && !/leg curl|hamstring/.test(name)) return CLIPS.curl;
  if (/leg curl|hamstring curl/.test(name)) return CLIPS.rdl;
  if (/tricep|pushdown|extension|dip|kickback/.test(name)) return CLIPS.triceps;
  if (/lateral raise|side raise|side lateral/.test(name)) return CLIPS.lateral;
  if (/calf|calves/.test(name)) return CLIPS.calf;
  if (/plank/.test(name)) return CLIPS.plank;
  if (/crunch|sit-?up|ab /.test(name)) return CLIPS.crunch;
  const fallback = {
    squat: CLIPS.squat,
    hinge: CLIPS.deadlift,
    lunge: CLIPS.lunge,
    "horizontal-push": CLIPS.bench,
    "vertical-push": CLIPS.overhead,
    "horizontal-pull": CLIPS.row,
    "vertical-pull": CLIPS.pullup,
    "elbow-flexion": CLIPS.curl,
    "elbow-extension": CLIPS.triceps,
    core: CLIPS.crunch,
    isolation: CLIPS.lateral,
    compound: CLIPS.squat,
    cardio: CLIPS.lunge,
    stretch: CLIPS.rdl,
  };
  return fallback[pattern] || CLIPS.squat;
}

export function sampleClip(clipData, time) {
  const frames = clipData.frames;
  const u = ((((time % clipData.duration) + clipData.duration) % clipData.duration) / clipData.duration);
  let i = 0;
  while (i < frames.length - 2 && frames[i + 1].t < u) i += 1;
  const a = frames[i];
  const b = frames[i + 1] || frames[0];
  const span = Math.max(0.0001, b.t - a.t);
  let k = (u - a.t) / span;
  k = k * k * (3 - 2 * k);
  return { ...blendPose(a.pose, b.pose, k), prop: clipData.prop, camera: clipData.camera };
}

function blendPose(a, b, k) {
  const bones = {};
  const names = new Set([...Object.keys(a.bones || {}), ...Object.keys(b.bones || {})]);
  for (const name of names) {
    const aa = a.bones?.[name] || [0, 0, 0];
    const bb = b.bones?.[name] || [0, 0, 0];
    bones[name] = [
      aa[0] + (bb[0] - aa[0]) * k,
      aa[1] + (bb[1] - aa[1]) * k,
      aa[2] + (bb[2] - aa[2]) * k,
    ];
  }
  const ar = a.root || {};
  const br = b.root || {};
  return {
    bones,
    root: {
      x: (ar.x || 0) + ((br.x || 0) - (ar.x || 0)) * k,
      y: (ar.y || 0) + ((br.y || 0) - (ar.y || 0)) * k,
      z: (ar.z || 0) + ((br.z || 0) - (ar.z || 0)) * k,
      lie: k < 0.5 ? !!ar.lie : !!br.lie,
      prone: k < 0.5 ? !!ar.prone : !!br.prone,
    },
  };
}
