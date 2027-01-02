(() => {
  const $ = (id) => document.getElementById(id);
  const charts = {};
  const state = { data: null, network: null, energyMetric: "cost", theme: "dark" };

  const fmt = {
    n(v, d = 0) {
      if (v == null || Number.isNaN(Number(v))) return "—";
      return Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
    },
    gal(v) { return v == null ? "—" : `${fmt.n(v, v >= 100 ? 0 : 1)} gal`; },
    money(v) { return v == null ? "—" : `$${fmt.n(v, 2)}`; },
    kwh(v) { return v == null ? "—" : `${fmt.n(v, 0)} kWh`; },
    therm(v) { return v == null ? "—" : `${fmt.n(v, 1)} therms`; },
    kw(v) { return v == null ? "—" : `${fmt.n(v, 2)} kW`; },
  };

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function parseWhen(value) {
    if (!value) return null;
    const raw = String(value).trim();
    const iso = raw.includes("T") ? raw : raw.replace(" ", "T");
    const hasZone = /Z|[+-]\d{2}:\d{2}$/.test(iso);
    const d = new Date(hasZone ? iso : `${iso}-08:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function formatPT(value, opts = {}) {
    const d = value instanceof Date ? value : parseWhen(value);
    if (!d) return "—";
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      month: opts.month || "short",
      day: "numeric",
      year: opts.year,
      hour: opts.hour === false ? undefined : "numeric",
      minute: opts.hour === false ? undefined : "2-digit",
      hour12: true,
    }).format(d) + (opts.hour === false ? "" : " PT");
  }

  function monthLabel(ym) {
    if (!ym) return "—";
    const [y, m] = ym.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleString("en-US", { month: "short", year: "numeric" });
  }

  function showError(msg) {
    const el = $("error-banner");
    el.hidden = false;
    el.textContent = msg;
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("home-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]:not([media])') || document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f3efe6" : "#0c1210");
    if (state.data) renderCharts();
    if (state.network) drawTopology();
  }

  function initTheme() {
    const saved = localStorage.getItem("home-theme");
    const preferred = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    applyTheme(saved || preferred);
    $("theme-toggle").addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });
  }

  function chartColors() {
    return {
      tx: cssVar("--tx"),
      mut: cssVar("--mut"),
      line: cssVar("--line"),
      water: cssVar("--water"),
      energy: cssVar("--energy"),
      heat: cssVar("--heat"),
      ok: cssVar("--ok"),
      warn: cssVar("--warn"),
      bad: cssVar("--bad"),
      card: cssVar("--card-solid"),
    };
  }

  function baseChartOptions(yTitle) {
    const c = chartColors();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: reduce ? false : { duration: 700 },
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { labels: { color: c.mut, boxWidth: 10, font: { family: "Outfit" } } },
        tooltip: {
          backgroundColor: c.card,
          titleColor: c.tx,
          bodyColor: c.tx,
          borderColor: c.line,
          borderWidth: 1,
        },
      },
      scales: {
        x: { ticks: { color: c.mut, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }, grid: { color: "transparent" } },
        y: { title: { display: Boolean(yTitle), text: yTitle, color: c.mut }, ticks: { color: c.mut }, grid: { color: c.line } },
      },
    };
  }

  function upsertChart(key, canvasId, config) {
    if (charts[key]) charts[key].destroy();
    const canvas = $(canvasId);
    if (!canvas || !window.Chart) return;
    charts[key] = new Chart(canvas, config);
  }

  function lastAlert(data) {
    const notes = data.water?.notifications || [];
    if (notes.length) return notes[notes.length - 1];
    const events = data.water?.events || [];
    const leak = [...events].reverse().find((e) => e.kind === "leak");
    return leak ? { datetime: leak.end || leak.start, title: leak.title, message: leak.detail } : null;
  }

  function renderStatus(data) {
    const water = data.water?.current || {};
    const thermo = data.nest?.thermostats?.[0];
    const lights = data.govee?.lights || [];
    const onCount = lights.filter((l) => l.on).length;
    const alert = lastAlert(data);

    const waterCard = document.querySelector('[data-status="water"]');
    $("now-water").innerHTML = water.flowing
      ? `<span class="pulse live"></span>Flowing`
      : `<span class="pulse"></span>Idle`;
    $("now-water-sub").textContent = water.flowing
      ? `${fmt.gal(water.gallons)} in the latest minute`
      : `${fmt.gal(water.last15_gallons)} in the last 15 minutes`;
    waterCard.dataset.tone = water.flowing ? "warn" : "ok";

    if (thermo) {
      $("now-climate").textContent = `${fmt.n(thermo.temperature_f, 1)}°`;
      const set = thermo.heat_setpoint_f ?? thermo.cool_setpoint_f;
      $("now-climate-sub").textContent = `${thermo.mode || "—"} · set ${set == null ? "—" : `${fmt.n(set, 1)}°`} · ${fmt.n(thermo.humidity_percent, 0)}% humidity`;
    }

    $("now-lights").textContent = `${onCount} on`;
    $("now-lights-sub").textContent = `${lights.length - onCount} off · ${lights.filter((l) => l.online).length} online`;

    if (alert) {
      $("now-alert").textContent = alert.title || "Alert";
      $("now-alert-sub").textContent = formatPT(alert.datetime);
      document.querySelector('[data-status="alert"]').dataset.tone = "warn";
    } else {
      $("now-alert").textContent = "None";
      $("now-alert-sub").textContent = "No Flume alert in this snapshot";
    }
  }

  function kpi(label, value, hint) {
    return `<article class="kpi"><span>${label}</span><b>${value}</b><small>${hint || ""}</small></article>`;
  }

  function renderWater(data) {
    const w = data.water || {};
    const month = w.month || {};
    $("water-note").textContent = `${fmt.n(w.complete_days, 0)} complete days · median ${fmt.gal(w.complete_day_median)}`;
    $("water-kpis").innerHTML = [
      kpi("Today so far", fmt.gal(w.daily?.at(-1)?.gallons), w.daily?.at(-1)?.status === "partial_today" ? "Partial day" : "Recorded"),
      kpi("Month to date", fmt.gal(month.gallons), `${month.elapsed_days || "—"} of ${month.days_in_month || "—"} days`),
      kpi("Daily median", fmt.gal(w.complete_day_median), `Average ${fmt.gal(w.complete_day_average)}`),
      kpi("Budget left", fmt.gal((month.budget_gallons || 0) - (month.gallons || 0)), `Budget ${fmt.gal(month.budget_gallons)}`),
    ].join("");

    const events = w.events || [];
    $("water-events").innerHTML = events.map((ev) => `
      <article class="event">
        <span class="tag ${ev.kind === "gap" ? "gap" : "leak"}">${ev.kind || "event"}</span>
        <div>
          <h4>${ev.title}</h4>
          <p>${ev.detail || ""}</p>
        </div>
        <strong>${ev.noted_gallons != null ? fmt.gal(ev.noted_gallons) : (ev.start === ev.end ? ev.start : `${ev.start} → ${ev.end}`)}</strong>
      </article>
    `).join("");

    const used = month.gallons || 0;
    const budget = month.budget_gallons || 1;
    const pct = Math.max(0, Math.min(100, (used / budget) * 100));
    $("budget-pct").textContent = `${fmt.n(pct, 1)}%`;
    $("budget-copy").textContent = `${monthLabel(month.month)} · historical pace ${fmt.gal(month.historical_average_gallons_per_day)} / day`;
    const circ = 2 * Math.PI * 64;
    const ring = $("budget-ring-value");
    ring.style.strokeDasharray = String(circ);
    ring.style.strokeDashoffset = String(circ * (1 - pct / 100));
    $("budget-stats").innerHTML = `
      <div><dt>Used</dt><dd>${fmt.gal(used)}</dd></div>
      <div><dt>Budget</dt><dd>${fmt.gal(month.budget_gallons)}</dd></div>
      <div><dt>Pace if typical</dt><dd>${fmt.gal((month.historical_average_gallons_per_day || 0) * (month.days_in_month || 0))}</dd></div>
      <div><dt>Recorded days</dt><dd>${fmt.n(month.recorded_days, 0)}</dd></div>
    `;

    $("pool-table").innerHTML = table(
      ["Date", "Window", "Gallons", "Avg gpm"],
      (w.pool_fills || []).map((p) => [p.date, `${p.start}–${p.end}`, fmt.n(p.gallons, 0), fmt.n(p.average_gpm, 2)]),
    );
    $("incident-table").innerHTML = table(
      ["Incident", "Window", "Gallons", "Avg gpm"],
      (w.incidents || []).map((p) => [p.key, `${p.start} → ${p.end}`, fmt.n(p.gallons, 0), p.average_gpm == null ? "—" : fmt.n(p.average_gpm, 2)]),
    );
  }

  function esc(s) {
    return String(s ?? "—").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function table(headers, rows) {
    return `<thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${
      rows.map((r) => `<tr>${r.map((c) => `<td>${typeof c === "string" && c.startsWith("<span class=\"conf\">") ? c : esc(c)}</td>`).join("")}</tr>`).join("")
    }</tbody>`;
  }

  function billedByMonth(data) {
    const map = new Map();
    for (const row of data.energy?.monthly_billed || []) map.set(row.month, row);
    return map;
  }

  function monthSeries(data) {
    const billed = billedByMonth(data);
    const calendar = data.energy?.calendar_monthly || [];
    const months = [];
    const start = "2025-01";
    const end = calendar.at(-1)?.month || "2026-12";
    let [y, m] = start.split("-").map(Number);
    while (`${y}-${String(m).padStart(2, "0")}` <= end) {
      months.push(`${y}-${String(m).padStart(2, "0")}`);
      m += 1;
      if (m === 13) { m = 1; y += 1; }
    }
    return months.map((month) => {
      const cal = calendar.find((r) => r.month === month);
      const bill = billed.get(month);
      const prevKey = `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`;
      const prevCal = calendar.find((r) => r.month === prevKey);
      const prevBill = billed.get(prevKey);
      return {
        month,
        electricCost: cal?.electric_cost ?? bill?.electric?.cost ?? null,
        gasCost: cal?.gas_cost ?? bill?.gas?.cost ?? null,
        kwh: cal?.kwh ?? bill?.electric?.usage ?? null,
        therms: cal?.therms ?? bill?.gas?.usage ?? null,
        prevElectricCost: prevCal?.electric_cost ?? prevBill?.electric?.cost ?? null,
        prevGasCost: prevCal?.gas_cost ?? prevBill?.gas?.cost ?? null,
        prevKwh: prevCal?.kwh ?? prevBill?.electric?.usage ?? null,
        prevTherms: prevCal?.therms ?? prevBill?.gas?.usage ?? null,
      };
    });
  }

  function renderEnergy(data) {
    const e = data.energy || {};
    const last = e.last_bills || {};
    const dec = e.december_2026_calendar || {};
    $("energy-note").textContent = `Electric ${e.electric_from || "—"} to ${e.electric_through || "—"}`;
    $("energy-kpis").innerHTML = [
      kpi("Last electric bill", fmt.money(last.electric?.cost), `${fmt.kwh(last.electric?.kwh)} · ${last.electric?.start || ""}`),
      kpi("Last gas bill", fmt.money(last.gas?.cost), `${fmt.therm(last.gas?.therms)} · ${last.gas?.start || ""}`),
      kpi("December electric", fmt.money(dec.electric?.cost), `${fmt.kwh(dec.electric?.usage)} unbilled`),
      kpi("December gas", fmt.money(dec.gas?.cost), `${fmt.therm(dec.gas?.usage)} unbilled`),
    ].join("");

    const plan = e.plan || {};
    $("plan-copy").textContent = `${plan.name || "Plan"} · solar ${plan.solar ? "yes" : "no"}${plan.fera_effective ? ` · FERA from ${plan.fera_effective}` : ""}`;
    $("bills-table").innerHTML = table(
      ["Bill", "Period", "Usage", "Cost"],
      [
        ["Electric", `${last.electric?.start || "—"} → ${last.electric?.end || "—"}`, fmt.kwh(last.electric?.kwh), fmt.money(last.electric?.cost)],
        ["Gas", `${last.gas?.start || "—"} → ${last.gas?.end || "—"}`, fmt.therm(last.gas?.therms), fmt.money(last.gas?.cost)],
        ["Total", "", "", fmt.money(last.total)],
      ],
    );
    const plans = e.plans_energy_cost_per_30_days || {};
    $("plan-compare").innerHTML = Object.entries(plans).map(([name, cost]) => {
      const max = Math.max(...Object.values(plans), 1);
      return `<div class="tou-row"><span>${name}</span><div class="bar"><i style="width:${(cost / max) * 100}%"></i></div><strong>${fmt.money(cost)}</strong></div>`;
    }).join("");

    const tou = e.tou?.since_ev || e.tou?.all_2026 || {};
    $("energy-tou").innerHTML = Object.entries(tou).map(([name, row]) => `
      <div class="tou-row"><span>${name}</span><div class="bar"><i style="width:${row.percent || 0}%"></i></div><strong>${fmt.n(row.percent, 1)}%</strong></div>
    `).join("") + `<p class="section-note">Since EV start ${e.ev_start || "—"} · baseload ${fmt.kw(e.baseload_kw)} (was ${fmt.kw(e.baseload_before_ev_kw)})</p>`;

    renderHeatmap(e.weekday_heatmap || []);
  }

  function renderHeatmap(rows) {
    const vals = rows.flatMap((r) => r.values || []);
    const max = Math.max(...vals, 1);
    $("energy-heatmap").innerHTML = rows.map((row) => `
      <div class="heat-row">
        <span>${row.weekday.slice(0, 3)}</span>
        ${(row.values || []).map((v, h) => {
          const t = v / max;
          const color = `color-mix(in srgb, var(--energy) ${Math.round(t * 100)}%, var(--bg-2))`;
          return `<i class="heat-cell" title="${row.weekday} ${h}:00 · ${fmt.kw(v)}" style="background:${color}"></i>`;
        }).join("")}
      </div>
    `).join("");
  }

  function renderClimate(data) {
    const thermos = data.nest?.thermostats || [];
    const cams = data.nest?.cameras || [];
    $("climate-grid").innerHTML = [
      ...thermos.map((t) => {
        const temp = t.temperature_f ?? 0;
        const dial = Math.max(8, Math.min(92, ((temp - 50) / 40) * 100));
        const set = t.heat_setpoint_f ?? t.cool_setpoint_f;
        return `<article class="thermo">
          <p class="kicker">${t.room || t.name}</p>
          <h3>${t.name}</h3>
          <div class="thermo-dial" style="--dial:${dial}%"><div><strong>${fmt.n(temp, 1)}°</strong><div>${t.hvac_status || t.mode}</div></div></div>
          <div class="meta">
            <div><span>Mode</span>${t.mode || "—"}</div>
            <div><span>Setpoint</span>${set == null ? "—" : `${fmt.n(set, 1)}°`}</div>
            <div><span>Humidity</span>${fmt.n(t.humidity_percent, 0)}%</div>
            <div><span>Fan / eco</span>${t.fan_mode || "—"} / ${t.eco_mode || "—"}</div>
            <div><span>Link</span>${t.connectivity || "—"}</div>
            <div><span>Available</span>${(t.available_modes || []).join(", ") || "—"}</div>
          </div>
        </article>`;
      }),
      ...cams.map((c) => `<article class="cam-card">
        <p class="kicker">Camera</p>
        <h3>${c.name}</h3>
        <p class="status-sub">${c.room || "—"} · ${c.connectivity || "status not reported"}</p>
      </article>`),
    ].join("");
  }

  function lightColor(light) {
    if (light.color_temperature_k) return kelvinToHex(light.color_temperature_k);
    if (light.color_hex && light.color_hex !== "#000000") return light.color_hex;
    return "#d9c7a2";
  }

  function kelvinToHex(k) {
    const temp = Math.max(1000, Math.min(12000, k)) / 100;
    let r, g, b;
    if (temp <= 66) { r = 255; g = 99.47 * Math.log(temp) - 161.12; }
    else { r = 329.7 * ((temp - 60) ** -0.1332); g = 288.12 * ((temp - 60) ** -0.0755); }
    if (temp >= 66) b = 255;
    else if (temp <= 19) b = 0;
    else b = 138.52 * Math.log(temp - 10) - 305.04;
    const hex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    return `#${hex(r)}${hex(g)}${hex(b)}`;
  }

  function renderLights(data) {
    $("lights-grid").innerHTML = (data.govee?.lights || []).map((l) => {
      const color = lightColor(l);
      return `<article class="light-card ${l.on ? "on" : "off"}" style="--swatch:${color}">
        <div class="light-top">
          <div>
            <p class="kicker">${l.online ? "Online" : "Offline"}</p>
            <h3>${l.name}</h3>
          </div>
          <div class="swatch" aria-hidden="true"></div>
        </div>
        <p class="status-value">${l.on ? "On" : "Off"} · ${fmt.n(l.brightness, 0)}%</p>
        <p class="status-sub">${l.color_temperature_k ? `${fmt.n(l.color_temperature_k, 0)} K` : (l.color_hex || "Color")}</p>
      </article>`;
    }).join("");
  }

  function renderIssues(data) {
    const issues = data.open_issues || [];
    $("issues-list").innerHTML = issues.length ? issues.map((issue) => `
      <article class="issue">
        <span class="tag">${issue.status || "open"}</span>
        <h3>${issue.title}</h3>
        <p>${issue.detail || ""}</p>
      </article>
    `).join("") : `<article class="issue"><h3>No open issues</h3></article>`;
  }

  function eventBands(daily, events) {
    const index = new Map(daily.map((d, i) => [d.date, i]));
    return (events || []).map((ev) => ({
      start: index.get(ev.start),
      end: index.get(ev.end),
      kind: ev.kind,
      title: ev.title,
    })).filter((b) => b.start != null && b.end != null);
  }

  const bandPlugin = {
    id: "eventBands",
    beforeDatasetsDraw(chart, _args, opts) {
      const bands = opts?.bands || [];
      const { ctx, chartArea, scales } = chart;
      if (!chartArea) return;
      bands.forEach((band) => {
        const x1 = scales.x.getPixelForValue(band.start);
        const x2 = scales.x.getPixelForValue(band.end);
        ctx.save();
        ctx.fillStyle = band.kind === "gap" ? "rgba(232,195,106,0.16)" : "rgba(239,123,106,0.16)";
        ctx.fillRect(Math.min(x1, x2) - 8, chartArea.top, Math.abs(x2 - x1) + 16, chartArea.bottom - chartArea.top);
        ctx.restore();
      });
    },
  };

  function bucket48h(minutes) {
    const buckets = [];
    for (let i = 0; i < minutes.length; i += 5) {
      const slice = minutes.slice(i, i + 5);
      buckets.push({
        datetime: slice[0].datetime,
        gallons: slice.reduce((s, r) => s + (r.gallons || 0), 0),
      });
    }
    return buckets;
  }

  function renderCharts() {
    const data = state.data;
    if (!data || !window.Chart) return;
    Chart.register(bandPlugin);
    const c = chartColors();
    const daily = data.water?.daily || [];
    upsertChart("waterDaily", "chart-water-daily", {
      type: "bar",
      data: {
        labels: daily.map((d) => d.date.slice(5)),
        datasets: [{
          label: "Gallons",
          data: daily.map((d) => d.gallons),
          backgroundColor: daily.map((d) => {
            if (d.status === "sensor_gap" || d.gallons == null) return "transparent";
            if ((data.water.events || []).some((ev) => ev.kind === "leak" && d.date >= ev.start && d.date <= ev.end)) return c.bad;
            if (d.status === "partial_today") return c.warn;
            return c.water;
          }),
          borderRadius: 4,
        }],
      },
      options: {
        ...baseChartOptions("Gallons"),
        plugins: {
          ...baseChartOptions("Gallons").plugins,
          eventBands: { bands: eventBands(daily, data.water?.events) },
          tooltip: {
            ...baseChartOptions("Gallons").plugins.tooltip,
            callbacks: {
              afterBody(items) {
                const i = items[0]?.dataIndex;
                const day = daily[i];
                if (!day) return "";
                const hit = (data.water.events || []).find((ev) => day.date >= ev.start && day.date <= ev.end);
                return hit ? hit.title : (day.status !== "recorded" ? day.status.replaceAll("_", " ") : "");
              },
            },
          },
        },
      },
    });

    const buckets = bucket48h(data.water?.minutes_48h || []);
    const windowStart = buckets[0]?.datetime;
    const windowEnd = buckets.at(-1)?.datetime;
    const bands48 = (data.water?.incidents || []).flatMap((inc) => {
      if (!windowStart || !windowEnd) return [];
      if (inc.end < windowStart || inc.start > windowEnd) return [];
      const start = buckets.findIndex((b) => b.datetime >= inc.start);
      let end = -1;
      for (let i = buckets.length - 1; i >= 0; i -= 1) {
        if (buckets[i].datetime <= inc.end) { end = i; break; }
      }
      if (start < 0 || end < 0) return [];
      return [{ start, end, kind: inc.key === "after_unplug" ? "gap" : "leak", title: inc.key }];
    });
    upsertChart("water48", "chart-water-48h", {
      type: "line",
      data: {
        labels: buckets.map((b) => {
          const d = parseWhen(b.datetime);
          return d ? new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", month: "numeric", day: "numeric", hour: "numeric" }).format(d) : b.datetime;
        }),
        datasets: [{
          label: "Gallons / 5 min",
          data: buckets.map((b) => b.gallons),
          borderColor: c.water,
          backgroundColor: "rgba(78,205,196,0.18)",
          fill: true,
          tension: 0.25,
          pointRadius: 0,
        }],
      },
      options: {
        ...baseChartOptions("Gallons"),
        plugins: {
          ...baseChartOptions("Gallons").plugins,
          eventBands: { bands: bands48 },
        },
        scales: {
          ...baseChartOptions("Gallons").scales,
          x: { ...baseChartOptions("Gallons").scales.x, ticks: { ...baseChartOptions("Gallons").scales.x.ticks, maxTicksLimit: window.innerWidth < 560 ? 4 : 6 } },
        },
      },
    });

    const series = monthSeries(data).filter((r) => r.month >= "2025-12");
    const metric = state.energyMetric;
    const electric = metric === "cost" ? series.map((r) => r.electricCost) : series.map((r) => r.kwh);
    const gas = metric === "cost" ? series.map((r) => r.gasCost) : series.map((r) => r.therms);
    const prevE = metric === "cost" ? series.map((r) => r.prevElectricCost) : series.map((r) => r.prevKwh);
    const prevG = metric === "cost" ? series.map((r) => r.prevGasCost) : series.map((r) => r.prevTherms);
    upsertChart("energyMonthly", "chart-energy-monthly", {
      type: "bar",
      data: {
        labels: series.map((r) => monthLabel(r.month)),
        datasets: [
          { label: metric === "cost" ? "Electric $" : "Electric kWh", data: electric, backgroundColor: c.energy },
          { label: metric === "cost" ? "Gas $" : "Gas therms", data: gas, backgroundColor: c.heat },
          { label: metric === "cost" ? "Electric last year $" : "Electric last year", data: prevE, backgroundColor: "transparent", borderColor: c.energy, borderWidth: 2, type: "line", tension: 0.25 },
          { label: metric === "cost" ? "Gas last year $" : "Gas last year", data: prevG, backgroundColor: "transparent", borderColor: c.heat, borderWidth: 2, type: "line", tension: 0.25 },
        ],
      },
      options: baseChartOptions(metric === "cost" ? "Dollars" : "Usage"),
    });

    const after = data.energy?.profiles?.after_ev || [];
    const before = data.energy?.profiles?.before_ev || [];
    const last30 = data.energy?.profiles?.last30 || [];
    upsertChart("energyLoad", "chart-energy-load", {
      type: "line",
      data: {
        labels: after.map((h) => `${h.hour}:00`),
        datasets: [
          { label: "After EV", data: after.map((h) => h.average_kw), borderColor: c.energy, backgroundColor: "rgba(224,161,90,0.18)", fill: true, tension: 0.3, pointRadius: 0 },
          { label: "Before EV", data: before.map((h) => h.average_kw), borderColor: c.mut, tension: 0.3, pointRadius: 0 },
          { label: "Last 30 days", data: last30.map((h) => h.average_kw), borderColor: c.water, tension: 0.3, pointRadius: 0 },
        ],
      },
      options: {
        ...baseChartOptions("kW"),
        plugins: {
          ...baseChartOptions("kW").plugins,
          eventBands: { bands: [{ start: 0, end: 6, kind: "leak", title: "Overnight EV" }] },
        },
      },
    });

    const gasDaily = data.energy?.gas_daily || [];
    upsertChart("gasDaily", "chart-gas-daily", {
      type: "bar",
      data: {
        labels: gasDaily.map((d) => d.date.slice(5)),
        datasets: [{ label: "Therms", data: gasDaily.map((d) => d.therms), backgroundColor: c.heat, borderRadius: 3 }],
      },
      options: baseChartOptions("Therms"),
    });
  }

  function renderAll(data) {
    const stamp = `Data as of ${formatPT(data.generated_at)}`;
    $("stamp").textContent = stamp;
    $("foot-stamp").textContent = stamp;
    $("lede").textContent = `A live-feeling snapshot of the San Rafael home: water, PG&E, Nest, Govee, and open work.`;
    renderStatus(data);
    renderWater(data);
    renderEnergy(data);
    renderClimate(data);
    renderLights(data);
    renderIssues(data);
    renderCharts();
    document.querySelectorAll(".section, .status-card, .panel").forEach((el, i) => {
      el.classList.add("reveal");
      el.style.animationDelay = `${Math.min(i * 30, 240)}ms`;
    });
  }

  /* ---------- Network (optional network.json) ---------- */
  const topo = { nodes: [], edges: [], scale: 0.82, ox: 0, oy: 0, drag: null, pinch: null, selected: null };

  function mbps(bps) {
    if (bps == null || Number.isNaN(Number(bps))) return "—";
    return `${fmt.n(Number(bps) / 1e6, 2)} Mbps`;
  }

  function pct(v, digits = 2) {
    if (v == null || Number.isNaN(Number(v))) return "—";
    return `${fmt.n(Number(v) * 100, digits)}%`;
  }

  function reasonLabel(reason) {
    return String(reason || "event").replace(/^EVENT_REASON_/, "").replaceAll("_", " ").toLowerCase();
  }

  function physicalDevices(net) {
    if (Array.isArray(net.physical_devices) && net.physical_devices.length) {
      const byId = new Map();
      (net.devices || []).forEach((d) => {
        const id = d.physical_device_id || d.ip;
        if (!byId.has(id)) byId.set(id, []);
        byId.get(id).push(d);
      });
      return net.physical_devices.map((p) => {
        const rows = byId.get(p.id) || [];
        const first = rows[0] || {};
        return {
          ...first,
          id: p.id,
          name: p.name || first.name,
          type: p.type || first.type,
          confidence: p.confidence || first.confidence,
          ips: p.ips || rows.map((r) => r.ip).filter(Boolean),
          subnets: [...new Set(rows.map((r) => r.subnet).filter(Boolean))],
          parents: [...new Set(rows.map((r) => r.parent).filter(Boolean))],
          vendor: rows.map((r) => r.vendor).find(Boolean) || first.vendor,
          connection: [...new Set(rows.map((r) => r.connection).filter((v) => v && v !== "unknown"))].join(", ") || first.connection,
          rows,
        };
      });
    }
    const groups = new Map();
    (net.devices || []).forEach((d) => {
      const id = d.physical_device_id || d.ip;
      if (!groups.has(id)) groups.set(id, { ...d, id, ips: [], subnets: [], parents: [], rows: [] });
      const g = groups.get(id);
      if (d.ip && !g.ips.includes(d.ip)) g.ips.push(d.ip);
      if (d.subnet && !g.subnets.includes(d.subnet)) g.subnets.push(d.subnet);
      if (d.parent && !g.parents.includes(d.parent)) g.parents.push(d.parent);
      g.rows.push(d);
    });
    return [...groups.values()];
  }

  function renderNetwork(net) {
    $("network").hidden = false;
    $("nav-network").hidden = false;
    $("network-note").textContent = net.scanned_at_display || (net.scanned_at ? `Scanned ${formatPT(net.scanned_at)}` : "");
    const dish = net.starlink?.dish || {};
    const router = net.starlink?.router || {};
    const history = dish.history || {};
    const devices = physicalDevices(net);
    const lossCount = history.event_counts_last_24h?.EVENT_REASON_HIGH_DOWNLINK_PACKET_LOSS
      ?? (history.events_last_24h || []).filter((e) => e.reason === "EVENT_REASON_HIGH_DOWNLINK_PACKET_LOSS").length;
    $("network-kpis").innerHTML = [
      kpi("Dish", dish.state || "Present", `${dish.uptime || "—"} · ${dish.ip || ""}`),
      kpi("Latency", dish.ping_latency_ms == null ? "—" : `${fmt.n(dish.ping_latency_ms, 1)} ms`, `Router POP ${router.pop_ping_latency_ms == null ? "—" : `${fmt.n(router.pop_ping_latency_ms, 1)} ms`}`),
      kpi("Physical devices", String(devices.length), `${(net.devices || []).length} IP entries`),
      kpi("Packet-loss events", String(lossCount || 0), "High downlink loss in 24h"),
    ].join("");

    $("starlink-health-note").textContent = dish.throughput_note || "Live traffic, not a speed test.";
    $("starlink-health").innerHTML = [
      kpi("Drop rate", pct(dish.drop_rate, 2), history.pop_ping_drop_rate?.all ? `15 min avg ${pct(history.pop_ping_drop_rate.all.avg, 2)}` : ""),
      kpi("Obstruction", pct(dish.obstruction_fraction, 2), dish.currently_obstructed ? "Currently obstructed" : "Clear view"),
      kpi("Throughput", `${mbps(dish.downlink_throughput_bps)} down`, `${mbps(dish.uplink_throughput_bps)} up`),
      kpi("Uptime", dish.uptime || "—", `Router ${router.uptime || "—"}`),
      kpi("Dish software", dish.software_version || "—", dish.software_update_state || ""),
      kpi("Router software", router.software_version || "—", router.model || router.ip || ""),
      kpi("Signal", dish.signal_quality == null ? "—" : fmt.n(dish.signal_quality, 2), dish.ethernet_speed_mbps ? `${fmt.n(dish.ethernet_speed_mbps, 0)} Mbps Ethernet` : ""),
      kpi("15 min latency", history.pop_ping_latency_ms?.all ? `${fmt.n(history.pop_ping_latency_ms.all.avg, 1)} ms avg` : "—", history.pop_ping_latency_ms?.all ? `p95 ${fmt.n(history.pop_ping_latency_ms.all.p95, 1)} ms` : ""),
    ].join("");

    const events = history.events_last_24h || [];
    $("starlink-events-note").textContent = `${lossCount || 0} high downlink packet-loss events, plus ${(history.event_counts_last_24h?.EVENT_REASON_OUTAGE_NO_PINGS || 0) + (history.event_counts_last_24h?.EVENT_REASON_OUTAGE_UNKNOWN || 0)} short outages.`;
    $("starlink-events").innerHTML = events.map((ev) => `
      <article class="event">
        <span class="tag ${String(ev.reason || "").includes("OUTAGE") ? "leak" : "gap"}">${reasonLabel(ev.reason)}</span>
        <div>
          <h4>${formatPT(ev.started_at)}</h4>
          <p>${fmt.n(ev.duration_s, ev.duration_s < 1 ? 2 : 1)} s · ${String(ev.severity || "").replace("EVENT_SEVERITY_", "").toLowerCase()}</p>
        </div>
      </article>
    `).join("") || `<article class="event"><h4>No events in the last 24 hours</h4></article>`;

    const minutes = history.pop_ping_latency_ms?.minute_averages_oldest_first || [];
    if (window.Chart && minutes.length) {
      const c = chartColors();
      upsertChart("starlinkLatency", "chart-starlink-latency", {
        type: "line",
        data: {
          labels: minutes.map((_, i) => `${minutes.length - 1 - i}m ago`),
          datasets: [{
            label: "POP ping ms",
            data: minutes,
            borderColor: c.water,
            backgroundColor: "rgba(78,205,196,0.16)",
            fill: true,
            tension: 0.3,
            pointRadius: 0,
          }],
        },
        options: baseChartOptions("ms"),
      });
    }

    buildTopology(net, devices);
    drawTopology();
    renderDeviceTable(devices, "");
    $("device-search").oninput = (e) => renderDeviceTable(devices, e.target.value);
  }

  function confMark(confidence) {
    if (!confidence) return "";
    return `<span class="conf">${confidence}</span>`;
  }

  function renderDeviceTable(devices, query) {
    const q = query.trim().toLowerCase();
    const rows = devices.filter((d) => !q || [d.name, d.type, (d.ips || []).join(" "), (d.subnets || []).join(" "), d.vendor, d.connection, d.confidence].join(" ").toLowerCase().includes(q));
    $("device-table").innerHTML = table(
      ["Name", "Type", "IP", "Vendor", "Connection", "Confidence"],
      rows.map((d) => [d.name, d.type, (d.ips || [d.ip]).filter(Boolean).join(", "), d.vendor, d.connection, confMark(d.confidence)]),
    );
  }

  function buildTopology(net, devices) {
    const nodes = [];
    const edges = [];
    const add = (node) => { nodes.push(node); return node; };
    const core = Object.fromEntries((net.topology?.nodes || []).map((n) => [n.id, n]));
    add({ id: "internet", label: "Internet", kind: "core", x: 0, y: 0, meta: core.internet });
    add({ id: "starlink-dish", label: "Starlink dish", sub: core["starlink-dish"]?.ip || "192.168.100.1", kind: "core", x: 0, y: 88, meta: { ...(net.starlink?.dish || {}), ip: "192.168.100.1" } });
    add({ id: "starlink-router", label: "Starlink router", sub: "192.168.1.1", kind: "core", x: 0, y: 176, meta: { ...(net.starlink?.router || {}), ip: "192.168.1.1" } });
    add({ id: "linksys-main", label: "Linksys Velop", sub: "192.168.1.190 · 10.138.1.1", kind: "core", x: 250, y: 176, meta: { name: "Linksys Velop", ip: "10.138.1.1", wan_ip: "192.168.1.190", type: "router" } });
    add({ id: "linksys-node-12893", label: "Velop node", sub: "10.138.1.229", kind: "core", x: 250, y: 264, meta: { name: "Linksys12893", ip: "10.138.1.229", type: "mesh node", confidence: "inferred" } });
    (net.topology?.edges || [
      { from: "internet", to: "starlink-dish" },
      { from: "starlink-dish", to: "starlink-router" },
      { from: "starlink-router", to: "linksys-main" },
      { from: "linksys-main", to: "linksys-node-12893" },
    ]).forEach((e) => {
      if (["subnet-starlink", "subnet-linksys"].includes(e.from) || ["subnet-starlink", "subnet-linksys"].includes(e.to)) return;
      edges.push([e.from, e.to]);
    });
    if (!edges.some((e) => e[0] === "starlink-router" && e[1] === "linksys-main")) edges.push(["starlink-router", "linksys-main"]);
    if (!edges.some((e) => e[0] === "linksys-main" && e[1] === "linksys-node-12893")) edges.push(["linksys-main", "linksys-node-12893"]);

    const skip = new Set(["starlink-dish", "starlink-router", "linksys-main", "linksys-node-12893"]);
    const buckets = { starlink: [], linksys: [], both: [] };
    devices.forEach((d) => {
      if (skip.has(d.id)) return;
      const parents = d.parents || [];
      const onStarlink = parents.includes("starlink-router") || (d.subnets || []).includes("192.168.1.0/24");
      const onLinksys = parents.includes("linksys-main") || (d.subnets || []).includes("10.138.1.0/24");
      if (onStarlink && onLinksys) buckets.both.push(d);
      else if (onLinksys) buckets.linksys.push(d);
      else buckets.starlink.push(d);
    });

    function placeGroups(list, parentId, originX, originY) {
      const groups = new Map();
      list.forEach((d) => {
        const type = d.type || "device";
        if (!groups.has(type)) groups.set(type, []);
        groups.get(type).push(d);
      });
      let y = originY;
      for (const [type, items] of groups) {
        const gid = `${parentId}-${type}`;
        add({ id: gid, label: type, kind: "group", x: originX, y });
        edges.push([parentId, gid]);
        const cols = Math.min(4, Math.max(1, items.length));
        items.forEach((d, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const id = `dev-${d.id}`;
          add({
            id,
            label: d.name || d.ips?.[0] || "Device",
            sub: (d.ips || []).join(" · "),
            kind: "device",
            inferred: d.confidence === "inferred" || d.confidence === "unknown",
            x: originX + (col - (cols - 1) / 2) * 92,
            y: y + 70 + row * 62,
            meta: d,
          });
          edges.push([gid, id]);
        });
        y += 92 + Math.ceil(items.length / cols) * 62;
      }
    }

    placeGroups(buckets.starlink, "starlink-router", -260, 300);
    placeGroups(buckets.both, "starlink-router", 0, 300);
    placeGroups(buckets.linksys, "linksys-main", 280, 360);

    topo.nodes = nodes;
    topo.edges = edges;
    topo.scale = window.innerWidth < 560 ? 0.4 : 0.78;
    topo.ox = 0;
    topo.oy = 8;
  }

  function drawTopology() {
    const canvas = $("network-topo");
    if (!canvas || $("network").hidden) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    const cx = rect.width / 2 + topo.ox;
    const cy = 36 + topo.oy;
    const c = chartColors();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(topo.scale, topo.scale);
    const byId = Object.fromEntries(topo.nodes.map((n) => [n.id, n]));
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.4;
    topo.edges.forEach(([a, b]) => {
      const A = byId[a]; const B = byId[b];
      if (!A || !B) return;
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
    });
    topo.nodes.forEach((n) => {
      ctx.beginPath();
      ctx.fillStyle = n.kind === "core" ? c.water : n.kind === "group" ? c.energy : c.card;
      ctx.strokeStyle = topo.selected === n.id ? c.tx : c.line;
      ctx.lineWidth = topo.selected === n.id ? 2.4 : 1;
      ctx.globalAlpha = n.inferred ? 0.72 : 1;
      const r = n.kind === "device" ? 16 : 22;
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = n.kind === "device" ? c.tx : "#10211e";
      ctx.font = "11px Outfit, sans-serif";
      ctx.textAlign = "center";
      const showDetail = n.kind !== "device" || topo.scale >= 0.42 || topo.selected === n.id;
      if (showDetail) {
        ctx.fillText(String(n.label || "").slice(0, 18), n.x, n.y + r + 12);
        if (n.sub) {
          ctx.fillStyle = c.mut;
          ctx.fillText(String(n.sub).slice(0, 28), n.x, n.y + r + 24);
        }
      }
      ctx.globalAlpha = 1;
    });
    ctx.restore();
  }

  function hitNode(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left - rect.width / 2 - topo.ox) / topo.scale;
    const y = (clientY - rect.top - 36 - topo.oy) / topo.scale;
    return topo.nodes.find((n) => Math.hypot(n.x - x, n.y - y) <= 24);
  }

  function bindTopology() {
    const canvas = $("network-topo");
    if (!canvas) return;
    const pointers = new Map();
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        topo.pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale: topo.scale };
        topo.drag = null;
        return;
      }
      const node = hitNode(canvas, e.clientX, e.clientY);
      topo.drag = { x: e.clientX, y: e.clientY, ox: topo.ox, oy: topo.oy, node };
    });
    canvas.addEventListener("pointermove", (e) => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (topo.pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        topo.scale = Math.max(0.35, Math.min(2.4, topo.pinch.scale * (dist / topo.pinch.dist)));
        drawTopology();
        return;
      }
      if (!topo.drag) return;
      topo.ox = topo.drag.ox + (e.clientX - topo.drag.x);
      topo.oy = topo.drag.oy + (e.clientY - topo.drag.y);
      drawTopology();
    });
    const endPointer = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) topo.pinch = null;
      if (topo.drag?.node && Math.hypot(e.clientX - topo.drag.x, e.clientY - topo.drag.y) < 6) {
        const n = topo.drag.node;
        topo.selected = n.id;
        const detail = $("topo-detail");
        const meta = n.meta || {};
        detail.hidden = false;
        const ips = (meta.ips || [meta.ip, meta.wan_ip]).filter(Boolean).join(" · ");
        detail.innerHTML = `<strong>${esc(n.label)}</strong> ${esc(ips || n.sub || "")}<div class="status-sub">${[meta.type, meta.vendor, meta.connection, (meta.subnets || [meta.subnet]).filter(Boolean).join(", "), meta.confidence].filter(Boolean).map(esc).join(" · ")}</div>`;
        drawTopology();
      }
      topo.drag = null;
    };
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      topo.scale = Math.max(0.45, Math.min(2.4, topo.scale * (e.deltaY > 0 ? 0.92 : 1.08)));
      drawTopology();
    }, { passive: false });
    window.addEventListener("resize", () => { if (state.network) drawTopology(); });
  }

  async function loadNetwork() {
    try {
      const res = await fetch("network.json", { cache: "no-store" });
      if (!res.ok) return;
      const net = await res.json();
      if (!net || typeof net !== "object") return;
      state.network = net;
      renderNetwork(net);
    } catch {
      /* absent or invalid: leave the slot hidden */
    }
  }

  async function boot() {
    initTheme();
    bindTopology();
    document.querySelectorAll("[data-energy-metric]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-energy-metric]").forEach((b) => b.classList.toggle("active", b === btn));
        state.energyMetric = btn.dataset.energyMetric;
        renderCharts();
      });
    });
    try {
      const res = await fetch("data.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`Could not load data.json (${res.status})`);
      state.data = await res.json();
      const waitChart = () => window.Chart ? renderAll(state.data) : setTimeout(waitChart, 30);
      waitChart();
      loadNetwork();
    } catch (err) {
      showError(err.message || "Could not load the house snapshot.");
    }
  }

  boot();
})();
