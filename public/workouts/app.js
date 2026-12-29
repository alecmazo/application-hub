(() => {
  const STORAGE_KEY = "muscle-map-v1";
  const MUSCLE_LABEL = {
    abs: "Abs",
    abductors: "Abductors",
    adductors: "Adductors",
    biceps: "Biceps",
    calves: "Calves",
    chest: "Chest",
    forearms: "Forearms",
    "front-delts": "Front delts",
    glutes: "Glutes",
    hamstrings: "Hamstrings",
    lats: "Lats",
    "lower-back": "Lower back",
    "mid-back": "Mid back",
    neck: "Neck",
    quads: "Quads",
    "rear-delts": "Rear delts",
    "side-delts": "Side delts",
    traps: "Traps",
    triceps: "Triceps",
  };
  const KEY_GROUPS = [
    "chest",
    "lats",
    "mid-back",
    "rear-delts",
    "front-delts",
    "side-delts",
    "biceps",
    "triceps",
    "quads",
    "hamstrings",
    "glutes",
    "calves",
    "abs",
    "lower-back",
  ];
  const EQUIPMENT = [
    ["any", "Any"],
    ["barbell", "Barbell"],
    ["dumbbell", "Dumbbell"],
    ["cable", "Cable"],
    ["machine", "Machine"],
    ["body only", "Body"],
    ["kettlebells", "Kettlebell"],
    ["bands", "Bands"],
    ["e-z curl bar", "EZ bar"],
  ];
  const ALIASES = {
    db: "dumbbell",
    bb: "barbell",
    kb: "kettlebell",
    bw: "body",
    bp: "bench press",
    ohp: "overhead press",
    rdl: "romanian deadlift",
    dl: "deadlift",
    pu: "pull up",
  };

  const state = {
    exercises: [],
    byId: new Map(),
    tab: "find",
    prevTab: "find",
    query: "",
    findEquipment: "any",
    bodyEquipment: "any",
    bodyView: "front",
    coverView: "front",
    coverRange: "workout",
    selectedMuscle: null,
    selectedId: null,
    altEquipment: "any",
    store: loadStore(),
  };

  const $ = (id) => document.getElementById(id);

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyStore();
      const parsed = JSON.parse(raw);
      return {
        draft: parsed.draft || emptyDraft(),
        workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
        availableEquipment: parsed.availableEquipment || "any",
      };
    } catch {
      return emptyStore();
    }
  }

  function emptyStore() {
    return { draft: emptyDraft(), workouts: [], availableEquipment: "any" };
  }

  function emptyDraft() {
    return {
      id: crypto.randomUUID(),
      startedAt: new Date().toISOString(),
      name: "",
      exercises: [],
    };
  }

  function saveStore() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.store));
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("hidden"), 1800);
  }

  function labelMuscle(id) {
    return MUSCLE_LABEL[id] || id;
  }

  function normalize(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function expandQuery(q) {
    return normalize(q)
      .split(" ")
      .filter(Boolean)
      .map((t) => ALIASES[t] || t)
      .join(" ");
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = i - 1;
      row[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = row[j];
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost);
        prev = tmp;
      }
    }
    return row[b.length];
  }

  function isSubsequence(needle, hay) {
    let i = 0;
    for (const ch of hay) {
      if (ch === needle[i]) i += 1;
      if (i === needle.length) return true;
    }
    return needle.length === 0;
  }

  function tokenScore(qt, tokens) {
    let best = 0;
    for (const tt of tokens) {
      if (tt === qt) best = Math.max(best, 100);
      else if (tt.startsWith(qt)) best = Math.max(best, 86);
      else if (tt.includes(qt)) best = Math.max(best, 70);
      else if (qt.length >= 3 && isSubsequence(qt, tt)) best = Math.max(best, 48);
      else if (qt.length >= 4) {
        const d = levenshtein(qt, tt);
        if (d === 1) best = Math.max(best, 62);
        else if (d === 2 && qt.length >= 6) best = Math.max(best, 44);
      }
    }
    return best;
  }

  function fuzzyScore(query, exercise) {
    const q = expandQuery(query);
    if (!q) return 1;
    const hay = normalize(
      [exercise.name, exercise.equipment, exercise.pattern, ...(exercise.aliases || [])].join(" ")
    );
    const name = normalize(exercise.name);
    const qTokens = q.split(" ");
    const hayTokens = hay.split(" ");
    let score = 0;
    for (const qt of qTokens) {
      const s = tokenScore(qt, hayTokens);
      if (!s) return 0;
      score += s;
    }
    if (name === q) score += 80;
    const nameTokens = name.split(" ");
    const extra = nameTokens.filter((t) => !qTokens.some((qt) => t.startsWith(qt)));
    score -= extra.length * 8;
    const benchQuery = qTokens.some((t) => "bench".startsWith(t) || t.startsWith("bench")) &&
      qTokens.some((t) => "press".startsWith(t) || t.startsWith("pres"));
    if (benchQuery && /\bbarbell bench press\b/.test(name) && !/(decline|incline|close|wide|guillotine)/.test(name)) {
      score += 70;
    }
    if (exercise.level === "beginner") score += 10;
    if (exercise.category === "strength") score += 8;
    if (
      /(powerlifting|chains|bands|smith|guillotine)/.test(name) &&
      !/(powerlifting|chains|bands|smith|guillotine)/.test(q)
    ) {
      score -= 70;
    }
    score -= Math.min(12, name.length / 12);
    return score;
  }

  function matchesEquipment(exercise, equipment) {
    return equipment === "any" || exercise.equipment === equipment;
  }

  function searchExercises(query, equipment) {
    return state.exercises
      .map((ex) => ({ ex, score: fuzzyScore(query, ex) }))
      .filter((row) => row.score > 0 && matchesEquipment(row.ex, equipment))
      .sort((a, b) => b.score - a.score || a.ex.name.localeCompare(b.ex.name))
      .slice(0, 40)
      .map((row) => row.ex);
  }

  function exercisesForMuscle(muscle, equipment) {
    const rank = (ex) => {
      if (ex.primaryMuscles.includes(muscle)) return 3;
      if (ex.secondaryMuscles.includes(muscle)) return 2;
      if ((ex.stabilizers || []).includes(muscle)) return 1;
      return 0;
    };
    return state.exercises
      .filter((ex) => rank(ex) > 0 && matchesEquipment(ex, equipment))
      .filter((ex) => ex.category !== "stretching" && ex.category !== "cardio")
      .sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name))
      .slice(0, 50);
  }

  function muscleWeight(ex) {
    const w = {};
    for (const m of ex.primaryMuscles) w[m] = 1;
    for (const m of ex.secondaryMuscles) w[m] = Math.max(w[m] || 0, 0.45);
    for (const m of ex.stabilizers || []) w[m] = Math.max(w[m] || 0, 0.18);
    return w;
  }

  function overlapScore(a, b) {
    const wa = muscleWeight(a);
    const wb = muscleWeight(b);
    const keys = new Set([...Object.keys(wa), ...Object.keys(wb)]);
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (const k of keys) {
      const xa = wa[k] || 0;
      const xb = wb[k] || 0;
      dot += xa * xb;
      na += xa * xa;
      nb += xb * xb;
    }
    if (!na || !nb) return 0;
    let score = dot / Math.sqrt(na * nb);
    if (a.pattern && a.pattern === b.pattern) score += 0.08;
    if (a.mechanic && a.mechanic === b.mechanic) score += 0.03;
    return score;
  }

  function alternativesFor(exercise, equipment) {
    return state.exercises
      .filter((ex) => ex.id !== exercise.id && matchesEquipment(ex, equipment))
      .filter((ex) => ex.category !== "stretching")
      .map((ex) => ({ ex, score: overlapScore(exercise, ex) }))
      .filter((row) => row.score >= 0.45)
      .sort((a, b) => b.score - a.score || a.ex.name.localeCompare(b.ex.name))
      .slice(0, 12);
  }

  function emptySets() {
    return [
      { reps: 8, weight: 0, done: false },
      { reps: 8, weight: 0, done: false },
      { reps: 8, weight: 0, done: false },
    ];
  }

  function addToDraft(exercise) {
    const existing = state.store.draft.exercises.find((e) => e.exerciseId === exercise.id);
    if (existing) {
      toast("Already in today’s workout");
      return;
    }
    state.store.draft.exercises.push({
      exerciseId: exercise.id,
      name: exercise.name,
      sets: emptySets(),
    });
    saveStore();
    toast("Added to workout");
    renderLog();
  }

  function workoutVolume(entries) {
    const vol = {};
    for (const entry of entries) {
      const ex = state.byId.get(entry.exerciseId);
      if (!ex) continue;
      const sets = (entry.sets || []).filter((s) => s.done || Number(s.reps) > 0);
      const n = Math.max(sets.length, 1);
      const add = (muscle, amount) => {
        vol[muscle] = (vol[muscle] || 0) + amount * n;
      };
      for (const m of ex.primaryMuscles) add(m, 1);
      for (const m of ex.secondaryMuscles) add(m, 0.4);
      for (const m of ex.stabilizers || []) add(m, 0.15);
    }
    return vol;
  }

  function weekEntries() {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const entries = [];
    for (const w of state.store.workouts) {
      if (new Date(w.finishedAt || w.startedAt).getTime() >= cutoff) {
        entries.push(...(w.exercises || []));
      }
    }
    entries.push(...state.store.draft.exercises);
    return entries;
  }

  function heatLevel(value, max) {
    if (!value) return 0;
    const r = value / Math.max(max, 1);
    if (r < 0.2) return 1;
    if (r < 0.4) return 2;
    if (r < 0.7) return 3;
    return 4;
  }

  function svgBody(view) {
    if (view === "back") {
      return `
        <svg viewBox="0 0 240 500" role="img" aria-label="Back muscle map">
          <ellipse class="sil" cx="120" cy="38" rx="24" ry="28"/>
          <path class="sil" d="M108 64 h24 v18 h-24 z"/>
          <path class="sil" d="M78 86 c-8 8-16 18-18 34 l8 86 c2 18 10 30 22 36 h60 c12-6 20-18 22-36 l8-86 c-2-16-10-26-18-34 z"/>
          <path class="sil" d="M78 92 c-22 8-34 28-32 52 l10 70 c2 10 10 16 18 12 l8-46 z"/>
          <path class="sil" d="M162 92 c22 8 34 28 32 52 l-10 70 c-2 10-10 16-18 12 l-8-46 z"/>
          <path class="sil" d="M86 248 c-4 40-6 86-4 128 h28 c2-42 2-86 0-128 z"/>
          <path class="sil" d="M126 248 c-2 42-2 86 0 128 h28 c2-42 0-86-4-128 z"/>
          ${muscle("traps", "M92 78 h56 l-10 34 h-36 z")}
          ${muscle("rear-delts", "M70 90 a16 14 0 1 0 0.1 0 M170 90 a16 14 0 1 0 0.1 0")}
          ${muscle("mid-back", "M96 112 h48 v40 h-48 z")}
          ${muscle("lats", "M78 118 c-8 18-8 40 2 58 h18 v-62 z M162 118 c8 18 8 40-2 58 h-18 v-62 z")}
          ${muscle("lower-back", "M98 154 h44 v30 h-44 z")}
          ${muscle("triceps", "M50 118 h20 v58 h-20 z M170 118 h20 v58 h-20 z")}
          ${muscle("forearms", "M46 178 h18 v46 h-18 z M176 178 h18 v46 h-18 z")}
          ${muscle("glutes", "M86 198 h68 v40 h-68 z")}
          ${muscle("abductors", "M74 206 h14 v32 h-14 z M152 206 h14 v32 h-14 z")}
          ${muscle("hamstrings", "M88 242 h26 v86 h-26 z M126 242 h26 v86 h-26 z")}
          ${muscle("calves", "M90 334 h22 v58 h-22 z M128 334 h22 v58 h-22 z")}
        </svg>`;
    }
    return `
      <svg viewBox="0 0 240 500" role="img" aria-label="Front muscle map">
        <ellipse class="sil" cx="120" cy="38" rx="24" ry="28"/>
        <path class="sil" d="M108 64 h24 v18 h-24 z"/>
        <path class="sil" d="M78 86 c-8 8-16 18-18 34 l8 86 c2 18 10 30 22 36 h60 c12-6 20-18 22-36 l8-86 c-2-16-10-26-18-34 z"/>
        <path class="sil" d="M78 92 c-22 8-34 28-32 52 l10 70 c2 10 10 16 18 12 l8-46 z"/>
        <path class="sil" d="M162 92 c22 8 34 28 32 52 l-10 70 c-2 10-10 16-18 12 l-8-46 z"/>
        <path class="sil" d="M86 248 c-4 40-6 86-4 128 h28 c2-42 2-86 0-128 z"/>
        <path class="sil" d="M126 248 c-2 42-2 86 0 128 h28 c2-42 0-86-4-128 z"/>
        ${muscle("neck", "M108 64 h24 v16 h-24 z")}
        ${muscle("traps", "M90 78 h60 l-12 18 h-36 z")}
        ${muscle("side-delts", "M68 90 a16 14 0 1 0 0.1 0 M172 90 a16 14 0 1 0 0.1 0")}
        ${muscle("front-delts", "M86 92 h20 v24 h-20 z M134 92 h20 v24 h-20 z")}
          ${muscle("chest", "M86 116 h68 v36 h-68 z")}
        ${muscle("biceps", "M50 118 h20 v56 h-20 z M170 118 h20 v56 h-20 z")}
        ${muscle("forearms", "M46 176 h18 v48 h-18 z M176 176 h18 v48 h-18 z")}
        ${muscle("abs", "M98 154 h44 v58 h-44 z")}
        ${muscle("adductors", "M104 236 h32 v40 h-32 z")}
        ${muscle("quads", "M86 242 h28 v90 h-28 z M126 242 h28 v90 h-28 z")}
        ${muscle("calves", "M90 338 h22 v56 h-22 z M128 338 h22 v56 h-22 z")}
      </svg>`;
  }

  function muscle(id, d) {
    const parts = d.split(/(?=M)/).map((part) => part.trim()).filter(Boolean);
    return parts
      .map(
        (part) =>
          `<g class="muscle" data-muscle="${id}" tabindex="0" role="button" aria-label="${labelMuscle(id)}"><path class="hit" d="${part}"></path></g>`
      )
      .join("");
  }

  function paintMap(container, view, mode, payload) {
    container.innerHTML = svgBody(view);
    container.querySelectorAll(".muscle").forEach((g) => {
      const id = g.getAttribute("data-muscle");
      g.classList.remove("primary", "secondary", "stab", "selected", "heat-0", "heat-1", "heat-2", "heat-3", "heat-4");
      if (mode === "roles" && payload) {
        if (payload.primaryMuscles.includes(id)) g.classList.add("primary");
        else if (payload.secondaryMuscles.includes(id)) g.classList.add("secondary");
        else if ((payload.stabilizers || []).includes(id)) g.classList.add("stab");
      } else if (mode === "heat" && payload) {
        const max = Math.max(0, ...Object.values(payload));
        g.classList.add("heat-" + heatLevel(payload[id] || 0, max));
      }
      if (state.selectedMuscle === id && mode === "browse") g.classList.add("selected");
      const pick = () => onMuscleTap(id, mode);
      g.addEventListener("click", pick);
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick();
        }
      });
    });
  }

  function onMuscleTap(id, mode) {
    if (mode === "browse" || mode === "heat") {
      state.selectedMuscle = id;
      state.tab = "body";
      render();
    }
  }

  function exerciseCard(ex, extra) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "card ex-card";
    btn.innerHTML = `
      <h3>${escapeHtml(ex.name)}</h3>
      <div class="meta">
        <span class="pill">${escapeHtml(ex.equipment)}</span>
        <span class="pill">${escapeHtml(ex.level || "")}</span>
        <span class="pill">${escapeHtml(ex.pattern || "")}</span>
      </div>
      <div class="meta">
        ${ex.primaryMuscles.map((m) => `<span class="pill primary">${escapeHtml(labelMuscle(m))}</span>`).join("")}
        ${ex.secondaryMuscles.map((m) => `<span class="pill secondary">${escapeHtml(labelMuscle(m))}</span>`).join("")}
      </div>
      ${extra || ""}
    `;
    btn.addEventListener("click", () => openDetail(ex.id));
    return btn;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderChips(container, current, onPick) {
    container.innerHTML = "";
    for (const [id, label] of EQUIPMENT) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (current === id ? " active" : "");
      b.textContent = label;
      b.addEventListener("click", () => onPick(id));
      container.appendChild(b);
    }
  }

  function renderFind() {
    renderChips($("find-equipment"), state.findEquipment, (id) => {
      state.findEquipment = id;
      renderFind();
    });
    const results = searchExercises(state.query, state.findEquipment);
    $("find-status").textContent = state.query
      ? `${results.length} match${results.length === 1 ? "" : "es"}`
      : `${state.exercises.length} exercises · type to search`;
    const box = $("find-results");
    box.innerHTML = "";
    const list = state.query
      ? results
      : state.exercises
          .filter((e) => matchesEquipment(e, state.findEquipment) && e.category !== "stretching")
          .slice(0, 12);
    if (!list.length) {
      box.innerHTML = `<div class="empty">No exercises match that search.</div>`;
      return;
    }
    for (const ex of list) box.appendChild(exerciseCard(ex));
  }

  function renderBody() {
    document.querySelectorAll("[data-body-view]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-body-view") === state.bodyView);
    });
    paintMap($("body-map-browse"), state.bodyView, "browse");
    renderChips($("body-equipment"), state.bodyEquipment, (id) => {
      state.bodyEquipment = id;
      renderBody();
    });
    const heading = $("body-heading");
    const box = $("body-results");
    box.innerHTML = "";
    if (!state.selectedMuscle) {
      heading.textContent = "Choose a muscle";
      box.innerHTML = `<div class="empty">Tap chest, hamstrings, rear delts, or any other region.</div>`;
      return;
    }
    heading.textContent = labelMuscle(state.selectedMuscle);
    const list = exercisesForMuscle(state.selectedMuscle, state.bodyEquipment);
    if (!list.length) {
      box.innerHTML = `<div class="empty">No exercises for that muscle with this equipment.</div>`;
      return;
    }
    for (const ex of list) box.appendChild(exerciseCard(ex));
  }

  function renderLog() {
    const draft = state.store.draft;
    $("draft-meta").textContent = draft.exercises.length
      ? `${draft.exercises.length} exercise${draft.exercises.length === 1 ? "" : "s"} · saved on this phone`
      : "Add exercises as you go. Saved on this phone.";
    const list = $("draft-list");
    list.innerHTML = "";
    if (!draft.exercises.length) {
      list.innerHTML = `<div class="empty">No exercises yet. Search or tap a muscle, then add it here.</div>`;
    }
    draft.exercises.forEach((entry, idx) => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="log-head">
          <strong>${escapeHtml(entry.name)}</strong>
          <button type="button" class="btn ghost" data-remove="${idx}">Remove</button>
        </div>
        <div class="set-grid set-head"><span>Set</span><span>lb</span><span>Reps</span><span></span></div>
      `;
      entry.sets.forEach((set, sidx) => {
        const row = document.createElement("div");
        row.className = "set-grid";
        row.innerHTML = `
          <span>${sidx + 1}</span>
          <input class="num" inputmode="decimal" value="${set.weight || ""}" aria-label="Weight set ${sidx + 1}">
          <input class="num" inputmode="numeric" value="${set.reps || ""}" aria-label="Reps set ${sidx + 1}">
          <button type="button" class="btn ${set.done ? "primary" : ""}" aria-label="Mark set ${sidx + 1} done">${set.done ? "✓" : "○"}</button>
        `;
        const [w, r] = row.querySelectorAll("input");
        w.addEventListener("change", () => {
          set.weight = Number(w.value) || 0;
          saveStore();
        });
        r.addEventListener("change", () => {
          set.reps = Number(r.value) || 0;
          saveStore();
        });
        row.querySelector("button").addEventListener("click", () => {
          set.done = !set.done;
          saveStore();
          renderLog();
        });
        card.appendChild(row);
      });
      const addSet = document.createElement("button");
      addSet.type = "button";
      addSet.className = "btn";
      addSet.textContent = "Add set";
      addSet.addEventListener("click", () => {
        const last = entry.sets[entry.sets.length - 1] || { reps: 8, weight: 0 };
        entry.sets.push({ reps: last.reps, weight: last.weight, done: false });
        saveStore();
        renderLog();
      });
      card.appendChild(addSet);
      card.querySelector("[data-remove]").addEventListener("click", () => {
        draft.exercises.splice(idx, 1);
        saveStore();
        renderLog();
      });
      list.appendChild(card);
    });

    const hist = $("history-list");
    hist.innerHTML = "";
    if (!state.store.workouts.length) {
      hist.innerHTML = `<div class="empty">Saved workouts will show up here.</div>`;
    }
    for (const w of state.store.workouts) {
      const card = document.createElement("div");
      card.className = "card";
      const when = new Date(w.finishedAt || w.startedAt);
      card.innerHTML = `
        <strong>${escapeHtml(w.name || "Workout")}</strong>
        <p class="muted">${when.toLocaleString()} · ${w.exercises.length} exercises</p>
        <p>${w.exercises.map((e) => escapeHtml(e.name)).join(" · ")}</p>
      `;
      hist.appendChild(card);
    }
  }

  function renderCover() {
    document.querySelectorAll("[data-cover-range]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-cover-range") === state.coverRange);
    });
    document.querySelectorAll("[data-cover-view]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-cover-view") === state.coverView);
    });
    const entries = state.coverRange === "week" ? weekEntries() : state.store.draft.exercises;
    const vol = workoutVolume(entries);
    paintMap($("body-map-cover"), state.coverView, "heat", vol);
    const max = Math.max(1, ...KEY_GROUPS.map((m) => vol[m] || 0));
    const bars = $("cover-bars");
    bars.innerHTML = "";
    for (const m of KEY_GROUPS) {
      const v = vol[m] || 0;
      const row = document.createElement("div");
      row.className = "bar-row";
      row.innerHTML = `<span>${labelMuscle(m)}</span><div class="track"><div class="fill ${v ? "" : "gap"}" style="width:${Math.round((v / max) * 100)}%"></div></div><span>${v ? v.toFixed(1) : "0"}</span>`;
      bars.appendChild(row);
    }
    const gaps = KEY_GROUPS.filter((m) => (vol[m] || 0) < max * 0.18);
    const box = $("cover-gaps");
    box.innerHTML = "";
    if (!entries.length) {
      box.innerHTML = `<div class="empty">Log a workout to see coverage and neglected groups.</div>`;
      return;
    }
    if (!gaps.length) {
      box.innerHTML = `<div class="empty">No major gaps in this range. Keep the balanced work going.</div>`;
      return;
    }
    for (const m of gaps) {
      const wrap = document.createElement("div");
      wrap.className = "card";
      wrap.innerHTML = `<strong>${labelMuscle(m)} looks light</strong><p class="muted">Try one of these to fill the gap.</p>`;
      const suggestions = exercisesForMuscle(m, state.store.availableEquipment).slice(0, 3);
      for (const ex of suggestions) wrap.appendChild(exerciseCard(ex));
      box.appendChild(wrap);
    }
  }

  function openDetail(id) {
    state.prevTab = state.tab === "detail" ? state.prevTab : state.tab;
    state.selectedId = id;
    state.tab = "detail";
    render();
  }

  function renderDetail() {
    const ex = state.byId.get(state.selectedId);
    const root = $("detail-body");
    if (!ex) {
      root.innerHTML = `<div class="empty">Exercise not found.</div>`;
      return;
    }
    const alts = alternativesFor(ex, state.altEquipment);
    root.innerHTML = `
      <h2>${escapeHtml(ex.name)}</h2>
      <div class="meta">
        <span class="pill">${escapeHtml(ex.equipment)}</span>
        <span class="pill">${escapeHtml(ex.level || "")}</span>
        <span class="pill">${escapeHtml(ex.mechanic || "")}</span>
        <span class="pill">${escapeHtml(ex.pattern || "")}</span>
        <span class="pill">${escapeHtml(ex.force || "")}</span>
      </div>
      <div class="seg" style="margin-top:12px">
        <button type="button" class="seg-btn active" data-detail-view="front">Front</button>
        <button type="button" class="seg-btn" data-detail-view="back">Back</button>
      </div>
      <div id="detail-map" class="map-wrap"></div>
      <div class="legend">
        <span><i class="swatch" style="background:var(--primary)"></i> Primary</span>
        <span><i class="swatch" style="background:var(--secondary)"></i> Secondary</span>
        <span><i class="swatch" style="background:var(--stab)"></i> Stabilizer</span>
      </div>
      <h2>Muscles worked</h2>
      <div class="meta">
        ${ex.primaryMuscles.map((m) => `<span class="pill primary">Primary · ${escapeHtml(labelMuscle(m))}</span>`).join("")}
        ${ex.secondaryMuscles.map((m) => `<span class="pill secondary">Secondary · ${escapeHtml(labelMuscle(m))}</span>`).join("")}
        ${(ex.stabilizers || []).map((m) => `<span class="pill stab">Stabilizer · ${escapeHtml(labelMuscle(m))}</span>`).join("")}
      </div>
      <div class="btn-row">
        <button type="button" class="btn primary" id="add-detail">Add to workout</button>
      </div>
      <h2>How to do it</h2>
      <ol class="steps">${(ex.instructions || []).map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ol>
      <h2>Alternatives</h2>
      <p class="muted">Ranked by muscle overlap. Filter by the equipment you have.</p>
      <div class="chip-row" id="alt-equipment"></div>
      <div id="alt-list" class="stack"></div>
    `;
    let view = ex.primaryMuscles.some((m) => ["lats", "mid-back", "lower-back", "rear-delts", "glutes", "hamstrings", "triceps"].includes(m))
      ? "back"
      : "front";
    const paint = () => {
      paintMap($("detail-map"), view, "roles", ex);
      root.querySelectorAll("[data-detail-view]").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-detail-view") === view);
      });
    };
    paint();
    root.querySelectorAll("[data-detail-view]").forEach((b) => {
      b.addEventListener("click", () => {
        view = b.getAttribute("data-detail-view");
        paint();
      });
    });
    $("add-detail").addEventListener("click", () => addToDraft(ex));
    renderChips($("alt-equipment"), state.altEquipment, (id) => {
      state.altEquipment = id;
      renderDetail();
    });
    const list = $("alt-list");
    if (!alts.length) {
      list.innerHTML = `<div class="empty">No close alternatives with that equipment.</div>`;
    } else {
      for (const row of alts) {
        list.appendChild(
          exerciseCard(
            row.ex,
            `<p class="muted">Overlap ${Math.min(100, Math.round(row.score * 100))}%</p>`
          )
        );
      }
    }
  }

  function setTab(tab) {
    state.tab = tab;
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("hidden", v.getAttribute("data-view") !== state.tab);
    });
    document.querySelectorAll(".tab").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-tab") === state.tab);
    });
    if (state.tab === "find") renderFind();
    if (state.tab === "body") renderBody();
    if (state.tab === "log") renderLog();
    if (state.tab === "cover") renderCover();
    if (state.tab === "detail") renderDetail();
  }

  function saveWorkout() {
    if (!state.store.draft.exercises.length) {
      toast("Add an exercise first");
      return;
    }
    const finished = {
      ...state.store.draft,
      finishedAt: new Date().toISOString(),
      name: state.store.draft.name || "Workout",
    };
    state.store.workouts.unshift(finished);
    state.store.draft = emptyDraft();
    saveStore();
    toast("Workout saved");
    renderLog();
  }

  function exportHistory() {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...state.store }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "muscle-map-history.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function importHistory(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.workouts)) throw new Error("Missing workouts");
        state.store.workouts = parsed.workouts;
        if (parsed.draft) state.store.draft = parsed.draft;
        saveStore();
        toast("History imported");
        renderLog();
      } catch {
        toast("Could not import that file");
      }
    };
    reader.readAsText(file);
  }

  function bind() {
    $("exercise-search").addEventListener("input", (e) => {
      state.query = e.target.value;
      renderFind();
    });
    document.querySelectorAll(".tab").forEach((b) => {
      b.addEventListener("click", () => setTab(b.getAttribute("data-tab")));
    });
    document.querySelectorAll("[data-body-view]").forEach((b) => {
      b.addEventListener("click", () => {
        state.bodyView = b.getAttribute("data-body-view");
        renderBody();
      });
    });
    document.querySelectorAll("[data-cover-view]").forEach((b) => {
      b.addEventListener("click", () => {
        state.coverView = b.getAttribute("data-cover-view");
        renderCover();
      });
    });
    document.querySelectorAll("[data-cover-range]").forEach((b) => {
      b.addEventListener("click", () => {
        state.coverRange = b.getAttribute("data-cover-range");
        renderCover();
      });
    });
    $("detail-back").addEventListener("click", () => setTab(state.prevTab || "find"));
    $("save-workout").addEventListener("click", saveWorkout);
    $("goto-find").addEventListener("click", () => setTab("find"));
    $("clear-draft").addEventListener("click", () => {
      state.store.draft = emptyDraft();
      saveStore();
      renderLog();
    });
    $("export-history").addEventListener("click", exportHistory);
    $("import-history").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) importHistory(file);
      e.target.value = "";
    });
  }

  async function init() {
    bind();
    try {
      const res = await fetch("exercises.json");
      if (!res.ok) throw new Error("Could not load exercises");
      const data = await res.json();
      state.exercises = data.exercises || [];
      state.byId = new Map(state.exercises.map((ex) => [ex.id, ex]));
      $("find-status").textContent = `${state.exercises.length} exercises · type to search`;
      render();
    } catch (err) {
      $("find-status").textContent = err instanceof Error ? err.message : "Failed to load exercises";
    }
  }

  init();
})();
