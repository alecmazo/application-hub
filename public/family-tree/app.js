const GEN_RANK = {
  "Great-great-grandfather": 0,
  "Great-great-grandmother": 0,
  "Great-grandfather": 1,
  "Great-grandmother": 1,
  "Grandfather": 2,
  "Grandmother": 2,
  "Great-aunt": 2,
  "Great-grand-uncle": 1,
  "Great-grand-aunt (by marriage)": 1,
  "Grandfather's later spouse": 2,
  "Edyta's grandmother": 2,
  "Edyta's grandfather (paternal)": 2,
  "Edyta's grandmother (paternal)": 2,
  "Edyta's grandfather (maternal)": 2,
  "Edyta's grandmother (maternal)": 2,
  "Father": 3,
  "Mother": 3,
  "Uncle": 3,
  "Uncle (maternal)": 3,
  "Edyta's father": 3,
  "Edyta's mother": 3,
  Self: 4,
  Brother: 4,
  Wife: 4,
  "Sister-in-law": 4,
  "Edyta's sister": 4,
  "Edyta's sibling": 4,
  Son: 5,
  Daughter: 5,
  Niece: 5,
  Nephew: 5,
  "Edyta's nieces or cousins": 5,
};

const BRANCH_IDS = {
  paternal: [
    "shmuil_mazo", "lazar_mazo", "abram_pavolotsky", "alexander_golubov", "berta_golubenko",
    "iosif_golubov", "sonya_golubova",
    "yefim_povolovsky", "lyusiena_povolotskaya", "mikhail_mazo", "valentina_mazo",
    "inna_povolotskaya", "anatoly_mazo", "natalia_mazo", "eugene_uncle",
    "alec_mazo", "eugene_brother", "sabina", "edyta", "michael", "leia", "ariana", "aiden",
  ],
  maternal: [
    "boris_nisenbaum", "faina_katsnelson", "alexander_savelev", "fekla",
    "yakov_nisenbaum", "svetlana_nisenbaum", "lyubov_stelmach", "natalia_mazo",
    "valeriy_nisenbaum", "anatoly_mazo", "alec_mazo", "eugene_brother",
  ],
  polish: [
    "tadeusz_sliwinski", "janina_sliwinska", "jozef_gulik", "janina_gulik",
    "leszek_sliwinski", "krystyna_sliwinska", "edyta",
    "edyta_grandma", "renata_pas", "magda", "sibling3", "cousins_pl",
  ],
};

const state = {
  data: null,
  people: {},
  branch: "paternal",
  scale: 1,
  tx: 24,
  ty: 24,
  dragging: false,
  lastX: 0,
  lastY: 0,
};

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function personById(id) {
  return state.people[id];
}

function photoEntry(photo) {
  if (!photo) return null;
  if (typeof photo === "string") return { src: photo, caption: "", credit: "" };
  return photo;
}

function lifespan(person) {
  const bits = [];
  if (person.birth) bits.push(person.birth);
  if (person.death) bits.push(person.death);
  if (bits.length) return bits.join(" – ");
  return person.living ? "Living" : "Dates unknown";
}

function renderBio(markdown) {
  const blocks = String(markdown || "").trim().split(/\n\s*\n/);
  return blocks.map((block) => {
    let html = esc(block.trim());
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    html = html.replace(/\n/g, "<br>");
    return `<p>${html}</p>`;
  }).join("");
}

function shortYear(value) {
  if (!value) return "";
  const match = String(value).match(/\d{4}/g);
  if (!match) return "";
  return match.length > 1 ? `${match[0]}/${match[1]}` : match[0];
}

function nodeSubtitle(person) {
  const years = [shortYear(person.birth), shortYear(person.death)].filter(Boolean);
  if (years.length) return years.join("–");
  return person.living ? person.generation : (person.birth_place || "Dates unknown");
}

function wrapName(name) {
  if (name.length <= 22) return [name];
  const parts = name.split(" ");
  const lines = [""];
  for (const part of parts) {
    const current = lines[lines.length - 1];
    if (!current) lines[lines.length - 1] = part;
    else if (`${current} ${part}`.length <= 22) lines[lines.length - 1] = `${current} ${part}`;
    else if (lines.length < 2) lines.push(part);
    else lines[1] = `${lines[1]} ${part}`;
  }
  if (lines[1] && lines[1].length > 24) lines[1] = `${lines[1].slice(0, 22)}…`;
  return lines;
}

function relationshipsFor(id) {
  const rels = [];
  for (const rel of state.data.relationships) {
    if (rel.from === id || rel.to === id) rels.push(rel);
  }
  return rels;
}

function relLabel(rel, id) {
  const otherId = rel.from === id ? rel.to : rel.from;
  const other = personById(otherId);
  if (!other) return null;
  let role = rel.type;
  if (rel.type.startsWith("parent")) {
    role = rel.from === id ? "Child" : "Parent";
  } else if (rel.type.includes("spouse")) {
    role = rel.type.includes("later") ? "Later spouse" : "Spouse";
  }
  return { id: otherId, name: other.name, role, type: rel.type };
}

function branchPeople(branch) {
  if (branch === "all") return state.data.people;
  const ids = new Set(BRANCH_IDS[branch] || []);
  return state.data.people.filter((p) => ids.has(p.id));
}

function spousePairs(people) {
  const ids = new Set(people.map((p) => p.id));
  const pairs = [];
  const used = new Set();
  for (const rel of state.data.relationships) {
    if (!rel.type.includes("spouse")) continue;
    if (!ids.has(rel.from) || !ids.has(rel.to)) continue;
    if (used.has(rel.from) || used.has(rel.to)) continue;
    pairs.push([rel.from, rel.to]);
    used.add(rel.from);
    used.add(rel.to);
  }
  return { pairs, used };
}

function parentIds(id) {
  return state.data.relationships
    .filter((rel) => rel.type.startsWith("parent") && rel.to === id)
    .map((rel) => rel.from);
}

function layoutTree(people) {
  const byId = Object.fromEntries(people.map((p) => [p.id, p]));
  const rows = new Map();
  for (const person of people) {
    const rank = GEN_RANK[person.generation] ?? 3;
    if (!rows.has(rank)) rows.set(rank, []);
    rows.get(rank).push(person);
  }
  const ranks = [...rows.keys()].sort((a, b) => a - b);
  const nodeW = 196;
  const nodeH = 78;
  const gapX = 18;
  const coupleGap = 10;
  const gapY = 86;
  const positions = {};
  const { pairs } = spousePairs(people);
  const spouseOf = {};
  for (const [a, b] of pairs) {
    spouseOf[a] = b;
    spouseOf[b] = a;
  }

  ranks.forEach((rank, rowIndex) => {
    const row = rows.get(rank);
    const placed = new Set();
    const units = [];
    const ordered = [...row].sort((a, b) => {
      const ap = parentIds(a.id).map((id) => positions[id]?.x ?? 0);
      const bp = parentIds(b.id).map((id) => positions[id]?.x ?? 0);
      const ax = ap.length ? ap.reduce((s, n) => s + n, 0) / ap.length : 0;
      const bx = bp.length ? bp.reduce((s, n) => s + n, 0) / bp.length : 0;
      return ax - bx || a.name.localeCompare(b.name);
    });
    for (const person of ordered) {
      if (placed.has(person.id)) continue;
      const spouseId = spouseOf[person.id];
      if (spouseId && byId[spouseId] && (GEN_RANK[byId[spouseId].generation] ?? 3) === rank && !placed.has(spouseId)) {
        units.push([person, byId[spouseId]]);
        placed.add(person.id);
        placed.add(spouseId);
      } else {
        units.push([person]);
        placed.add(person.id);
      }
    }
    let x = 0;
    for (const unit of units) {
      unit.forEach((person, i) => {
        positions[person.id] = {
          x: x + i * (nodeW + coupleGap),
          y: rowIndex * (nodeH + gapY),
          w: nodeW,
          h: nodeH,
          person,
        };
      });
      x += unit.length * nodeW + (unit.length - 1) * coupleGap + gapX;
    }
  });

  let maxW = 0;
  for (const pos of Object.values(positions)) maxW = Math.max(maxW, pos.x + pos.w);
  ranks.forEach((rank) => {
    const row = rows.get(rank);
    const rowMax = Math.max(...row.map((p) => positions[p.id].x + positions[p.id].w));
    const shift = (maxW - rowMax) / 2;
    row.forEach((person) => {
      positions[person.id].x += shift;
    });
  });
  return { positions, width: maxW + 48, height: ranks.length * (nodeH + gapY) + 24 };
}

function renderTree() {
  const svg = document.getElementById("tree-svg");
  const people = branchPeople(state.branch);
  const ids = new Set(people.map((p) => p.id));
  const { positions, width, height } = layoutTree(people);
  const edges = [];
  for (const rel of state.data.relationships) {
    if (!ids.has(rel.from) || !ids.has(rel.to)) continue;
    if (!(rel.type.startsWith("parent") || rel.type.includes("spouse"))) continue;
    const a = positions[rel.from];
    const b = positions[rel.to];
    if (!a || !b) continue;
    const dashed = /inferred|likely|probable|speculative|later/.test(`${rel.type} ${rel.confidence || ""}`);
    if (rel.type.startsWith("parent")) {
      const x1 = a.x + a.w / 2;
      const y1 = a.y + a.h;
      const x2 = b.x + b.w / 2;
      const y2 = b.y;
      const mid = (y1 + y2) / 2;
      edges.push(`<path class="edge${dashed ? " dashed" : ""}" d="M${x1} ${y1} C${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}"/>`);
    } else {
      const y = a.y + a.h / 2;
      edges.push(`<path class="edge${dashed ? " dashed" : ""}" d="M${a.x + a.w} ${y} L${b.x} ${b.y + b.h / 2}"/>`);
    }
  }
  const nodes = Object.values(positions).map(({ x, y, w, h, person }) => {
    const cls = ["tree-node", person.living ? "living" : "", person.id === "alec_mazo" ? "subject" : ""].join(" ");
    const lines = wrapName(person.name);
    const photo = photoEntry((person.photos || [])[0]);
    const nameSvg = lines.map((line, i) => `<tspan x="62" dy="${i === 0 ? 0 : 14}">${esc(line)}</tspan>`).join("");
    const subY = lines.length > 1 ? 58 : 48;
    const portrait = photo
      ? `<image href="${esc(photo.src)}" x="6" y="8" width="48" height="62" preserveAspectRatio="xMidYMid slice"></image>`
      : "";
    return `<g class="${cls}" data-id="${esc(person.id)}" transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" rx="10"></rect>
      ${portrait}
      <text x="62" y="24" font-size="12" font-weight="700">${nameSvg}</text>
      <text class="sub" x="62" y="${subY}">${esc(nodeSubtitle(person))}</text>
    </g>`;
  });
  const stage = document.getElementById("tree-stage");
  const stageW = Math.max(stage.clientWidth, 320);
  const stageH = Math.max(stage.clientHeight, 320);
  svg.setAttribute("viewBox", `0 0 ${stageW} ${stageH}`);
  svg.innerHTML = `<g id="tree-world" transform="translate(${state.tx} ${state.ty}) scale(${state.scale})">${edges.join("")}${nodes.join("")}</g>`;
  state.treeSize = { width, height, stageW, stageH };
}

function fitTree() {
  const size = state.treeSize;
  if (!size) return;
  const pad = 24;
  const fit = Math.min(1, (size.stageW - pad * 2) / size.width);
  state.scale = Math.max(0.9, fit);
  state.tx = size.width * state.scale < size.stageW
    ? (size.stageW - size.width * state.scale) / 2
    : pad;
  state.ty = pad;
  applyTransform();
}

function applyTransform() {
  const world = document.getElementById("tree-world");
  if (world) world.setAttribute("transform", `translate(${state.tx} ${state.ty}) scale(${state.scale})`);
}

function renderOverview() {
  const s = state.data.summary;
  document.getElementById("lede").textContent = s.lead;
  document.getElementById("overview-body").innerHTML = `
    <p>${esc(s.depth)}</p>
    <p>${esc(s.certificates)}</p>
    <p>${esc(s.patronymics)}</p>
    <p>${esc(state.data.naming_rule)}</p>
    <p class="muted">${esc(state.data.privacy)}</p>
    <p class="muted">Confidence labels: confirmed means a record or Alec says it. Inferred from patronymic means the link follows from a patronymic. Likely means the evidence points that way. Speculative means a guess worth checking.</p>
  `;
}

function renderPeople(filter = "") {
  const q = filter.trim().toLowerCase();
  const grid = document.getElementById("people-grid");
  const people = state.data.people.filter((p) => {
    const hay = `${p.name} ${p.generation} ${p.branch} ${(p.alternate_spellings || []).join(" ")}`.toLowerCase();
    if (!q) return true;
    if (hay.includes(q)) return true;
    const stem = q.replace(/(skaya|sky|ski)$/i, "");
    return stem.length >= 5 && hay.includes(stem);
  });
  grid.innerHTML = people.map((p) => {
    const photo = photoEntry((p.photos || [])[0]);
    return `
    <button type="button" class="card" data-id="${esc(p.id)}">
      ${photo ? `<img class="card-photo" src="${esc(photo.src)}" alt="${esc(photo.caption || p.name)}">` : ""}
      <h3>${esc(p.name)}</h3>
      <div class="meta">${esc(p.generation)} · ${esc(p.branch)}</div>
      <div class="meta">${esc(lifespan(p))}${p.birth_place ? ` · ${esc(p.birth_place)}` : ""}</div>
      ${photo && photo.placeholder ? `<div class="meta photo-note">${esc(photo.caption)}</div>` : ""}
      ${photo && photo.probable ? `<div class="meta photo-note">Probable identification</div>` : ""}
      <span class="pill${p.living ? "" : " dead"}">${p.living ? "Living" : "Deceased"}</span>
    </button>`;
  }).join("");
}

function renderTimeline() {
  document.getElementById("timeline-list").innerHTML = state.data.timeline.map((item) => `
    <li>
      <time>${esc(item.date)}</time>
      <div>
        <div>${esc(item.event)}</div>
        <div class="meta">${esc(item.source)} · <span class="${/conflict/.test(item.confidence) ? "conflict" : ""}">${esc(item.confidence)}</span></div>
      </div>
    </li>
  `).join("");
}

function renderPlaces() {
  document.getElementById("places-grid").innerHTML = state.data.places.map((place) => `
    <article class="place">
      <h3>${esc(place.name)}</h3>
      <p class="meta">${esc(place.also)}</p>
      <p>${esc(place.summary)}</p>
      <p class="meta">${place.people.map((id) => personById(id)?.name).filter(Boolean).map(esc).join(" · ")}</p>
    </article>
  `).join("");
}

function flattenComposition(nodes, rows = []) {
  for (const node of nodes || []) {
    rows.push(node);
    if (node.children) flattenComposition(node.children, rows);
  }
  return rows;
}

function renderDna() {
  const dna = state.data.dna;
  const rows = flattenComposition(dna.ancestry_composition.breakdown);
  const bars = [
    { label: "Ashkenazi Jewish", pct: 72.8 },
    { label: "Central & Eastern European", pct: 27.0 },
    { label: "Bengali & Northeast Indian", pct: 0.2 },
  ];
  document.getElementById("dna-body").innerHTML = `
    <p>Alec’s kit is about three quarters Ashkenazi Jewish, with closest genetic groups Belarusian Jews and West Central Ukrainian Jews. The rest is almost all Central and Eastern European. ${esc(dna.edyta_kit.note)}</p>
    <div class="bars">
      ${bars.map((b) => `<div class="bar-row"><span>${esc(b.label)}</span><div class="bar-track"><span style="width:${b.pct}%"></span></div><b>${b.pct}%</b></div>`).join("")}
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Population</th><th>Share</th><th>Genetic groups</th></tr></thead>
      <tbody>
        ${rows.map((r) => `<tr><td>${esc(r.population)}</td><td>${esc(r.pct)}%</td><td>${esc((r.genetic_groups || []).join("; "))}${r.match ? ` (${esc(r.match)})` : ""}</td></tr>`).join("")}
      </tbody>
    </table></div>
    <p>Maternal haplogroup ${esc(dna.haplogroups.maternal_mtdna)}. Paternal haplogroup ${esc(dna.haplogroups.paternal_ydna)}. ${esc(dna.ancestry_composition.version)}, updated ${esc(dna.ancestry_composition.updated)}.</p>
    <h3>Closest DNA relatives</h3>
    <p class="muted">${esc(dna.dna_relatives.note)} Total relatives listed by 23andMe: ${esc(dna.dna_relatives.total)}.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Name</th><th>Predicted relationship</th><th>DNA shared</th><th>Segments</th></tr></thead>
      <tbody>
        ${dna.dna_relatives.closest.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(r.predicted_relationship)}</td><td>${esc(r.dna_shared_pct)}%</td><td>${esc(r.segments)}</td></tr>`).join("")}
      </tbody>
    </table></div>
  `;
}

function renderLeadGroups(leads) {
  if (!leads) return "";
  return `<h3 id="jewishgen-leads">${esc(leads.title)}</h3>
    <p class="muted">${esc(leads.note)}</p>
    ${leads.groups.map((group) => `<article class="source-item">
      <b>${esc(group.heading)}</b>
      <ul>${group.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
      <p class="meta">${esc(leads.source)} · unproven lead</p>
    </article>`).join("")}`;
}

function leadsFor(id) {
  const leads = state.data.jewishgen_leads;
  if (!leads) return [];
  return leads.groups.filter((group) => (group.people || []).includes(id));
}

function renderResearch() {
  const cluster = state.data.borisov_mazo_cluster;
  const file = state.data.case_file;
  document.getElementById("research-body").innerHTML = `
    <p>Searched Dec 23, 2026 in free public sources. Alec confirmed that the Borisov Mikhail is his grandfather and that Mikhail’s father Leizer was executed in 1937.</p>
    <h3>${esc(file.title)}</h3>
    <article class="source-item"><p>${esc(file.summary)}</p><p>${esc(file.date_conflict)}</p><p>${esc(file.unknown)}</p><p>${esc(file.request)}</p><p class="meta">${file.sources.map(esc).join(" · ")}</p></article>
    <div class="table-wrap"><table>
      <thead><tr><th>Finding</th><th>Source</th><th>Confidence</th></tr></thead>
      <tbody>
        ${state.data.research_findings.map((f) => `<tr><td>${esc(f.finding)}</td><td>${esc(f.source)}</td><td>${esc(f.confidence)}</td></tr>`).join("")}
      </tbody>
    </table></div>
    ${renderLeadGroups(state.data.jewishgen_leads)}
    <h3>Other Mazos of Borisov</h3>
    <p class="muted">${esc(cluster.note)}</p>
    ${cluster.people.map((p) => `<article class="source-item"><b>${esc(p.name)}</b><p>${esc(p.detail)}</p><p class="meta">${esc(p.source)} · ${esc(p.confidence)}</p></article>`).join("")}
  `;
}

function renderSources() {
  const sources = state.data.sources;
  document.getElementById("sources-body").innerHTML = Object.values(sources).map((s) => `<div class="source-item">${esc(s)}</div>`).join("");
}

function renderQuestions() {
  document.getElementById("questions-list").innerHTML = state.data.open_questions.map((q) => `<li>${esc(q)}</li>`).join("");
  document.getElementById("next-body").innerHTML = state.data.where_to_look_next.map((row) => `
    <article class="next-item">
      <b>${esc(row.target)}</b>
      <p>${esc(row.where)}</p>
      <p>${esc(row.request)}</p>
      <p class="meta">${esc(row.needs)}</p>
    </article>
  `).join("");
}

function openPerson(id) {
  const person = personById(id);
  if (!person) return;
  const rels = relationshipsFor(id).map((rel) => relLabel(rel, id)).filter(Boolean);
  const photos = (person.photos || []).map(photoEntry).filter(Boolean);
  document.getElementById("person-body").innerHTML = `
    <p class="kicker">${esc(person.generation)} · ${esc(person.branch)}</p>
    <h2 class="person-name" id="person-name">${esc(person.name)}</h2>
    <p class="meta">${esc(lifespan(person))}${person.living && person.birth ? " · Living" : ""}</p>
    ${person.birth_place ? `<p>Birth place: ${esc(person.birth_place)}</p>` : ""}
    ${person.occupation ? `<p>Occupation: ${esc(person.occupation)}</p>` : ""}
    ${person.note ? `<p>${esc(person.note)}</p>` : ""}
    <h3>Relationships</h3>
    <ul class="rel-list">${rels.map((r) => `<li><button type="button" data-id="${esc(r.id)}">${esc(r.role)}: ${esc(r.name)}</button></li>`).join("")}</ul>
    ${person.alternate_spellings ? `<h3>Alternate spellings</h3><ul>${person.alternate_spellings.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
    <h3>Facts</h3>
    <div class="facts">${(person.facts || []).map((f) => `
      <article class="fact">
        <div class="confidence">${esc(f.confidence)}</div>
        <p>${esc(f.fact)}</p>
        <p class="meta">Source: ${esc(f.source)}</p>
      </article>`).join("")}</div>
    ${leadsFor(id).length ? `<h3>Research leads</h3><p class="muted">Unproven leads, not established relatives.</p>${leadsFor(id).map((group) => `<article class="fact"><div class="confidence">unproven lead</div><p><b>${esc(group.heading)}</b></p><ul>${group.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul></article>`).join("")}` : ""}
    <div class="bio-slot">${person.bio_markdown || person.biography ? `<h3>Biography</h3>${renderBio(person.bio_markdown || person.biography)}${(person.highlights || []).length ? `<h3>Highlights</h3><ul>${person.highlights.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : ""}${(person.bio_sources || []).length ? `<h3>Sources</h3><ul>${person.bio_sources.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : ""}` : "Biography: to be added."}</div>
    <div class="photo-slot">${photos.length ? photos.map((photo) => `<figure class="person-photo${photo.placeholder ? " placeholder-photo" : ""}"><img src="${esc(photo.src)}" alt="${esc(photo.caption || person.name)}"><figcaption>${esc(photo.caption || "")}${photo.probable ? `<span class="photo-note">Probable identification</span>` : ""}${photo.credit ? `<span class="credit">${esc(photo.credit)}</span>` : ""}</figcaption></figure>`).join("") : "Photographs: to be added."}</div>
  `;
  document.getElementById("person-panel").hidden = false;
  history.replaceState(null, "", `#person/${id}`);
}

function closePerson() {
  document.getElementById("person-panel").hidden = true;
  if (location.hash.startsWith("#person/")) history.replaceState(null, "", "#people");
}

function bindTree() {
  const stage = document.getElementById("tree-stage");
  stage.addEventListener("pointerdown", (ev) => {
    if (ev.target.closest(".tree-node")) return;
    state.dragging = true;
    state.lastX = ev.clientX;
    state.lastY = ev.clientY;
    stage.setPointerCapture(ev.pointerId);
  });
  stage.addEventListener("pointermove", (ev) => {
    if (!state.dragging) return;
    state.tx += ev.clientX - state.lastX;
    state.ty += ev.clientY - state.lastY;
    state.lastX = ev.clientX;
    state.lastY = ev.clientY;
    applyTransform();
  });
  stage.addEventListener("pointerup", () => { state.dragging = false; });
  stage.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const next = Math.min(2.4, Math.max(0.45, state.scale + (ev.deltaY < 0 ? 0.08 : -0.08)));
    state.scale = next;
    applyTransform();
  }, { passive: false });
  let pinchStart = 0;
  let scaleStart = 1;
  stage.addEventListener("touchstart", (ev) => {
    if (ev.touches.length === 2) {
      const dx = ev.touches[0].clientX - ev.touches[1].clientX;
      const dy = ev.touches[0].clientY - ev.touches[1].clientY;
      pinchStart = Math.hypot(dx, dy);
      scaleStart = state.scale;
    }
  }, { passive: true });
  stage.addEventListener("touchmove", (ev) => {
    if (ev.touches.length === 2 && pinchStart) {
      ev.preventDefault();
      const dx = ev.touches[0].clientX - ev.touches[1].clientX;
      const dy = ev.touches[0].clientY - ev.touches[1].clientY;
      state.scale = Math.min(2.4, Math.max(0.45, scaleStart * (Math.hypot(dx, dy) / pinchStart)));
      applyTransform();
    }
  }, { passive: false });
  stage.addEventListener("click", (ev) => {
    const node = ev.target.closest(".tree-node");
    if (node) openPerson(node.dataset.id);
  });
  document.getElementById("zoom-in").onclick = () => { state.scale = Math.min(2.4, state.scale + 0.15); applyTransform(); };
  document.getElementById("zoom-out").onclick = () => { state.scale = Math.max(0.45, state.scale - 0.15); applyTransform(); };
  document.getElementById("zoom-reset").onclick = () => { fitTree(); };
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.branch = btn.dataset.branch;
      renderTree();
      fitTree();
    });
  });
}

function bindUi() {
  document.getElementById("people-search").addEventListener("input", (ev) => renderPeople(ev.target.value));
  document.getElementById("people-grid").addEventListener("click", (ev) => {
    const card = ev.target.closest("[data-id]");
    if (card) openPerson(card.dataset.id);
  });
  document.getElementById("person-body").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-id]");
    if (btn) openPerson(btn.dataset.id);
  });
  document.getElementById("person-close").onclick = closePerson;
  document.getElementById("person-panel").addEventListener("click", (ev) => {
    if (ev.target.id === "person-panel") closePerson();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") closePerson();
  });
  bindTree();
}

async function main() {
  const res = await fetch("data.json");
  state.data = await res.json();
  state.people = Object.fromEntries(state.data.people.map((p) => [p.id, p]));
  renderOverview();
  renderTree();
  fitTree();
  renderPeople();
  renderTimeline();
  renderPlaces();
  renderDna();
  renderResearch();
  renderSources();
  renderQuestions();
  bindUi();
  const match = location.hash.match(/^#person\/(.+)$/);
  if (match) openPerson(decodeURIComponent(match[1]));
}

main().catch((err) => {
  document.getElementById("lede").textContent = "The family record could not be loaded.";
  console.error(err);
});
