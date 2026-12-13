// Shared drawing code for the three layout mock-ups. Everything here is illustrative: a 2D
// line-charge picture of an electrified needle in layered tissue, not simulator output.

const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
function lut(stops) {
  const rgb = stops.map(hex);
  return (t) => {
    t = (Number.isNaN(t) ? 0 : Math.min(1, Math.max(0, t))) * (rgb.length - 1);
    const k = Math.min(Math.floor(t), rgb.length - 2), f = t - k;
    return rgb[k].map((v, i) => v + (rgb[k + 1][i] - v) * f);
  };
}
// The needle page's colour maps.
export const EMBER = lut(['#0c0f0e', '#1d1830', '#4a1d4a', '#8c2a45', '#c8503a', '#e88a3c', '#f4c766', '#fbf1cf']);
export const TIDE = lut(['#bdf0f2', '#4bb3c4', '#1b5560', '#0e1312', '#6b4214', '#d99a45', '#fae3b0']);
export const rgb = (c, a = 1) => `rgb(${c.map(Math.round).join(' ')} / ${a})`;

// Tissue boundaries as fractions of the depth below the skin (rough, not to scale), and a
// relative "conductivity" per layer that just varies the picture.
export const LAYERS = [
  ['Skin', 0.05], ['Connective', 0.12], ['Galea', 0.15], ['Areolar', 0.19], ['Pericranium', 0.21],
  ['Bone', 0.45], ['Dura', 0.49], ['Arachnoid', 0.51], ['CSF', 0.57], ['Pia', 0.59], ['Brain', 1],
];
const SIGMA = [0.6, 0.9, 0.5, 0.8, 0.6, 0.25, 0.6, 0.6, 1.2, 0.6, 0.9];

/** A needle entering the skin at `angle` degrees from the surface, to `depth` (fraction). */
// Positions: x as a fraction of the width, y as a fraction of the height; `aspect` (height/width)
// keeps the angle true on screen.
export function needle(xEntry, angle, depth, q, surface, aspect) {
  const a = (angle * Math.PI) / 180, handle = 0.12;
  const len = (depth * aspect) / Math.sin(a);
  return { x0: xEntry - Math.cos(a) * handle, y0: surface - (Math.sin(a) * handle) / aspect,
           x1: xEntry + Math.cos(a) * len, y1: surface + depth, q };
}

export const TOPOLOGIES = {
  monopolar: (s, k) => [needle(0.36, 22, 0.16 * (1 - s), 1, s, k), { x0: 1.5, y0: 1.6, x1: 1.6, y1: 1.7, q: -1.4 }],
  bipolar: (s, k) => [needle(0.2, 25, 0.16 * (1 - s), 1, s, k), needle(0.56, 25, 0.16 * (1 - s), -1, s, k)],
  shallow: (s, k) => [needle(0.18, 15, 0.1 * (1 - s), 1, s, k), needle(0.56, 15, 0.1 * (1 - s), -1, s, k)],
  steep: (s, k) => [needle(0.24, 30, 0.24 * (1 - s), 1, s, k), needle(0.58, 30, 0.24 * (1 - s), -1, s, k)],
};

function charges(needles, aspect = 1) {
  const out = [];
  for (const n of needles) for (let k = 0; k < 18; k++) {
    const t = k / 17; out.push([n.x0 + (n.x1 - n.x0) * t, (n.y0 + (n.y1 - n.y0) * t) * aspect, n.q / 18]);
  }
  return out;
}
function field(cs, x, y) {
  let ex = 0, ey = 0;
  for (const [cx, cy, q] of cs) { const dx = x - cx, dy = y - cy, r2 = dx * dx + dy * dy + 1.5e-4; ex += (q * dx) / r2; ey += (q * dy) / r2; }
  return [ex, ey];
}
const layerAt = (y, surface) => {
  if (y < surface) return -1;
  const d = (y - surface) / (1 - surface);
  return LAYERS.findIndex(([, b]) => d <= b);
};

/**
 * Field map on a canvas: |E| in a colour map (log scaled), tissue boundaries, field lines and the
 * needles. `aspect` is height/width of the drawing in field units (x runs 0..1).
 */
export function fieldMap(canvas, { topology = 'bipolar', surface = 0.18, map = EMBER, lines = 40,
  lineColor = (t) => [251, 241, 207], lineAlpha = 0.5, boundaries = true, boundaryColor = 'rgb(236 229 214 / 0.18)',
  highlight = -1, air = true, glow = false, scale = 1 } = {}) {
  const W = canvas.width, H = canvas.height, aspect = H / W;
  const ctx = canvas.getContext('2d');
  const needles = TOPOLOGIES[topology](surface, aspect);
  const cs = charges(needles, aspect);
  const img = ctx.createImageData(W, H);
  const vals = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = i / W, y = j / H; // y as a fraction of the drawing's depth
    const [ex, ey] = field(cs, x, y * aspect);
    const L = layerAt(y, surface);
    const s = L < 0 ? (air ? 0.15 : 1) : 0.75 + 0.25 * SIGMA[L];
    vals[j * W + i] = Math.log10(Math.hypot(ex, ey) * s + 1e-3);
  }
  const sorted = Float32Array.from(vals).sort();
  const lo = sorted[Math.floor(sorted.length * 0.04)], hi = sorted[Math.floor(sorted.length * 0.995)];
  for (let p = 0; p < W * H; p++) {
    const c = map(Math.min(1, Math.max(0, ((vals[p] - lo) / (hi - lo)) * scale)));
    img.data[p * 4] = c[0]; img.data[p * 4 + 1] = c[1]; img.data[p * 4 + 2] = c[2]; img.data[p * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const X = (x) => x * W, Y = (y) => (y / aspect) * H;
  // Tissue boundaries.
  if (boundaries) {
    ctx.lineWidth = 1;
    LAYERS.forEach(([, b], k) => {
      const y = surface + b * (1 - surface);
      if (k === LAYERS.length - 1) return;
      ctx.strokeStyle = k === highlight || k === highlight - 1 ? 'rgb(251 241 207 / 0.7)' : boundaryColor;
      ctx.beginPath(); ctx.moveTo(0, y * H); ctx.lineTo(W, y * H); ctx.stroke();
    });
    ctx.strokeStyle = 'rgb(251 241 207 / 0.55)';
    ctx.beginPath(); ctx.moveTo(0, surface * H); ctx.lineTo(W, surface * H); ctx.stroke();
  }
  // Field lines, seeded round the positive needle(s).
  if (glow) ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 1;
  for (const n of needles.filter((n) => n.q > 0)) for (let k = 0; k < lines; k++) {
    const t = (k % 10) / 9, side = Math.floor(k / 10);
    const ang = (side % 2 ? 1 : -1) * Math.PI / 2 + Math.atan2(n.y1 - n.y0, n.x1 - n.x0);
    let x = n.x0 + (n.x1 - n.x0) * (0.25 + t * 0.75) + Math.cos(ang) * 0.004 * (1 + side);
    let y = (n.y0 + (n.y1 - n.y0) * (0.25 + t * 0.75)) * aspect + Math.sin(ang) * 0.004 * (1 + side);
    ctx.beginPath(); ctx.moveTo(X(x), Y(y));
    for (let s = 0; s < 900; s++) {
      const [ex, ey] = field(cs, x, y); const m = Math.hypot(ex, ey) || 1;
      const h = 0.0025;
      const [ex2, ey2] = field(cs, x + (ex / m) * h / 2, y + (ey / m) * h / 2); const m2 = Math.hypot(ex2, ey2) || 1;
      x += (ex2 / m2) * h; y += (ey2 / m2) * h;
      if (x < -0.05 || x > 1.05 || y < -0.05 || y > aspect + 0.05) break;
      if (cs.some(([cx, cy, q]) => q < 0 && Math.hypot(x - cx, y - cy) < 0.006)) break;
      ctx.lineTo(X(x), Y(y));
    }
    const c = lineColor(k / lines);
    ctx.strokeStyle = rgb(c, lineAlpha); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  // Needles.
  for (const n of needles) {
    if (n.x0 > 1.2) continue;
    ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgb(12 15 14 / 0.6)';
    ctx.beginPath(); ctx.moveTo(X(n.x0), Y(n.y0 * aspect)); ctx.lineTo(X(n.x1), Y(n.y1 * aspect)); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = n.q > 0 ? '#fbf1cf' : '#bdf0f2';
    ctx.beginPath(); ctx.moveTo(X(n.x0), Y(n.y0 * aspect)); ctx.lineTo(X(n.x1), Y(n.y1 * aspect)); ctx.stroke();
  }
}

/** Glowing field lines only (no map): the hero picture. */
export function fieldLines(canvas, { topology = 'bipolar', surface = 0.5, lines = 120, palette = (t) => EMBER(0.35 + t * 0.65), bg = '#07080a', grid = true } = {}) {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (grid) {
    ctx.strokeStyle = 'rgb(236 229 214 / 0.05)'; ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 48) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, canvas.height); ctx.stroke(); }
    for (let y = 0; y < canvas.height; y += 48) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(canvas.width, y + 0.5); ctx.stroke(); }
  }
  const tmp = document.createElement('canvas'); tmp.width = canvas.width; tmp.height = canvas.height;
  fieldMap(tmp, { topology, surface, map: () => [0, 0, 0], lines, lineColor: palette, lineAlpha: 0.55, boundaries: false, glow: true });
  ctx.globalCompositeOperation = 'lighter'; ctx.filter = 'blur(3px)'; ctx.drawImage(tmp, 0, 0);
  ctx.filter = 'none'; ctx.drawImage(tmp, 0, 0); ctx.globalCompositeOperation = 'source-over';
}

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const txt = (parent, x, y, s, attrs = {}) => { const t = el('text', { x, y, ...attrs }, parent); t.textContent = s; return t; };

/**
 * Sankey of the simulator pipeline. Columns of nodes; link widths are each stage's share of the
 * data. `style`: 'ribbon' (filled gradient bands), 'line' (hairline bundles) or 'glow'.
 */
export const PIPELINE = {
  columns: [
    [['geom', 'Needle geometry', 3], ['tissue', 'Tissue layers', 4], ['drive', 'Drive waveform', 2]],
    [['mesh', 'Mesh builder', 5], ['mat', 'Material map', 4]],
    [['solver', 'Field solver', 9]],
    [['E', 'E field', 4], ['J', 'Current density', 3], ['T', 'Temperature', 2]],
    [['maps', 'Field maps', 4], ['probes', 'Depth probes', 3], ['export', 'CSV / JSON export', 2]],
  ],
  links: [
    ['geom', 'mesh', 3], ['tissue', 'mesh', 2], ['tissue', 'mat', 2], ['drive', 'mat', 2],
    ['mesh', 'solver', 5], ['mat', 'solver', 4],
    ['solver', 'E', 4], ['solver', 'J', 3], ['solver', 'T', 2],
    ['E', 'maps', 3], ['E', 'probes', 1], ['J', 'probes', 2], ['J', 'export', 1], ['T', 'maps', 1], ['T', 'export', 1],
  ],
};
export function sankey(svg, { width = 1000, height = 380, style = 'ribbon', ink = '#ece5d6', faint = 'rgb(236 229 214 / 0.4)', color = (t) => EMBER(0.35 + t * 0.6), nodeW = 10, pad = 26, labels = 'right', highlight = null, accent = [227, 168, 87], pipeline = PIPELINE, stub = null, maxUnit = Infinity, left = 30 } = {}) {
  // `stub`: text for stages still to come; the last column then trails off to the right instead of ending in outputs.
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const cols = pipeline.columns, nC = cols.length, right = stub ? 190 : 0;
  const total = Math.max(...cols.map((c) => c.reduce((s, n) => s + n[2], 0)));
  const usable = height - 40 - pad * 3;
  const k = Math.min(usable / total, maxUnit);
  const nodes = {};
  cols.forEach((col, ci) => {
    const sum = col.reduce((s, n) => s + n[2], 0) * k + pad * (col.length - 1);
    let y = 20 + (height - 40 - sum) / 2;
    const x = left + (ci * (width - left - 30 - right - nodeW)) / (nC - 1);
    // An optional fourth value pins a node's centre (px), for hand-laid diagrams.
    for (const [id, label, v, cy] of col) { const ny = cy === undefined ? y : cy - (v * k) / 2; nodes[id] = { id, label, x, y: ny, h: v * k, out: 0, in: 0, ci }; y = ny + v * k + pad; }
  });
  const defs = el('defs', {}, svg);
  pipeline.links.forEach(([s, t, v, note, y0opt], i) => {
    if (s === null) {
      // A source off the page (user input): the ribbon fades in from the left edge, flat until the
      // first column, then curves into its node. An optional start height (y0) lets it come in from elsewhere.
      const b = nodes[t], w = v * k, y1 = b.y + b.in + w / 2; b.in += w;
      const y0 = y0opt === undefined ? y1 : y0opt, xs = Math.min(left, b.x), mx = (xs + b.x) / 2;
      const c0 = color(0), c1 = color(b.ci / (nC - 1));
      const g = el('linearGradient', { id: `lg${i}`, gradientUnits: 'userSpaceOnUse', x1: 0, x2: b.x, y1: 0, y2: 0 }, defs);
      el('stop', { offset: 0, 'stop-color': rgb(c0), 'stop-opacity': 0 }, g);
      el('stop', { offset: xs / b.x, 'stop-color': rgb(c0), 'stop-opacity': 1 }, g);
      el('stop', { offset: 1, 'stop-color': rgb(c1), 'stop-opacity': 1 }, g);
      const d = xs < b.x ? `M0 ${y0}L${xs} ${y0}C${mx} ${y0} ${mx} ${y1} ${b.x} ${y1}` : `M0 ${y1}L${b.x} ${y1}`;
      el('path', { d, fill: 'none', stroke: `url(#lg${i})`, 'stroke-width': w, opacity: style === 'glow' ? 0.35 : 0.5 }, svg);
      if (style === 'glow') el('path', { d, fill: 'none', stroke: `url(#lg${i})`, 'stroke-width': 1.2, opacity: 0.9 }, svg);
      // The note sits on the ribbon's bottom half, just left of where it first connects.
      if (note) txt(svg, xs - 10, y0 + w / 4 + 3, note, { fill: faint, 'font-family': 'JetBrains', 'font-size': 9, 'letter-spacing': 1, 'text-anchor': 'end' });
      return;
    }
    const a = nodes[s], b = nodes[t], w = v * k;
    const y0 = a.y + a.out + w / 2, y1 = b.y + b.in + w / 2; a.out += w; b.in += w;
    const x0 = a.x + nodeW, x1 = b.x, mx = (x0 + x1) / 2;
    // With `highlight` (link indices), those links are in the accent and the rest are muted.
    const on = highlight && highlight.includes(i);
    const c0 = highlight ? (on ? accent : [236, 229, 214]) : color(a.ci / (nC - 1));
    const c1 = highlight ? (on ? accent : [236, 229, 214]) : color(b.ci / (nC - 1));
    const g = el('linearGradient', { id: `lg${i}`, gradientUnits: 'userSpaceOnUse', x1: x0, x2: x1, y1: 0, y2: 0 }, defs);
    el('stop', { offset: 0, 'stop-color': rgb(c0) }, g); el('stop', { offset: 1, 'stop-color': rgb(c1) }, g);
    if (style === 'line') {
      const n = Math.max(2, Math.round(w / 3));
      for (let q = 0; q < n; q++) {
        const o = -w / 2 + (w * (q + 0.5)) / n;
        el('path', { d: `M${x0} ${y0 + o}C${mx} ${y0 + o} ${mx} ${y1 + o} ${x1} ${y1 + o}`, fill: 'none', stroke: `url(#lg${i})`, 'stroke-width': on ? 1 : 0.7, opacity: highlight && !on ? 0.28 : 0.85 }, svg);
      }
    } else {
      el('path', { d: `M${x0} ${y0}C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`, fill: 'none', stroke: `url(#lg${i})`, 'stroke-width': w, opacity: style === 'glow' ? 0.35 : 0.5 }, svg);
      if (style === 'glow') el('path', { d: `M${x0} ${y0}C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`, fill: 'none', stroke: `url(#lg${i})`, 'stroke-width': 1.2, opacity: 0.9 }, svg);
    }
  });
  for (const n of Object.values(nodes)) {
    const c = color(n.ci / (nC - 1));
    el('rect', { x: n.x, y: n.y, width: nodeW, height: Math.max(2, n.h), fill: style === 'line' ? 'none' : rgb(c), stroke: rgb(c), rx: 1 }, svg);
    const last = n.ci === nC - 1 && !stub, first = n.ci === 0;
    const lx = last ? n.x - 8 : n.x + nodeW + 8;
    const t = txt(svg, lx, n.y + n.h / 2 - 3, n.label, { fill: ink, 'font-family': 'Manrope', 'font-size': 13, 'text-anchor': last ? 'end' : 'start' });
    if (!first && !last) { t.setAttribute('x', n.x + nodeW / 2); t.setAttribute('text-anchor', 'middle'); t.setAttribute('y', n.y - 8); }
    if (!first && !last) continue;
    txt(svg, lx, n.y + n.h / 2 + 13, `${cols[n.ci].find((c) => c[0] === n.id)[2]} parts`, { fill: faint, 'font-family': 'JetBrains', 'font-size': 9, 'letter-spacing': 1, 'text-anchor': last ? 'end' : 'start' }).textContent = first ? 'INPUT' : 'OUTPUT';
  }
  if (stub) {
    // Trail each last-column node off to the right, fading out, with a note.
    const g = el('linearGradient', { id: 'stubfade', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    el('stop', { offset: 0, 'stop-color': rgb(color(1)), 'stop-opacity': 0.5 }, g); el('stop', { offset: 1, 'stop-color': rgb(color(1)), 'stop-opacity': 0 }, g);
    let mid = 0;
    for (const n of Object.values(nodes).filter((n) => n.ci === nC - 1)) {
      el('rect', { x: n.x + nodeW, y: n.y, width: right + 20, height: n.h, fill: 'url(#stubfade)' }, svg);
      el('line', { x1: n.x + nodeW, x2: width - 10, y1: n.y + n.h / 2, y2: n.y + n.h / 2, stroke: rgb(color(1)), 'stroke-dasharray': '3 5', opacity: 0.6 }, svg);
      mid = n.y + n.h / 2;
    }
    txt(svg, width - 10, mid - 12, stub, { fill: faint, 'font-family': 'JetBrains', 'font-size': 9, 'letter-spacing': 1, 'text-anchor': 'end' });
  }
}

/** Synthetic depth profile: |E| (or current) against depth, one series per topology. */
export function depthSeries(topology, n = 120) {
  const needles = TOPOLOGIES[topology](0.18, 0.6);
  const cs = charges(needles, 0.6);
  const xs = needles[0].x1 + 0.02;
  return Array.from({ length: n }, (_, i) => {
    const d = i / (n - 1), y = 0.18 + d * 0.82;
    const [ex, ey] = field(cs, xs, y * 0.6);
    const L = layerAt(y, 0.18);
    return [d, Math.log10(Math.hypot(ex, ey) * SIGMA[Math.max(0, L)] + 1e-3)];
  });
}

/** Line chart with optional numbered pins (the wind-dashboard style). */
export function lineChart(svg, series, { width = 600, height = 260, ink = '#ece5d6', faint = 'rgb(236 229 214 / 0.25)', xLabel = 'DEPTH', yLabel = '|E|, LOG', pins = [], bands = true, ghost = [] } = {}) {
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const m = { l: 44, r: 16, t: 18, b: 36 };
  const all = [...series, ...ghost].flatMap((s) => s.data.map((p) => p[1]));
  const lo = Math.min(...all), hi = Math.max(...all);
  const X = (x) => m.l + x * (width - m.l - m.r), Y = (y) => height - m.b - ((y - lo) / (hi - lo)) * (height - m.t - m.b);
  if (bands) LAYERS.forEach(([name, b], k) => {
    const a = k ? LAYERS[k - 1][1] : 0;
    if (k % 2) el('rect', { x: X(a), y: m.t, width: X(b) - X(a), height: height - m.t - m.b, fill: 'rgb(236 229 214 / 0.035)' }, svg);
  });
  for (let g = 0; g <= 4; g++) el('line', { x1: m.l, x2: width - m.r, y1: m.t + (g * (height - m.t - m.b)) / 4, y2: m.t + (g * (height - m.t - m.b)) / 4, stroke: faint, 'stroke-dasharray': '2 4' }, svg);
  el('line', { x1: m.l, x2: width - m.r, y1: height - m.b, y2: height - m.b, stroke: ink, 'stroke-opacity': 0.6 }, svg);
  for (const s of ghost) el('path', { d: 'M' + s.data.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L'), fill: 'none', stroke: s.color, 'stroke-width': 0.8, 'stroke-dasharray': '2 3', opacity: 0.6 }, svg);
  for (const s of series) el('path', { d: 'M' + s.data.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L'), fill: 'none', stroke: s.color, 'stroke-width': s.width || 1.6 }, svg);
  pins.forEach(([x, label], i) => {
    const s = series[0].data, p = s.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a));
    el('line', { x1: X(p[0]), x2: X(p[0]), y1: Y(p[1]), y2: height - m.b, stroke: series[0].color, 'stroke-dasharray': '2 3' }, svg);
    el('circle', { cx: X(p[0]), cy: Y(p[1]), r: 5, fill: '#141917', stroke: series[0].color, 'stroke-width': 1.5 }, svg);
    el('circle', { cx: X(p[0]), cy: height - m.b, r: 2, fill: series[0].color }, svg);
    txt(svg, X(p[0]), Y(p[1]) - 10, i + 1, { fill: ink, 'font-family': 'JetBrains', 'font-size': 10, 'text-anchor': 'middle' });
    txt(svg, X(p[0]), height - m.b + 16, label, { fill: series[0].color, 'font-family': 'JetBrains', 'font-size': 9, 'letter-spacing': 1, 'text-anchor': 'middle' });
  });
  txt(svg, width - m.r, height - 6, xLabel, { fill: ink, 'fill-opacity': 0.5, 'font-family': 'JetBrains', 'font-size': 9, 'letter-spacing': 1.5, 'text-anchor': 'end' });
  const t = txt(svg, 12, m.t, yLabel, { fill: ink, 'fill-opacity': 0.5, 'font-family': 'JetBrains', 'font-size': 9, 'letter-spacing': 1.5, transform: `rotate(-90 12 ${m.t})`, 'text-anchor': 'end' });
  return { X, Y };
}

/** Semicircular frequency sweep (the tide-chart style): one ring per layer, radius = frequency. */
export function radialSweep(svg, { width = 900, height = 470, ink = '#ece5d6', color = (t) => EMBER(0.3 + t * 0.7) } = {}) {
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const cx = width / 2, cy = height - 30, R = Math.min(cx - 20, height - 50);
  const r0 = R * 0.18;
  for (let g = 0; g <= 6; g++) {
    const r = r0 + ((R - r0) * g) / 6;
    el('path', { d: `M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}`, fill: 'none', stroke: ink, 'stroke-opacity': 0.12 }, svg);
    txt(svg, cx + r - 2, cy + 16, ['10 kHz', '100 kHz', '1 MHz', '10 MHz', '100 MHz', '1 GHz', '10 GHz'][g], { fill: ink, 'fill-opacity': 0.45, 'font-family': 'JetBrains', 'font-size': 8, 'text-anchor': 'middle' });
  }
  LAYERS.forEach(([name], k) => {
    const a0 = Math.PI - (k / LAYERS.length) * Math.PI, a1 = Math.PI - ((k + 1) / LAYERS.length) * Math.PI;
    el('line', { x1: cx + r0 * Math.cos(a0), y1: cy - r0 * Math.sin(a0), x2: cx + (R + 6) * Math.cos(a0), y2: cy - (R + 6) * Math.sin(a0), stroke: ink, 'stroke-opacity': 0.12 }, svg);
    const am = (a0 + a1) / 2;
    txt(svg, cx + (R + 18) * Math.cos(am), cy - (R + 18) * Math.sin(am) + 3, name.toUpperCase(), { fill: ink, 'fill-opacity': 0.7, 'font-family': 'JetBrains', 'font-size': 8.5, 'letter-spacing': 1, 'text-anchor': 'middle' });
    // Absorbed share vs frequency: a petal whose outline is the share at each radius.
    const pts = [];
    for (let s = 0; s <= 40; s++) {
      const f = s / 40, r = r0 + (R - r0) * f;
      const share = 0.25 + 0.7 * Math.abs(Math.sin(1.3 * k + f * (2 + (k % 3)) + 0.4)) * (0.5 + 0.5 * f);
      const half = ((a0 - a1) / 2) * share;
      pts.push([r, am, half]);
    }
    const left = pts.map(([r, a, h]) => [cx + r * Math.cos(a + h), cy - r * Math.sin(a + h)]);
    const right = pts.map(([r, a, h]) => [cx + r * Math.cos(a - h), cy - r * Math.sin(a - h)]).reverse();
    const c = color(k / (LAYERS.length - 1));
    el('path', { d: 'M' + [...left, ...right].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z', fill: rgb(c, 0.35), stroke: rgb(c, 0.9), 'stroke-width': 0.8 }, svg);
  });
  el('circle', { cx, cy, r: r0 - 8, fill: 'none', stroke: ink, 'stroke-opacity': 0.3 }, svg);
  txt(svg, cx, cy - 12, 'SHARE OF', { fill: ink, 'fill-opacity': 0.6, 'font-family': 'JetBrains', 'font-size': 8, 'text-anchor': 'middle', 'letter-spacing': 1 });
  txt(svg, cx, cy - 1, 'POWER', { fill: ink, 'fill-opacity': 0.6, 'font-family': 'JetBrains', 'font-size': 8, 'text-anchor': 'middle', 'letter-spacing': 1 });
}
