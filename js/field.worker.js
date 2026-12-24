// Works out the shape of the five bubble letters: a distance field for the
// outline and an inflated height for the surface. Runs off the main thread.
const HW = 0.205, PAD = 0.6, RES = 100, BLEND = 0.07, R = 0.37;
const seg = (ax, ay, bx, by) => (x, y) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
const arc = (cx, cy, r, from, to) => {
  const a0 = from * Math.PI / 180, a1 = to * Math.PI / 180;
  const ends = [[cx + r * Math.cos(a0), cy + r * Math.sin(a0)], [cx + r * Math.cos(a1), cy + r * Math.sin(a1)]];
  return (x, y) => {
    let a = Math.atan2(y - cy, x - cx);
    if (a < a0) a += Math.PI * 2;
    if (a <= a1) return Math.abs(Math.hypot(x - cx, y - cy) - r);
    return Math.min(Math.hypot(x - ends[0][0], y - ends[0][1]), Math.hypot(x - ends[1][0], y - ends[1][1]));
  };
};
const join = (...parts) => (x, y) => Math.min(...parts.map((p) => p(x, y)));
const GLYPHS = {
  f: { adv: 0.6, top: 1.4, strokes: [join(seg(0.2, 0, 0.2, 1.1), arc(0.5, 1.1, 0.3, 70, 180)), seg(0, 0.72, 0.5, 0.72)] },
  a: { adv: 2 * R, top: 2 * R, strokes: [arc(R, R, R, 0, 360), seg(2 * R, 0, 2 * R, 2 * R)] },
  r: { adv: R * 1.35, top: 2 * R, strokes: [seg(0, 0, 0, 2 * R), arc(R * 0.98, R * 1.02, R * 0.98, 62, 180)] },
  h: { adv: 2 * R, top: 1.42, strokes: [seg(0, 0, 0, 1.42), join(arc(R, R * 1.02, R, 0, 180), seg(2 * R, R * 1.02, 2 * R, 0))] },
  n: { adv: 2 * R, top: 2 * R, strokes: [seg(0, 0, 0, 2 * R), join(arc(R, R * 1.02, R, 0, 180), seg(2 * R, R * 1.02, 2 * R, 0))] }
};
const pause = () => new Promise((r) => setTimeout(r, 0));

async function build() {
  const names = Object.keys(GLYPHS), boxes = {};
  let W = 0, H = 0;
  for (const n of names) {
    const g = GLYPHS[n], w = Math.ceil((g.adv + 2 * PAD) * RES), h = Math.ceil((g.top + 2 * PAD) * RES);
    boxes[n] = { x: W, w, h, adv: g.adv };
    W += w; H = Math.max(H, h);
  }
  const out = new Float32Array(W * H * 4).fill(0);
  for (let i = 3; i < out.length; i += 4) out[i] = 1;
  let step = 0;
  for (const n of names) {
    const { x: ox, w, h } = boxes[n], strokes = GLYPHS[n].strokes;
    const sd = new Float32Array(w * h), p = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / RES - PAD, y = (j + 0.5) / RES - PAD;
      let d = 9;
      for (const s of strokes) {
        const e = s(x, y), k = Math.max(BLEND - Math.abs(d - e), 0) / BLEND;
        d = Math.min(d, e) - k * k * BLEND * 0.25;
      }
      sd[j * w + i] = d - HW;
      if (d < HW) p[j * w + i] = (HW * HW - d * d) * 0.5 * RES * RES;
    }
    for (let q = 0; q < 160; q++) for (let c = 0; c < 2; c++) for (let j = 1; j < h - 1; j++) {
      for (let i = 1 + ((j + c) & 1), o = j * w; i < w - 1; i += 2) {
        if (sd[o + i] < 0) p[o + i] += 1.86 * ((p[o + i - 1] + p[o + i + 1] + p[o + i - w] + p[o + i + w] + 1) * 0.25 - p[o + i]);
      }
    }
    const s = new Float32Array(p);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const o = j * w + i;
      s[o] = (p[o] * 4 + (p[o - 1] + p[o + 1] + p[o - w] + p[o + w]) * 2 + p[o - w - 1] + p[o - w + 1] + p[o + w - 1] + p[o + w + 1]) / 16;
    }
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const o = j * w + i, t = (j * W + ox + i) * 4;
      out[t] = s[o] / (RES * RES);
      out[t + 1] = (s[o + 1] - s[o - 1]) * 0.5 / RES;
      out[t + 2] = (s[o + w] - s[o - w]) * 0.5 / RES;
      out[t + 3] = sd[o];
    }
    postMessage({ progress: ++step / names.length });
    await pause();
  }
  postMessage({ done: true, data: out, W, H, boxes, PAD, RES, HW }, [out.buffer]);
}
build();
