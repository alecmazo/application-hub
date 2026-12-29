import { getViewer } from "./viewer.js";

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
    "chest", "lats", "mid-back", "rear-delts", "front-delts", "side-delts",
    "biceps", "triceps", "quads", "hamstrings", "glutes", "calves", "abs", "lower-back",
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
  ];

  const state = {
    exercises: [],
    byId: new Map(),
    view: "dash",
    equipment: "any",
    bodyView: "front",
    coverView: "front",
    coverRange: "workout",
    selectedMuscle: null,
    selectedId: null,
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
      };
    } catch {
      return emptyStore();
    }
  }

  function emptyStore() {
    return { draft: emptyDraft(), workouts: [] };
  }

  function emptyDraft() {
    return { id: crypto.randomUUID(), startedAt: new Date().toISOString(), name: "", exercises: [] };
  }

  function saveStore() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.store));
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.add("hidden"), 1800);
  }

  function labelMuscle(id) {
    return MUSCLE_LABEL[id] || id;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function matchesEquipment(ex, equipment) {
    return equipment === "any" || ex.equipment === equipment;
  }

  function exercisesForMuscle(muscle, equipment) {
    return state.exercises
      .filter((ex) => ex.primaryMuscles.includes(muscle) && matchesEquipment(ex, equipment))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  function embedUrl(video) {
    const params = new URLSearchParams({
      autoplay: "1",
      mute: "1",
      playsinline: "1",
      rel: "0",
      modestbranding: "1",
      loop: "1",
      playlist: video.id,
      start: String(video.start || 0),
    });
    if (video.end) params.set("end", String(video.end));
    return `https://www.youtube-nocookie.com/embed/${video.id}?${params.toString()}`;
  }

  function paintMap(container, view, mode, payload) {
    const viewer = getViewer();
    void viewer
      .mount(container, {
        onPick: (id) => {
          if (mode !== "browse") return;
          state.selectedMuscle = id;
          renderDash();
          $("list-heading").scrollIntoView({ behavior: "smooth", block: "start" });
        },
      })
      .then(() => {
        viewer.setView(view);
        if (mode === "roles") viewer.showRoles(payload);
        else if (mode === "heat") viewer.showHeat(payload);
        else viewer.showBrowse(state.selectedMuscle);
      })
      .catch((err) => {
        container.innerHTML = `<div class="empty">${escapeHtml(err instanceof Error ? err.message : "Could not load the body")}</div>`;
      });
  }

  function renderChips() {
    const row = $("equipment-chips");
    row.innerHTML = "";
    for (const [id, label] of EQUIPMENT) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (state.equipment === id ? " active" : "");
      b.textContent = label;
      b.addEventListener("click", () => {
        state.equipment = id;
        renderDash();
      });
      row.appendChild(b);
    }
  }

  function exerciseButton(ex) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "card ex-card";
    btn.innerHTML = `
      <h3>${escapeHtml(ex.name)}</h3>
      <div class="meta"><span class="pill">${escapeHtml(ex.equipment)}</span></div>
    `;
    btn.addEventListener("click", () => openDemo(ex.id));
    return btn;
  }

  function renderDash() {
    document.querySelectorAll("[data-body-view]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-body-view") === state.bodyView);
    });
    paintMap($("body-map"), state.bodyView, "browse");
    renderChips();
    const heading = $("list-heading");
    const box = $("exercise-list");
    const hint = $("dash-hint");
    box.innerHTML = "";
    if (!state.selectedMuscle) {
      heading.textContent = "Exercises";
      hint.textContent = "Tap chest, quads, lats, or any other muscle.";
      box.innerHTML = `<div class="empty">Choose a muscle on the body to see exercises.</div>`;
      return;
    }
    heading.textContent = labelMuscle(state.selectedMuscle);
    hint.textContent = `${labelMuscle(state.selectedMuscle)} is highlighted. Tap an exercise to watch the demo.`;
    const list = exercisesForMuscle(state.selectedMuscle, state.equipment);
    if (!list.length) {
      box.innerHTML = `<div class="empty">No verified demo for that muscle with this equipment.</div>`;
      return;
    }
    for (const ex of list) box.appendChild(exerciseButton(ex));
  }

  function openDemo(id) {
    const ex = state.byId.get(id);
    if (!ex) return;
    state.selectedId = id;
    $("demo-title").textContent = ex.name;
    $("demo-meta").textContent = `${ex.equipment} · ${ex.primaryMuscles.map(labelMuscle).join(", ")}`;
    $("demo-cues").innerHTML = ex.cues.map((cue) => `<li>${escapeHtml(cue)}</li>`).join("");
    $("demo-credit").textContent = `${ex.video.title} · ${ex.video.channel}`;
    $("demo-poster").src = `https://i.ytimg.com/vi/${ex.video.id}/hqdefault.jpg`;
    $("demo-poster").alt = ex.video.title;
    $("demo-youtube").href = ex.video.url;
    $("demo-player").src = embedUrl(ex.video);
    $("demo").classList.remove("hidden");
    document.body.classList.add("modal-open");
  }

  function closeDemo() {
    $("demo-player").src = "";
    $("demo-poster").removeAttribute("src");
    $("demo").classList.add("hidden");
    document.body.classList.remove("modal-open");
  }

  function emptySets() {
    return [1, 2, 3].map(() => ({ reps: 8, weight: 0, done: false }));
  }

  function addToDraft(exercise) {
    if (state.store.draft.exercises.some((entry) => entry.exerciseId === exercise.id)) {
      toast("Already in today’s workout");
      return;
    }
    state.store.draft.exercises.push({ exerciseId: exercise.id, name: exercise.name, sets: emptySets() });
    saveStore();
    toast("Added to workout");
  }

  function workoutVolume(entries) {
    const vol = {};
    for (const entry of entries) {
      const ex = state.byId.get(entry.exerciseId);
      if (!ex) continue;
      const sets = (entry.sets || []).filter((s) => s.done || Number(s.reps) > 0);
      const n = Math.max(sets.length, 1);
      for (const m of ex.primaryMuscles) vol[m] = (vol[m] || 0) + n;
    }
    return vol;
  }

  function weekEntries() {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const entries = [];
    for (const w of state.store.workouts) {
      if (new Date(w.finishedAt || w.startedAt).getTime() >= cutoff) entries.push(...(w.exercises || []));
    }
    entries.push(...state.store.draft.exercises);
    return entries;
  }

  function renderLog() {
    const draft = state.store.draft;
    $("draft-meta").textContent = draft.exercises.length
      ? `${draft.exercises.length} exercise${draft.exercises.length === 1 ? "" : "s"} · saved on this phone`
      : "Add exercises as you go. Saved on this phone.";
    const list = $("draft-list");
    list.innerHTML = "";
    if (!draft.exercises.length) {
      list.innerHTML = `<div class="empty">No exercises yet. Tap a muscle, open a demo, then add it here.</div>`;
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
      return;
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
      box.innerHTML = `<div class="empty">No major gaps in this range.</div>`;
      return;
    }
    for (const m of gaps) {
      const wrap = document.createElement("div");
      wrap.className = "card";
      wrap.innerHTML = `<strong>${labelMuscle(m)} looks light</strong>`;
      for (const ex of exercisesForMuscle(m, "any").slice(0, 3)) wrap.appendChild(exerciseButton(ex));
      box.appendChild(wrap);
    }
  }

  function setView(view) {
    state.view = view;
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("hidden", v.getAttribute("data-view") !== view);
    });
    if (view === "dash") renderDash();
    if (view === "log") renderLog();
    if (view === "cover") renderCover();
    window.scrollTo(0, 0);
  }

  function saveWorkout() {
    if (!state.store.draft.exercises.length) {
      toast("Add an exercise first");
      return;
    }
    state.store.workouts.unshift({
      ...state.store.draft,
      finishedAt: new Date().toISOString(),
      name: state.store.draft.name || "Workout",
    });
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
    $("open-log").addEventListener("click", () => setView("log"));
    $("open-cover").addEventListener("click", () => setView("cover"));
    document.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", () => setView("dash")));
    document.querySelectorAll("[data-body-view]").forEach((b) => {
      b.addEventListener("click", () => {
        state.bodyView = b.getAttribute("data-body-view");
        renderDash();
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
    $("demo-close").addEventListener("click", closeDemo);
    $("demo").addEventListener("click", (e) => {
      if (e.target === $("demo")) closeDemo();
    });
    $("demo-add").addEventListener("click", () => {
      const ex = state.byId.get(state.selectedId);
      if (ex) addToDraft(ex);
    });
    $("save-workout").addEventListener("click", saveWorkout);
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
      const res = await fetch("demos.json");
      if (!res.ok) throw new Error("Could not load exercises");
      const data = await res.json();
      state.exercises = data.exercises || [];
      state.byId = new Map(state.exercises.map((ex) => [ex.id, ex]));
      setView("dash");
    } catch (err) {
      $("exercise-list").innerHTML = `<div class="empty">${escapeHtml(err instanceof Error ? err.message : "Failed to load exercises")}</div>`;
    }
  }

  init();
})();
