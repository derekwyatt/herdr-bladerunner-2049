// Blade Runner 2 status bar for the `bladerunner2` layout: K's spinner dashboard, in the
// sodium orange of the Las Vegas haze.
//   SCAN ┊┊┊┊│┊┊┊┊  DISTRICTS 03 ▮▮▮▯▯▯▯▯  UNITS 04 ▮▮▮▮▯▯▯▯  ACTIVE 01  OFF BASELINE 00  MACHINES 02   CTRL+SHIFT+P   14:22
//                                                                                                                23.11.2026
// The scan tape's needle sweeps natively. OFF BASELINE turns red and pulses above zero.

import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, agents, machines, run, window, keys, shared, layoutOptions } from "herdr";
// Local: the palette is palette-nav (Herdr's palette with ctrl+n / ctrl+p), as ctrl+shift+p opens it.
// A press while it's open dismisses it (its heartbeat is fresh): don't open it again.
const openPalette = () => {
  // The layout's "palette" option: Herdr's own palette unless palette-nav is chosen.
  if (layoutOptions().palette !== "palette-nav") { run("app.palette"); return; }
  const alive = shared("palette-nav.alive");
  if (alive && Date.now() - alive.at < 700) run("overlay.close", { id: alive.overlay });
  else run("mod.open", { name: "palette-nav" });
};


const C = { haze: "#ff8a2a", hazeHi: "#ffb15c", hazeDim: "#a85a1e", faint: "#4a2810", bone: "#efe9dd", red: "#ff4a3a" };
const HEAD = "Barlow";
const MONO = "Share Tech Mono";
const PULSE = { from: 0.3, to: 1, period: 1000 };
const rnd = (a, b) => a + Math.random() * (b - a);
// The scan needle and its burn-in. A Herdr loop plays its way back as its way out reversed, so
// nothing built from loops can tell which way the needle is going, and a trail has to know.
// Native .frames can: they show a list of texts in turn, every view on one clock, and a text's
// length is its width. So each piece here is a row: an invisible run of tiny zeros (a spacer)
// whose length, frame by frame, places what follows it. The needle is a solid bar with a faint
// glow either side. The trail is a chain of spans, each a run of zeros (invisible ink) on a
// translucent background, as wide as the stretch the needle swept in one frame: span k covers
// where the needle was k to k+1 frames ago. Each span is more transparent than the last, so the
// trail fades evenly, stays behind the needle whichever way it goes, and the tick marks dissolve
// through it. Motion is a sine ease, there and back once per PERIOD ms (random per load).
// A run of zeros renders in whole device pixels, rounded up, so the spans can only meet exactly
// if every width is chosen in device pixels: a table measured once (hidden probes, 1..PROBES
// zeros) says how many zeros make each width. Everything inside the tape is in device pixels.
const STEP = 33; // ms per frame, about 30 fps
const PERIOD = Math.round(rnd(7000, 10000) / STEP) * STEP;
const TAPE_W = 120; // logical px, fixed (flex_none)
const TRAIL = Array.from({ length: 26 }, (_, k) => 0.5 * Math.pow(0.88, k)); // alpha per span
const GLOW = 0.35; // alpha of the needle's 1 px side glow
const SPACER = { font: "Share Tech Mono", size: 2 }; // a zero is about 1 device px
const PROBES = 160; // longest probe, in zeros (enough for the tape at any likely zoom)
const INK = "#00000000"; // invisible text
const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, "0");
const zeros = (() => { const memo = []; return (n) => (memo[n] ??= "0".repeat(n)); })();
// From measured widths (widths[n] = device px of n zeros), zeros for each width 0..max.
function zerosFor(widths) {
  const best = [0];
  for (let n = 1; n < widths.length; n++) if (best[widths[n]] === undefined) best[widths[n]] = n;
  for (let w = 1; w < best.length; w++) best[w] ??= best[w - 1]; // a width no run makes: the next one down
  return (w) => best[Math.max(0, Math.min(w, best.length - 1))];
}
// The frame lists for a tape `tape` device px wide.
function scanLists(tape, count) {
  const n = PERIOD / STEP, bar = Math.max(1, Math.round((2 * tape) / TAPE_W)), travel = tape - bar;
  const left = Array.from({ length: n }, (_, f) => Math.round((travel * (1 - Math.cos((2 * Math.PI * f) / n))) / 2));
  const ago = (f, k) => left[(((f - k) % n) + n) % n];
  const half = bar / 2;
  const frames = (fn) => Array.from({ length: n }, (_, f) => zeros(count(fn(f))));
  return {
    bar: count(bar), glow: count(1),
    needle: frames((f) => Math.max(0, ago(f, 0) - 1)), // the row starts at the left glow
    glowLeft: frames((f) => (ago(f, 0) > 0 ? 1 : 0)),
    spans: TRAIL.map((_, k) => {
      const a = (f) => Math.round(ago(f, k) + half), b = (f) => Math.round(ago(f, k + 1) + half);
      return { start: frames((f) => Math.min(a(f), b(f))), width: frames((f) => Math.abs(a(f) - b(f))) };
    }),
  };
}
const two = (n) => String(n).padStart(2, "0");
const clock = () => { const d = new Date(); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
const today = () => { const d = new Date(); return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`; };

export default class BladeRunner2Status extends View {
  init(_props, cx) {
    this.time = clock();
    this.date = today();
    cx.timer.every(10000, (cx) => {
      const now = clock();
      if (now !== this.time) { this.time = now; this.date = today(); cx.notify(); }
    });
  }

  // The palette key as actually bound, not a hardcoded one.
  hint() {
    const mac = window()?.platform === "macos";
    const mod = { cmd: mac ? "⌘" : "Ctrl+", ctrl: mac ? "⌃" : "Ctrl+", shift: mac ? "⇧" : "Shift+", alt: mac ? "⌥" : "Alt+", option: mac ? "⌥" : "Alt+" };
    const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
    const parts = b && b.keys.endsWith("--") ? [...b.keys.slice(0, -2).split("-"), "-"] : b?.keys.split("-");
    return parts ? parts.map((p) => mod[p.toLowerCase()] ?? p.toUpperCase()).join("") : "COMMANDS";
  }

  // A scan tape: tick marks with the needle and its burn-in sweeping across them.
  // Measuring: the tape's device width and each probe's. Once all are in, build the lists (and stop
  // drawing the probes). A new tape width (zoom) measures again, with fresh probes.
  measured(cx) {
    if (!(this.tapeW > 0) || !this.widths || this.widths.filter((w) => w !== undefined).length < PROBES + 1) return;
    this.scan = scanLists(Math.round(this.tapeW), zerosFor(this.widths));
    this.scanFor = this.tapeW;
    cx.notify();
  }

  // A scan tape: tick marks, then the trail (faintest first) and the needle over them.
  tape() {
    const text = (s) => div().font_family(SPACER.font).text_size(SPACER.size).line_height(1).whitespace_nowrap().text_color(INK)
      .when(s !== undefined, (el) => el.child(s));
    const fill = (color) => text().h(22).flex_none().bg(color);
    const row = () => h_flex().absolute().top(0).left(0).h(22).items_start();
    const scan = this.scanFor === this.tapeW ? this.scan : null;
    const tapeW = this.tapeW ?? null;
    if (!scan && this.probing !== tapeW) { this.probing = tapeW; this.gen = (this.gen ?? 0) + 1; this.widths = [0]; }
    return h_flex().flex_none().gap(8).items_center()
      .child(div().text_size(10).text_color(C.hazeDim).child("SCAN"))
      .child(div().id("scan-tape").relative().w(TAPE_W).h(22).flex_none().overflow_hidden().border_b(1).border_color(C.faint)
        .on_size_change((size, cx) => { if (size.width !== this.tapeW) { this.tapeW = size.width; cx.notify(); } this.measured(cx); })
        .when(!scan, (el) => el.children(Array.from({ length: PROBES }, (_, i) => text(zeros(i + 1)).id(`scan-probe-${this.gen}-${i + 1}`)
          .absolute().top(0).left(0)
          .on_size_change((size, cx) => { this.widths[i + 1] = Math.round(size.width); this.measured(cx); }))))
        .child(h_flex().absolute().left(0).bottom(0).w_full().h(10).justify_between()
          .children(Array.from({ length: 21 }, (_, i) => div().w(1).h(i % 5 === 0 ? 10 : 5).bg(C.hazeDim))))
        .when(Boolean(scan), (el) => el
          .children(scan.spans.map(({ start, width }, k) => row()
            .child(text().frames(start, STEP))
            .child(fill(alpha(C.hazeHi, TRAIL[k])).frames(width, STEP))).reverse())
          .child(row()
            .child(text().frames(scan.needle, STEP))
            .child(fill(alpha(C.hazeHi, GLOW)).frames(scan.glowLeft, STEP))
            .child(fill(C.hazeHi).child(zeros(scan.bar)))
            .child(fill(alpha(C.hazeHi, GLOW)).child(zeros(scan.glow)))))
        .when(!scan, (el) => el.child(div().absolute().top(0).left(0).w(2).h(22).bg(C.hazeHi))));
  }

  readout(label, n, color, segments = 0, pulse = false) {
    return h_flex().flex_none().gap(8).items_end().text_color(color)
      .when(pulse, (el) => el.loop("opacity", this.pulse ??= { ...PULSE, period: Math.round(rnd(750, 1300)) }))
      .child(v_flex()
        .child(div().text_size(10).text_color(color === C.red ? C.red : C.hazeDim).child(label))
        .child(div().font_family(MONO).text_size(20).line_height(1).child(two(Math.min(n, 99)))))
      .when(segments > 0, (el) => el.child(h_flex().gap(2).pb(2)
        .children(Array.from({ length: segments }, (_, i) => div().w(5).h(12).bg(i < n ? color : C.faint)))));
  }

  render() {
    const list = agents();
    const off = list.filter((a) => a.status === "blocked").length;
    const active = list.filter((a) => a.status === "working").length;
    const machineCount = (machines() ?? []).filter((m) => !m.temporary).length || 1;
    return h_flex().size_full().gap(22).items_center().whitespace_nowrap().text_color(C.haze)
      .child(this.tape())
      .child(this.readout("DISTRICTS", spaces().length, C.haze, 8))
      .child(this.readout("UNITS", list.length, C.haze, 8))
      .child(this.readout("ACTIVE", active, C.hazeHi))
      .child(this.readout("OFF BASELINE", off, off ? C.red : C.haze, 0, off > 0))
      .child(this.readout("MACHINES", machineCount, C.hazeDim))
      .child(div().flex_1())
      .child(div().id("palette").h(22).px(4).flex_none().border_b(1).border_color(C.faint)
        .text_size(11).text_color(C.hazeDim).cursor_pointer().hover((s) => s.border_color(C.haze).text_color(C.hazeHi))
        .on_click(() => openPalette()).child(this.hint()))
      .child(v_flex().flex_none().items_end()
        .child(div().font_family(HEAD).font_weight(300).text_size(24).line_height(1).text_color(C.hazeHi).child(this.time))
        .child(div().font_family(MONO).text_size(10).text_color(C.hazeDim).child(this.date)));
  }
}
