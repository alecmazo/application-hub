/** Keyframed exercise demos. Rotations are local Euler offsets in radians from the rest pose. */

const D = Math.PI / 180;

function pose(bones = {}, root = {}) {
  return { bones, root };
}

function clip(name, duration, frames) {
  return { name, duration, frames };
}

const STAND = pose();

export const CLIPS = {
  squat: clip("squat", 2.4, [
    { t: 0, pose: STAND },
    {
      t: 0.38,
      pose: pose(
        {
          LeftUpLeg: [78 * D, 0, 12 * D],
          RightUpLeg: [78 * D, 0, -12 * D],
          LeftLeg: [-112 * D, 0, 0],
          RightLeg: [-112 * D, 0, 0],
          LeftFoot: [26 * D, 0, 0],
          RightFoot: [26 * D, 0, 0],
          Spine: [14 * D, 0, 0],
          Spine01: [8 * D, 0, 0],
          LeftArm: [16 * D, 0, -62 * D],
          RightArm: [16 * D, 0, 62 * D],
        },
        { y: -0.34, z: 0.03 }
      ),
    },
    {
      t: 0.58,
      pose: pose(
        {
          LeftUpLeg: [78 * D, 0, 12 * D],
          RightUpLeg: [78 * D, 0, -12 * D],
          LeftLeg: [-112 * D, 0, 0],
          RightLeg: [-112 * D, 0, 0],
          LeftFoot: [26 * D, 0, 0],
          RightFoot: [26 * D, 0, 0],
          Spine: [14 * D, 0, 0],
          LeftArm: [16 * D, 0, -62 * D],
          RightArm: [16 * D, 0, 62 * D],
        },
        { y: -0.34, z: 0.03 }
      ),
    },
    { t: 1, pose: STAND },
  ]),
  deadlift: clip("deadlift", 2.6, [
    {
      t: 0,
      pose: pose(
        {
          LeftUpLeg: [42 * D, 0, 4 * D],
          RightUpLeg: [42 * D, 0, -4 * D],
          LeftLeg: [-48 * D, 0, 0],
          RightLeg: [-48 * D, 0, 0],
          Spine: [48 * D, 0, 0],
          Spine01: [18 * D, 0, 0],
          Spine02: [10 * D, 0, 0],
          LeftArm: [55 * D, 0, -8 * D],
          RightArm: [55 * D, 0, 8 * D],
          neck: [-18 * D, 0, 0],
        },
        { y: -0.18, z: 0.06 }
      ),
    },
    { t: 0.5, pose: STAND },
    {
      t: 1,
      pose: pose(
        {
          LeftUpLeg: [42 * D, 0, 4 * D],
          RightUpLeg: [42 * D, 0, -4 * D],
          LeftLeg: [-48 * D, 0, 0],
          RightLeg: [-48 * D, 0, 0],
          Spine: [48 * D, 0, 0],
          Spine01: [18 * D, 0, 0],
          LeftArm: [55 * D, 0, -8 * D],
          RightArm: [55 * D, 0, 8 * D],
        },
        { y: -0.18, z: 0.06 }
      ),
    },
  ]),
  rdl: clip("rdl", 2.6, [
    { t: 0, pose: STAND },
    {
      t: 0.5,
      pose: pose(
        {
          LeftUpLeg: [18 * D, 0, 0],
          RightUpLeg: [18 * D, 0, 0],
          LeftLeg: [-16 * D, 0, 0],
          RightLeg: [-16 * D, 0, 0],
          Spine: [62 * D, 0, 0],
          Spine01: [16 * D, 0, 0],
          LeftArm: [62 * D, 0, -6 * D],
          RightArm: [62 * D, 0, 6 * D],
          neck: [-20 * D, 0, 0],
        },
        { y: -0.08, z: 0.08 }
      ),
    },
    { t: 1, pose: STAND },
  ]),
  bench: clip("bench", 2.4, [
    {
      t: 0,
      pose: pose(
        {
          LeftArm: [0, 0, -78 * D],
          RightArm: [0, 0, 78 * D],
          LeftForeArm: [0, 82 * D, 0],
          RightForeArm: [0, -82 * D, 0],
          LeftUpLeg: [8 * D, 0, 0],
          RightUpLeg: [8 * D, 0, 0],
        },
        { lie: true }
      ),
    },
    {
      t: 0.5,
      pose: pose(
        {
          LeftArm: [-8 * D, 0, -18 * D],
          RightArm: [-8 * D, 0, 18 * D],
          LeftForeArm: [0, 8 * D, 0],
          RightForeArm: [0, -8 * D, 0],
        },
        { lie: true }
      ),
    },
    {
      t: 1,
      pose: pose(
        {
          LeftArm: [0, 0, -78 * D],
          RightArm: [0, 0, 78 * D],
          LeftForeArm: [0, 82 * D, 0],
          RightForeArm: [0, -82 * D, 0],
        },
        { lie: true }
      ),
    },
  ]),
  pushup: clip("pushup", 2.2, [
    {
      t: 0,
      pose: pose(
        {
          LeftArm: [0, 0, -70 * D],
          RightArm: [0, 0, 70 * D],
          LeftForeArm: [0, 70 * D, 0],
          RightForeArm: [0, -70 * D, 0],
          LeftUpLeg: [-8 * D, 0, 0],
          RightUpLeg: [-8 * D, 0, 0],
        },
        { lie: true, prone: true }
      ),
    },
    {
      t: 0.5,
      pose: pose(
        {
          LeftArm: [0, 0, -20 * D],
          RightArm: [0, 0, 20 * D],
          LeftForeArm: [0, 12 * D, 0],
          RightForeArm: [0, -12 * D, 0],
        },
        { lie: true, prone: true }
      ),
    },
    {
      t: 1,
      pose: pose(
        {
          LeftArm: [0, 0, -70 * D],
          RightArm: [0, 0, 70 * D],
          LeftForeArm: [0, 70 * D, 0],
          RightForeArm: [0, -70 * D, 0],
        },
        { lie: true, prone: true }
      ),
    },
  ]),
  overhead: clip("overhead", 2.3, [
    {
      t: 0,
      pose: pose({
        LeftArm: [0, 0, -95 * D],
        RightArm: [0, 0, 95 * D],
        LeftForeArm: [0, 95 * D, 0],
        RightForeArm: [0, -95 * D, 0],
      }),
    },
    {
      t: 0.5,
      pose: pose({
        LeftArm: [-8 * D, 0, -168 * D],
        RightArm: [-8 * D, 0, 168 * D],
        LeftForeArm: [0, 8 * D, 0],
        RightForeArm: [0, -8 * D, 0],
      }),
    },
    {
      t: 1,
      pose: pose({
        LeftArm: [0, 0, -95 * D],
        RightArm: [0, 0, 95 * D],
        LeftForeArm: [0, 95 * D, 0],
        RightForeArm: [0, -95 * D, 0],
      }),
    },
  ]),
  row: clip("row", 2.3, [
    {
      t: 0,
      pose: pose(
        {
          Spine: [52 * D, 0, 0],
          Spine01: [12 * D, 0, 0],
          LeftArm: [48 * D, 0, -10 * D],
          RightArm: [48 * D, 0, 10 * D],
          LeftUpLeg: [16 * D, 0, 0],
          RightUpLeg: [16 * D, 0, 0],
        },
        { y: -0.06 }
      ),
    },
    {
      t: 0.5,
      pose: pose(
        {
          Spine: [52 * D, 0, 0],
          Spine01: [12 * D, 0, 0],
          LeftArm: [8 * D, 0, -28 * D],
          RightArm: [8 * D, 0, 28 * D],
          LeftForeArm: [0, 78 * D, 0],
          RightForeArm: [0, -78 * D, 0],
          LeftUpLeg: [16 * D, 0, 0],
          RightUpLeg: [16 * D, 0, 0],
        },
        { y: -0.06 }
      ),
    },
    {
      t: 1,
      pose: pose(
        {
          Spine: [52 * D, 0, 0],
          LeftArm: [48 * D, 0, -10 * D],
          RightArm: [48 * D, 0, 10 * D],
        },
        { y: -0.06 }
      ),
    },
  ]),
  pullup: clip("pullup", 2.5, [
    {
      t: 0,
      pose: pose(
        {
          LeftArm: [-10 * D, 0, -168 * D],
          RightArm: [-10 * D, 0, 168 * D],
          LeftForeArm: [0, 12 * D, 0],
          RightForeArm: [0, -12 * D, 0],
        },
        { y: 0.12 }
      ),
    },
    {
      t: 0.5,
      pose: pose(
        {
          LeftArm: [-20 * D, 0, -150 * D],
          RightArm: [-20 * D, 0, 150 * D],
          LeftForeArm: [0, 95 * D, 0],
          RightForeArm: [0, -95 * D, 0],
          Spine: [-8 * D, 0, 0],
        },
        { y: 0.42 }
      ),
    },
    {
      t: 1,
      pose: pose(
        {
          LeftArm: [-10 * D, 0, -168 * D],
          RightArm: [-10 * D, 0, 168 * D],
        },
        { y: 0.12 }
      ),
    },
  ]),
  lunge: clip("lunge", 2.5, [
    { t: 0, pose: STAND },
    {
      t: 0.5,
      pose: pose(
        {
          LeftUpLeg: [62 * D, 0, 4 * D],
          LeftLeg: [-78 * D, 0, 0],
          RightUpLeg: [-18 * D, 0, -6 * D],
          RightLeg: [-62 * D, 0, 0],
          Spine: [6 * D, 0, 0],
          LeftArm: [8 * D, 0, -12 * D],
          RightArm: [8 * D, 0, 12 * D],
        },
        { y: -0.28, z: 0.12 }
      ),
    },
    { t: 1, pose: STAND },
  ]),
  curl: clip("curl", 2.1, [
    { t: 0, pose: STAND },
    {
      t: 0.5,
      pose: pose({
        LeftForeArm: [0, 118 * D, 0],
        RightForeArm: [0, -118 * D, 0],
        LeftArm: [8 * D, 0, -6 * D],
        RightArm: [8 * D, 0, 6 * D],
      }),
    },
    { t: 1, pose: STAND },
  ]),
  triceps: clip("triceps", 2.1, [
    {
      t: 0,
      pose: pose({
        LeftArm: [0, 0, -20 * D],
        RightArm: [0, 0, 20 * D],
        LeftForeArm: [0, 95 * D, 0],
        RightForeArm: [0, -95 * D, 0],
      }),
    },
    {
      t: 0.5,
      pose: pose({
        LeftArm: [0, 0, -12 * D],
        RightArm: [0, 0, 12 * D],
        LeftForeArm: [0, 8 * D, 0],
        RightForeArm: [0, -8 * D, 0],
      }),
    },
    {
      t: 1,
      pose: pose({
        LeftForeArm: [0, 95 * D, 0],
        RightForeArm: [0, -95 * D, 0],
      }),
    },
  ]),
  lateral: clip("lateral", 2.2, [
    { t: 0, pose: STAND },
    {
      t: 0.5,
      pose: pose({
        LeftArm: [0, 0, -88 * D],
        RightArm: [0, 0, 88 * D],
        LeftForeArm: [0, 8 * D, 0],
        RightForeArm: [0, -8 * D, 0],
      }),
    },
    { t: 1, pose: STAND },
  ]),
  hipthrust: clip("hipthrust", 2.4, [
    {
      t: 0,
      pose: pose(
        {
          LeftUpLeg: [78 * D, 0, 10 * D],
          RightUpLeg: [78 * D, 0, -10 * D],
          LeftLeg: [-95 * D, 0, 0],
          RightLeg: [-95 * D, 0, 0],
          Spine: [-8 * D, 0, 0],
        },
        { lie: true, y: -0.15 }
      ),
    },
    {
      t: 0.5,
      pose: pose(
        {
          LeftUpLeg: [42 * D, 0, 8 * D],
          RightUpLeg: [42 * D, 0, -8 * D],
          LeftLeg: [-70 * D, 0, 0],
          RightLeg: [-70 * D, 0, 0],
          Hips: [-18 * D, 0, 0],
        },
        { lie: true, y: 0.02 }
      ),
    },
    {
      t: 1,
      pose: pose(
        {
          LeftUpLeg: [78 * D, 0, 10 * D],
          RightUpLeg: [78 * D, 0, -10 * D],
          LeftLeg: [-95 * D, 0, 0],
          RightLeg: [-95 * D, 0, 0],
        },
        { lie: true, y: -0.15 }
      ),
    },
  ]),
  plank: clip("plank", 2.8, [
    {
      t: 0,
      pose: pose(
        {
          LeftArm: [0, 0, -70 * D],
          RightArm: [0, 0, 70 * D],
          LeftForeArm: [0, 88 * D, 0],
          RightForeArm: [0, -88 * D, 0],
        },
        { lie: true, prone: true }
      ),
    },
    {
      t: 0.5,
      pose: pose(
        {
          LeftArm: [0, 0, -70 * D],
          RightArm: [0, 0, 70 * D],
          LeftForeArm: [0, 88 * D, 0],
          RightForeArm: [0, -88 * D, 0],
          Spine: [3 * D, 0, 0],
        },
        { lie: true, prone: true }
      ),
    },
    {
      t: 1,
      pose: pose(
        {
          LeftArm: [0, 0, -70 * D],
          RightArm: [0, 0, 70 * D],
          LeftForeArm: [0, 88 * D, 0],
          RightForeArm: [0, -88 * D, 0],
        },
        { lie: true, prone: true }
      ),
    },
  ]),
  crunch: clip("crunch", 2.2, [
    {
      t: 0,
      pose: pose(
        {
          LeftUpLeg: [70 * D, 0, 8 * D],
          RightUpLeg: [70 * D, 0, -8 * D],
          LeftLeg: [-90 * D, 0, 0],
          RightLeg: [-90 * D, 0, 0],
        },
        { lie: true }
      ),
    },
    {
      t: 0.5,
      pose: pose(
        {
          Spine: [-28 * D, 0, 0],
          Spine01: [-16 * D, 0, 0],
          neck: [-10 * D, 0, 0],
          LeftUpLeg: [70 * D, 0, 8 * D],
          RightUpLeg: [70 * D, 0, -8 * D],
          LeftLeg: [-90 * D, 0, 0],
          RightLeg: [-90 * D, 0, 0],
        },
        { lie: true }
      ),
    },
    {
      t: 1,
      pose: pose(
        {
          LeftUpLeg: [70 * D, 0, 8 * D],
          RightUpLeg: [70 * D, 0, -8 * D],
          LeftLeg: [-90 * D, 0, 0],
          RightLeg: [-90 * D, 0, 0],
        },
        { lie: true }
      ),
    },
  ]),
  calf: clip("calf", 2.0, [
    { t: 0, pose: STAND },
    {
      t: 0.5,
      pose: pose(
        {
          LeftFoot: [-28 * D, 0, 0],
          RightFoot: [-28 * D, 0, 0],
        },
        { y: 0.06 }
      ),
    },
    { t: 1, pose: STAND },
  ]),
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
  const u = ((time % clipData.duration) + clipData.duration) % clipData.duration / clipData.duration;
  let i = 0;
  while (i < frames.length - 2 && frames[i + 1].t < u) i += 1;
  const a = frames[i];
  const b = frames[i + 1] || frames[0];
  const span = Math.max(0.0001, b.t - a.t);
  let k = (u - a.t) / span;
  k = k * k * (3 - 2 * k);
  return blendPose(a.pose, b.pose, k);
}

function blendPose(a, b, k) {
  const bones = {};
  const names = new Set([...Object.keys(a.bones || {}), ...Object.keys(b.bones || {})]);
  for (const name of names) {
    const aa = a.bones[name] || [0, 0, 0];
    const bb = b.bones[name] || [0, 0, 0];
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
