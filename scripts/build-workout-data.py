#!/usr/bin/env python3
"""Build the bundled workout exercise JSON from yuhonas/free-exercise-db.

Source data is public domain (The Unlicense). Images are omitted because their
copyright status is unclear.

Usage:
  python3 scripts/build-workout-data.py
  python3 scripts/build-workout-data.py --source /path/to/exercises.json
"""

from __future__ import annotations

import argparse
import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "workouts" / "exercises.json"
DEFAULT_URL = (
    "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/dist/exercises.json"
)

MUSCLE_MAP = {
    "abdominals": "abs",
    "abductors": "abductors",
    "adductors": "adductors",
    "biceps": "biceps",
    "calves": "calves",
    "chest": "chest",
    "forearms": "forearms",
    "glutes": "glutes",
    "hamstrings": "hamstrings",
    "lats": "lats",
    "lower back": "lower-back",
    "middle back": "mid-back",
    "neck": "neck",
    "quadriceps": "quads",
    "shoulders": "shoulders",
    "traps": "traps",
    "triceps": "triceps",
}

REAR_HINTS = (
    "rear delt",
    "rear-delt",
    "reverse fly",
    "reverse flye",
    "face pull",
    "rear lateral",
    "bent over lateral",
    "reverse pec",
)
FRONT_HINTS = (
    "front raise",
    "front delt",
    "military press",
    "overhead press",
    "shoulder press",
    "arnold press",
    "push press",
)
SIDE_HINTS = (
    "lateral raise",
    "side raise",
    "side lateral",
    "upright row",
)


def slug_muscle(name: str) -> str:
    return MUSCLE_MAP.get(name, name.replace(" ", "-"))


def refine_shoulders(muscles: list[str], exercise_name: str, role: str) -> list[str]:
    if "shoulders" not in muscles:
        return muscles
    lower = exercise_name.lower()
    replacement: list[str]
    if any(h in lower for h in REAR_HINTS):
        replacement = ["rear-delts"]
    elif any(h in lower for h in FRONT_HINTS):
        replacement = ["front-delts"]
    elif any(h in lower for h in SIDE_HINTS):
        replacement = ["side-delts"]
    elif role == "primary":
        replacement = ["front-delts", "side-delts"]
    else:
        replacement = ["front-delts"]
    out: list[str] = []
    for m in muscles:
        if m == "shoulders":
            for r in replacement:
                if r not in out:
                    out.append(r)
        elif m not in out:
            out.append(m)
    return out


def infer_pattern(ex: dict) -> str:
    name = ex["name"].lower()
    category = (ex.get("category") or "").lower()
    mechanic = (ex.get("mechanic") or "").lower()
    if category == "cardio":
        return "cardio"
    if category == "stretching":
        return "stretch"
    if any(k in name for k in ("squat", "leg press", "hack squat")):
        return "squat"
    if any(
        k in name
        for k in (
            "deadlift",
            "romanian",
            "good morning",
            "hip hinge",
            "kettlebell swing",
            "pull-through",
        )
    ):
        return "hinge"
    if any(k in name for k in ("lunge", "split squat", "step-up", "step up")):
        return "lunge"
    if any(
        k in name
        for k in ("bench", "push-up", "push up", "chest press", "fly", "flye", "pec deck")
    ):
        return "horizontal-push"
    if any(
        k in name
        for k in (
            "overhead",
            "military",
            "shoulder press",
            "push press",
            "arnold",
            "handstand",
        )
    ):
        return "vertical-push"
    if any(k in name for k in ("row", "face pull", "reverse fly", "rear delt")):
        return "horizontal-pull"
    if any(k in name for k in ("pull-up", "pull up", "chin-up", "chin up", "pulldown", "pull down")):
        return "vertical-pull"
    if "curl" in name:
        return "elbow-flexion"
    if any(k in name for k in ("extension", "pushdown", "push-down", "dip", "kickback")):
        return "elbow-extension"
    if any(k in name for k in ("crunch", "sit-up", "sit up", "plank", "ab ", "raise")) and "calf" not in name:
        if any(k in name for k in ("crunch", "sit-up", "sit up", "plank", "ab")):
            return "core"
    if mechanic == "isolation":
        return "isolation"
    return "compound"


def infer_stabilizers(primary: list[str], secondary: list[str], pattern: str, mechanic: str | None) -> list[str]:
    used = set(primary) | set(secondary)
    stabs: list[str] = []

    def add(muscle: str) -> None:
        if muscle not in used and muscle not in stabs:
            stabs.append(muscle)

    if mechanic == "compound" or pattern in {
        "squat",
        "hinge",
        "lunge",
        "horizontal-push",
        "vertical-push",
        "horizontal-pull",
        "vertical-pull",
    }:
        add("abs")
    if pattern in {"squat", "hinge"}:
        add("lower-back")
    if pattern == "hinge":
        add("traps")
        add("forearms")
    if pattern == "vertical-push":
        add("traps")
    return stabs


def aliases_for(name: str, equipment: str | None) -> list[str]:
    lower = name.lower()
    aliases = [lower]
    replacements = {
        "dumbbell": "db",
        "barbell": "bb",
        "kettlebell": "kb",
        "bodyweight": "bw",
    }
    for full, short in replacements.items():
        if full in lower:
            aliases.append(lower.replace(full, short))
    if "bench press" in lower:
        aliases.append(lower.replace("bench press", "bp"))
    if "overhead press" in lower or "shoulder press" in lower:
        aliases.append("ohp")
    if "romanian deadlift" in lower:
        aliases.append("rdl")
    if equipment:
        aliases.append(f"{equipment} {lower}")
    # unique, preserve order
    seen = set()
    out = []
    for a in aliases:
        a = re.sub(r"\s+", " ", a).strip()
        if a and a not in seen:
            seen.add(a)
            out.append(a)
    return out


def transform(raw: list[dict]) -> dict:
    exercises = []
    for item in raw:
        name = item["name"]
        primary = [slug_muscle(m) for m in item.get("primaryMuscles") or []]
        secondary = [slug_muscle(m) for m in item.get("secondaryMuscles") or []]
        primary = refine_shoulders(primary, name, "primary")
        secondary = refine_shoulders(secondary, name, "secondary")
        secondary = [m for m in secondary if m not in primary]
        pattern = infer_pattern(item)
        stabilizers = infer_stabilizers(
            primary, secondary, pattern, item.get("mechanic")
        )
        exercises.append(
            {
                "id": item["id"],
                "name": name,
                "force": item.get("force"),
                "level": item.get("level"),
                "mechanic": item.get("mechanic"),
                "equipment": item.get("equipment") or "other",
                "category": item.get("category"),
                "pattern": pattern,
                "primaryMuscles": primary,
                "secondaryMuscles": secondary,
                "stabilizers": stabilizers,
                "instructions": item.get("instructions") or [],
                "aliases": aliases_for(name, item.get("equipment")),
            }
        )
    exercises.sort(key=lambda e: e["name"].lower())
    return {
        "source": {
            "name": "Free Exercise DB",
            "url": "https://github.com/yuhonas/free-exercise-db",
            "license": "Unlicense",
            "licenseUrl": "https://unlicense.org",
            "notes": "JSON exercise data is public domain. Images from the upstream project are omitted because their copyright is unclear. Shoulder muscles are split into front, side, and rear delts from exercise names. Stabilizers and movement patterns are inferred for gym use.",
        },
        "exercises": exercises,
    }


def load_source(path: Path | None) -> list[dict]:
    if path:
        return json.loads(path.read_text())
    with urllib.request.urlopen(DEFAULT_URL, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=None)
    args = parser.parse_args()
    raw = load_source(args.source)
    payload = transform(raw)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, separators=(",", ":"), ensure_ascii=False))
    print(f"Wrote {len(payload['exercises'])} exercises to {OUT}")


if __name__ == "__main__":
    main()
