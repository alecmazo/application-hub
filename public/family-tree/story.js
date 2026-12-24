function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function inline(text) {
  let html = esc(text);
  html = html.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>');
  html = html.replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, '$1<a href="$2" rel="noopener noreferrer">$2</a>');
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return html;
}

function credit(item) {
  if (!item) return "";
  const license = item.license_url
    ? `<a href="${esc(item.license_url)}" rel="noopener noreferrer">${esc(item.license)}</a>`
    : esc(item.license);
  return `<span class="credit">${esc(item.author)} · ${license} · <a href="${esc(item.source_url)}" rel="noopener noreferrer">Wikimedia Commons</a></span>`;
}

function figure(file, caption, manifest) {
  const item = manifest[file];
  const alt = caption || item?.caption || file;
  return `<figure class="story-figure">
    <img src="story-img/${esc(file)}" alt="${esc(alt)}" loading="lazy" width="1200">
    <figcaption>${esc(alt)}${credit(item)}</figcaption>
  </figure>`;
}

function placeholder(text, photos) {
  const id = slug(text);
  const src = photos[id];
  if (src) {
    return `<figure class="story-figure">
      <img src="${esc(src)}" alt="${esc(text)}" loading="lazy">
      <figcaption>${esc(text)}</figcaption>
    </figure>`;
  }
  return `<figure class="photo-placeholder" data-placeholder="${esc(id)}">
    <p>Family photo coming: ${esc(text)}</p>
  </figure>`;
}

function render(markdown, manifest, photos) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  const toc = [];
  let para = [];
  let list = [];
  const flushPara = () => {
    if (!para.length) return;
    html.push(`<p>${inline(para.join(" "))}</p>`);
    para = [];
  };
  const flushList = () => {
    if (!list.length) return;
    html.push(`<ul>${list.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`);
    list = [];
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    if (line.startsWith("# ")) continue;
    if (line.startsWith("## ")) {
      flushPara();
      flushList();
      const title = line.slice(3).trim();
      const id = slug(title);
      toc.push({ id, title });
      html.push(`<h2 id="${esc(id)}">${esc(title)}</h2>`);
      continue;
    }
    if (line.trim() === "---") {
      flushPara();
      flushList();
      html.push("<hr>");
      continue;
    }
    const image = line.match(/^!\[([^\]]*)\]\(story-img\/([^)]+)\)$/);
    if (image) {
      flushPara();
      flushList();
      html.push(figure(image[2], image[1], manifest));
      continue;
    }
    const hole = line.match(/^\[\[PHOTO PLACEHOLDER:\s*(.+?)\]\]$/);
    if (hole) {
      flushPara();
      flushList();
      html.push(placeholder(hole[1], photos));
      continue;
    }
    if (line.startsWith(">")) {
      flushPara();
      flushList();
      const quote = line.replace(/^>\s?/, "");
      if (quote) html.push(`<blockquote>${inline(quote)}</blockquote>`);
      continue;
    }
    if (line.startsWith("- ")) {
      flushPara();
      list.push(line.slice(2));
      continue;
    }
    if (line.startsWith("*") && line.endsWith("*") && !line.startsWith("**")) {
      flushPara();
      flushList();
      html.push(`<p class="story-kicker">${inline(line)}</p>`);
      continue;
    }
    flushList();
    para.push(line.trim());
  }
  flushPara();
  flushList();
  return { html: html.join("\n"), toc };
}

async function main() {
  const [narrative, manifestList, photos] = await Promise.all([
    fetch("narrative.md").then((r) => r.text()),
    fetch("story-img/manifest.json").then((r) => r.json()),
    fetch("story-photos.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
  ]);
  const manifest = Object.fromEntries(manifestList.map((item) => [item.file, item]));
  const rendered = render(narrative, manifest, photos || {});
  document.getElementById("contents").innerHTML = `<p class="kicker">Contents</p><ul>${rendered.toc.map((item) => `<li><a href="#${esc(item.id)}">${esc(item.title)}</a></li>`).join("")}</ul>`;
  document.getElementById("story-body").innerHTML = rendered.html;
}

main().catch(() => {
  document.getElementById("story-body").textContent = "The story could not be loaded.";
});
