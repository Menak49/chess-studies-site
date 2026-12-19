// Small SVG charts: lines over time, estimates with intervals, before and after.
// Every chart has a tooltip on hover and keyboard focus, and a table of its numbers.

import { fixed, percent, range, t } from "./text.js";

const NS = "http://www.w3.org/2000/svg";

function el(name, attrs = {}, parent = null) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (parent) parent.append(node);
  return node;
}

function text(parent, x, y, content, attrs = {}) {
  const node = el("text", { x, y, ...attrs }, parent);
  node.textContent = content;
  return node;
}

function scale([d0, d1], [r0, r1]) {
  const f = (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
  f.domain = [d0, d1];
  return f;
}

const measurer = document.createElement("canvas").getContext("2d");
function textWidth(content, size = 13, weight = 400) {
  measurer.font = `${weight} ${size}px "Public Sans", sans-serif`;
  return measurer.measureText(content).width;
}

/** Room for the widest of some labels. */
const widest = (labels, size = 13) => Math.max(...labels.map((label) => textWidth(label, size)));

/** A label cut in two lines when it does not fit in the room it has. */
function linesOf(label, room, weight = 400) {
  if (textWidth(label, 13, weight) <= room) return [label];
  const words = label.split(" ");
  let cut = words.length - 1;
  while (cut > 1 && textWidth(words.slice(0, cut).join(" "), 13, weight) > room) cut -= 1;
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")].filter(Boolean);
}

/** A row's label, left of the plot and centred on the row. */
function rowLabel(svg, middle, label, room) {
  const lines = linesOf(label, room);
  const first = middle + 4.5 - (lines.length - 1) * 7.5;
  lines.forEach((line, i) => text(svg, 0, first + i * 15, line, { class: "row-label" }));
}

/** Every second tick when they would touch, always keeping zero. */
function spacedTicks(ticks, x, format) {
  const step = Math.abs(x(ticks[1]) - x(ticks[0]));
  if (step > widest(ticks.map((v) => format(v)), 12) + 6) return ticks;
  const zero = Math.max(0, ticks.indexOf(0));
  return ticks.filter((_, i) => (i - zero) % 2 === 0);
}

/** Where to centre a label so that it stays inside the chart. */
function centred(x, label, width) {
  const half = textWidth(label) / 2;
  return Math.min(Math.max(x, half), width - half);
}

export const pct = (v, digits = 0) => (v == null ? "n/a" : percent(fixed(v * 100, digits)));
export const signed = (v, digits = 0) => {
  const r = Number(v.toFixed(digits));
  if (r === 0) return fixed(0, digits);
  return `${r > 0 ? "+" : "−"}${fixed(Math.abs(r), digits)}`;
};

/** A chart frame that redraws at its own width. */
function frame(container, draw) {
  const box = document.createElement("div");
  box.className = "chart";
  const tip = document.createElement("div");
  tip.className = "tooltip";
  tip.hidden = true;
  container.append(box);
  box.append(tip);
  let lastWidth = 0;
  const render = () => {
    const width = Math.round(box.clientWidth);
    if (!width || width === lastWidth) return;
    lastWidth = width;
    box.querySelector("svg")?.remove();
    const svg = el("svg", {});
    box.prepend(svg);
    draw(svg, width, tooltip(box, tip));
  };
  new ResizeObserver(render).observe(box);
  document.fonts?.ready.then(() => {
    lastWidth = 0;
    render();
  });
  render();
  return { rerender: () => { lastWidth = 0; render(); } };
}

function tooltip(box, tip) {
  return {
    show(html, x, y) {
      tip.innerHTML = html;
      tip.hidden = false;
      const room = box.clientWidth;
      const w = tip.offsetWidth;
      let left = x + 14;
      if (left + w > room) left = Math.max(0, x - w - 14);
      tip.style.left = `${left}px`;
      tip.style.top = `${Math.max(0, y - tip.offsetHeight / 2)}px`;
    },
    hide() {
      tip.hidden = true;
    },
  };
}

function legend(container, items) {
  const list = document.createElement("ul");
  list.className = "legend";
  for (const item of items) {
    const li = document.createElement("li");
    li.style.color = item.color;
    const sw = document.createElement("span");
    sw.className = `swatch ${item.shape || ""}`;
    const label = document.createElement("span");
    label.style.color = "var(--ink)";
    label.textContent = item.label;
    li.append(sw, label);
    list.append(li);
  }
  container.append(list);
}

/** A table of numbers in a closed <details>, under a chart. */
export function numbersTable(container, headers, rows, summary = t("Show the numbers", "Voir les chiffres")) {
  const details = document.createElement("details");
  details.className = "numbers";
  const sum = document.createElement("summary");
  sum.textContent = summary;
  const scroll = document.createElement("div");
  scroll.className = "table-scroll";
  const table = document.createElement("table");
  table.className = "data";
  const head = table.createTHead().insertRow();
  for (const h of headers) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = h;
    head.append(th);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    row.forEach((cell, i) => {
      const td = i === 0 ? document.createElement("th") : document.createElement("td");
      if (i === 0) td.scope = "row";
      td.textContent = cell;
      tr.append(td);
    });
  }
  scroll.append(table);
  details.append(sum, scroll);
  container.append(details);
}

/**
 * Lines over time with their 95% bands.
 * series: [{ name, color, dash?, points: [{ x, y, lo, hi, label }] }]
 * By default x is a year and y starts at 0; xTicks, xFormat and yMin change that.
 */
export function lineChart(container, {
  series, xDomain, yMin = 0, yMax, yTicks, format, events = [], height = 300, ariaLabel,
  xTicks = null, xFormat = String, step = t("quarter", "trimestre"), missing = t("too few games", "trop peu de parties"), endLabels = true,
}) {
  legend(container, series.map((s) => ({ label: s.name, color: s.color, shape: s.dash ? "dashed" : "" })));
  const xs = [...new Set(series.flatMap((s) => s.points.map((p) => p.x)))].sort((a, b) => a - b);

  frame(container, (svg, width, tip) => {
    const narrow = width < 520;
    const room = endLabels ? Math.max(92, widest(series.map((s) => s.name), 12) + 14) : 92;
    const m = { top: 22, right: narrow ? 22 : room, bottom: 30, left: Math.max(44, widest(yTicks.map((v) => format(v))) + 10) };
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", ariaLabel);
    const x = scale(xDomain, [m.left, width - m.right]);
    // Event labels that would touch go on separate lines, the last one lowest.
    const labels = events.map((ev) => {
      const size = textWidth(ev.label, 12);
      const anchor = ev.anchor || (x(ev.x) + 5 + size > width ? "end" : "start");
      const from = anchor === "end" ? x(ev.x) - 5 - size : x(ev.x) + 5;
      return { ...ev, anchor, from, to: from + size };
    });
    const touching = labels.some((a, i) => labels.slice(i + 1).some((b) => a.from < b.to + 8 && b.from < a.to + 8));
    if (touching) m.top += 15 * (labels.length - 1);
    const y = scale([yMin, yMax], [height - m.bottom, m.top]);
    const base = y(yMin);

    const grid = el("g", { class: "grid" }, svg);
    const axis = el("g", { class: "axis" }, svg);
    for (const t of yTicks) {
      el("line", { x1: m.left, x2: width - m.right, y1: y(t), y2: y(t) }, grid);
      text(axis, m.left - 8, y(t) + 4, format(t), { class: "tick", "text-anchor": "end" }).classList.add("tick");
    }
    el("line", { x1: m.left, x2: width - m.right, y1: base, y2: base }, axis);
    if (yMin < 0) el("line", { class: "zero", x1: m.left, x2: width - m.right, y1: y(0), y2: y(0) }, svg);
    let ticks = xTicks;
    if (!ticks) {
      ticks = [];
      for (let year = xDomain[0]; year <= xDomain[1]; year += 1) ticks.push(year);
    }
    if (narrow && ticks.length > 7) ticks = ticks.filter((_, i) => i % 2 === 0);
    for (const t of ticks) {
      el("line", { x1: x(t), x2: x(t), y1: base, y2: base + 5 }, axis);
      const label = text(axis, x(t), height - m.bottom + 19, xFormat(t), { "text-anchor": "middle" });
      label.classList.add("tick");
    }

    labels.forEach((ev, i) => {
      const line = m.top - 8 - (touching ? 15 * (labels.length - 1 - i) : 0);
      const g = el("g", { class: "event" }, svg);
      el("line", { x1: x(ev.x), x2: x(ev.x), y1: line + 2, y2: base }, g);
      text(g, x(ev.x) + (ev.anchor === "end" ? -5 : 5), line, ev.label, { "text-anchor": ev.anchor });
    });

    const segments = (points, key) => {
      const runs = [];
      let run = [];
      for (const p of points) {
        if (p[key] == null) {
          if (run.length) runs.push(run);
          run = [];
        } else run.push(p);
      }
      if (run.length) runs.push(run);
      return runs;
    };

    for (const s of series) {
      for (const run of segments(s.points, "lo")) {
        const top = run.map((p) => `${x(p.x)},${y(Math.min(p.hi, yMax))}`);
        const bottom = run.slice().reverse().map((p) => `${x(p.x)},${y(Math.max(p.lo, yMin))}`);
        el("polygon", { points: [...top, ...bottom].join(" "), fill: s.color, "fill-opacity": 0.16 }, svg);
      }
    }
    for (const s of series) {
      for (const run of segments(s.points, "y")) {
        el("polyline", {
          points: run.map((p) => `${x(p.x)},${y(p.y)}`).join(" "),
          fill: "none", stroke: s.color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round",
          ...(s.dash ? { "stroke-dasharray": "5 4" } : {}),
        }, svg);
      }
    }

    // Direct labels at the line ends, pushed apart so they never overlap.
    if (!narrow && endLabels) {
      const ends = series.map((s) => {
        const lastPoint = [...s.points].reverse().find((p) => p.y != null);
        return { s, y: y(lastPoint.y) };
      }).sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i += 1) {
        if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
      }
      for (const end of ends) {
        text(svg, width - m.right + 8, end.y + 4, end.s.name, { class: "end-label" });
      }
    }

    const cross = el("line", { class: "crosshair", y1: m.top, y2: base, visibility: "hidden" }, svg);
    const dots = series.map((s) => el("circle", { r: 4.5, fill: s.color, stroke: "var(--paper)", "stroke-width": 2, visibility: "hidden" }, svg));
    const hit = el("rect", {
      class: "hit", x: m.left, y: m.top, width: width - m.left - m.right, height: base - m.top, tabindex: 0,
      "aria-label": t(
        `${ariaLabel}. Use the left and right arrow keys to read each ${step}.`,
        `${ariaLabel}. Utilisez les flèches gauche et droite pour lire chaque ${step}.`,
      ),
    }, svg);

    let index = -1;
    const show = (i) => {
      index = Math.max(0, Math.min(xs.length - 1, i));
      const at = xs[index];
      cross.setAttribute("x1", x(at));
      cross.setAttribute("x2", x(at));
      cross.setAttribute("visibility", "visible");
      let head = "";
      const rows = series.map((s, k) => {
        const p = s.points.find((q) => q.x === at);
        if (p && p.y != null) {
          dots[k].setAttribute("cx", x(at));
          dots[k].setAttribute("cy", y(p.y));
          dots[k].setAttribute("visibility", "visible");
        } else dots[k].setAttribute("visibility", "hidden");
        if (p && p.label) head = p.label;
        const value = p && p.y != null ? p.y : -Infinity;
        return { value, html: `<div class="t-row" style="color:${s.color}"><span class="swatch"></span><span class="k">${s.name}</span><span class="v">${p && p.y != null ? format(p.y, 1) : missing}</span></div>` };
      }).sort((a, b) => b.value - a.value).map((r) => r.html);
      const yTop = Math.min(...series.map((s) => {
        const p = s.points.find((q) => q.x === at);
        return p && p.y != null ? y(p.y) : height;
      }));
      tip.show(`<div class="t-head">${head}</div>${rows.join("")}`, x(at), Math.max(m.top + 40, yTop));
    };
    const hide = () => {
      cross.setAttribute("visibility", "hidden");
      dots.forEach((d) => d.setAttribute("visibility", "hidden"));
      tip.hide();
    };
    hit.addEventListener("pointermove", (event) => {
      const box = svg.getBoundingClientRect();
      const px = ((event.clientX - box.left) / box.width) * width;
      let best = 0;
      xs.forEach((v, i) => { if (Math.abs(x(v) - px) < Math.abs(x(xs[best]) - px)) best = i; });
      show(best);
    });
    hit.addEventListener("pointerleave", hide);
    hit.addEventListener("focus", () => show(index < 0 ? xs.length - 1 : index));
    hit.addEventListener("blur", hide);
    hit.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") show(index + 1);
      else if (event.key === "ArrowLeft") show(index - 1);
      else return;
      event.preventDefault();
    });
  });
}

/**
 * Estimates with their 95% intervals, one row each, around zero.
 * rows: [{ label, est, lo, hi, heading?, tip? }]
 */
export function intervalChart(container, { rows, domain, ticks, format, unit = "", color = "var(--g3)", ariaLabel, zeroLabel }) {
  frame(container, (svg, width, tip) => {
    const rowH = 34;
    const headH = 30;
    const labelW = Math.min(
      Math.max(...rows.map((r) => textWidth(r.label, 13, r.heading ? 700 : 400))) + 16,
      Math.max(width * 0.45, 150),
    );
    const m = { top: zeroLabel ? 24 : 8, right: Math.max(16, textWidth(format(ticks.at(-1))) / 2 + 2), bottom: 30, left: labelW };
    let height = m.top + m.bottom;
    const placed = rows.map((r) => {
      const top = height - m.bottom;
      const lines = r.heading ? linesOf(r.label, width - 4, 700) : [];
      height += r.heading ? headH + (lines.length - 1) * 15 : rowH;
      return { ...r, top, lines };
    });
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", ariaLabel);
    const x = scale(domain, [m.left, width - m.right]);
    const bottom = height - m.bottom;

    const grid = el("g", { class: "grid" }, svg);
    const axis = el("g", { class: "axis" }, svg);
    for (const t of spacedTicks(ticks, x, format)) {
      el("line", { x1: x(t), x2: x(t), y1: m.top, y2: bottom }, grid);
      const label = text(axis, x(t), bottom + 19, format(t), { "text-anchor": "middle" });
      label.classList.add("tick");
    }
    el("line", { x1: m.left, x2: width - m.right, y1: bottom, y2: bottom }, axis);
    el("line", { class: "zero", x1: x(0), x2: x(0), y1: m.top - 4, y2: bottom }, svg);
    if (zeroLabel) text(svg, centred(x(0), zeroLabel, width), m.top - 9, zeroLabel, { class: "axis-label", "text-anchor": "middle" });

    for (const r of placed) {
      if (r.heading) {
        r.lines.forEach((line, i) => text(svg, 0, r.top + headH - 9 + i * 15, line, { class: "row-label group" }));
        continue;
      }
      const cy = r.top + rowH / 2;
      const hit = el("rect", {
        class: "row-hit", x: 0, y: r.top + 1, width, height: rowH - 2, rx: 3, tabindex: 0,
        "aria-label": `${r.title || r.label}: ${format(r.est, 1)}${unit}, ${t("95% interval", "intervalle à 95 %")} ${range(format(r.lo, 1), format(r.hi, 1))}`,
      }, svg);
      rowLabel(svg, cy, r.label, labelW - 8);
      el("line", { x1: x(r.lo), x2: x(r.hi), y1: cy, y2: cy, stroke: color, "stroke-width": 2, "stroke-linecap": "round" }, svg);
      el("circle", { cx: x(r.est), cy, r: 5.5, fill: color, stroke: "var(--paper)", "stroke-width": 2 }, svg);
      const html = `<div class="t-head">${r.title || r.label}</div>
        <div class="t-row"><span class="k">${t("Estimate", "Estimation")}</span><span class="v">${format(r.est, 1)}${unit}</span></div>
        <div class="t-row"><span class="k">${t("95% interval", "Intervalle à 95 %")}</span><span class="v">${range(format(r.lo, 1), format(r.hi, 1))}</span></div>
        ${r.tip ? `<div class="t-row"><span class="k">${r.tip}</span></div>` : ""}`;
      const show = () => tip.show(html, x(r.hi), cy);
      hit.addEventListener("pointerenter", show);
      hit.addEventListener("pointerleave", tip.hide);
      hit.addEventListener("focus", show);
      hit.addEventListener("blur", tip.hide);
    }
  });
}

/**
 * Before and after, one row per item, on a 0-100% scale.
 * rows: [{ label, before, after, note }]
 */
export function dumbbellChart(container, { rows, ariaLabel, beforeLabel, afterLabel }) {
  legend(container, [
    { label: beforeLabel, color: "var(--g1)", shape: "hollow" },
    { label: afterLabel, color: "var(--g4)", shape: "dot" },
  ]);
  return frame(container, (svg, width, tip) => {
    const rowH = 36;
    const labelW = Math.min(Math.max(...rows.map((r) => textWidth(r.label))) + 16, width * 0.42);
    const m = { top: 8, right: Math.max(18, textWidth(pct(1)) / 2 + 2), bottom: 30, left: labelW };
    const height = m.top + m.bottom + rows.length * rowH;
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", ariaLabel);
    const x = scale([0, 1], [m.left, width - m.right]);
    const bottom = height - m.bottom;
    const grid = el("g", { class: "grid" }, svg);
    const axis = el("g", { class: "axis" }, svg);
    const ticks = width < 480 ? [0, 0.5, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];
    for (const t of ticks) {
      el("line", { x1: x(t), x2: x(t), y1: m.top, y2: bottom }, grid);
      const label = text(axis, x(t), bottom + 19, pct(t), { "text-anchor": "middle" });
      label.classList.add("tick");
    }
    el("line", { x1: m.left, x2: width - m.right, y1: bottom, y2: bottom }, axis);

    rows.forEach((r, i) => {
      const top = m.top + i * rowH;
      const cy = top + rowH / 2;
      const hit = el("rect", {
        class: "row-hit", x: 0, y: top + 1, width, height: rowH - 2, rx: 3, tabindex: 0,
        "aria-label": t(
          `${r.label}: ${pct(r.before)} fell before, ${pct(r.after)} after`,
          `${r.label} : ${pct(r.before)} tombaient dedans avant, ${pct(r.after)} après`,
        ),
      }, svg);
      rowLabel(svg, cy, r.label, labelW - 8);
      el("line", { x1: x(r.before), x2: x(r.after), y1: cy, y2: cy, stroke: "#c3c7d4", "stroke-width": 2 }, svg);
      el("circle", { cx: x(r.before), cy, r: 5.5, fill: "var(--paper)", stroke: "var(--g1)", "stroke-width": 2.5 }, svg);
      el("circle", { cx: x(r.after), cy, r: 5.5, fill: "var(--g4)", stroke: "var(--paper)", "stroke-width": 2 }, svg);
      const change = (r.after - r.before) * 100;
      const html = `<div class="t-head">${r.label}</div>
        <div class="t-row"><span class="k">${beforeLabel}</span><span class="v">${pct(r.before, 1)}</span></div>
        <div class="t-row"><span class="k">${afterLabel}</span><span class="v">${pct(r.after, 1)}</span></div>
        <div class="t-row"><span class="k">${t("Change", "Écart")}</span><span class="v">${signed(change, 1)} points</span></div>
        ${r.note ? `<div class="t-row"><span class="k">${r.note}</span></div>` : ""}`;
      const show = () => tip.show(html, Math.max(x(r.before), x(r.after)), cy);
      hit.addEventListener("pointerenter", show);
      hit.addEventListener("pointerleave", tip.hide);
      hit.addEventListener("focus", show);
      hit.addEventListener("blur", tip.hide);
    });
  });
}
