// Blade Runner 2 agents for the `bladerunner2` layout: the LAPD baseline monitor, the stratum
// of 2049's technology that is chunky, washed-out green and burnt in, on an old CRT.
//   LAPD · BASELINE MONITOR                         ● SCAN
//   CL6-3.7  HERDR-CONFIG / CLAUDE CODE
//            ▃▄▆▇▆▄▃▂▁▂▃▅  WITHIN BASELINE              (working: the bars run)
//   PI2-8.1  NOTES / PI
//            ──────────── OFF BASELINE                 (blocked: hot, pulsing)
//   UNITS 04 · INTERLINKED 01 · OFF BASELINE 01
// Each agent gets a serial in the manner of KD6-3.7, read from its terminal's address.
// Words: working WITHIN BASELINE, blocked OFF BASELINE, done INTERLINKED, idle DORMANT.
// Order: off baseline first, then working, interlinked, dormant. Click: focus its pane.
// Scanlines and a slow roll with a phosphor trail sit behind the rows (behind, so they never
// take a click).

import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, run, setAgentOrder, shared } from "herdr";

const C = { crt: "#8fe3c4", dim: "#4f9a80", faint: "#1d3a30", line: "#0b1c16", bg: "#06110d", hot: "#ff6a4a",
  hotBg: "#2a0d08", glow: "#123026" };
const HEAD = "Barlow";
const MONO = "Share Tech Mono";
const PULSE = { from: 0.35, to: 1, period: 1000 };
const WORD = { working: "WITHIN BASELINE", blocked: "OFF BASELINE", done: "INTERLINKED", idle: "DORMANT" };
const RANK = { blocked: 0, working: 1, done: 2, idle: 3 };
// Local addition: idle agents on an outdated Claude Code (claude-restart's list), the ones its
// restart takes next, carry a RETIRE tag in place of their status word (they're all idle, so
// the word says nothing more): filled, bold and square-cornered, to read at a glance.
const RETIRE = "#ffb347";
const retirePill = () => h_flex().flex_none().h(16).px(7).rounded(2).bg(RETIRE).items_center().justify_center()
  .child(div().font_family(HEAD).font_weight(700).text_size(11).line_height(1).text_color(C.bg).child("RETIRE"));
const two = (n) => String(n).padStart(2, "0");

const hash = (s) => {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
};
// "CL6-3.7": the program's first letters, then three digits from the address.
const serial = (a) => {
  const h = hash(a.address);
  const tag = (a.program?.key ?? a.app ?? "XX").replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase().padEnd(2, "X");
  return `${tag}${h % 10}-${(h >>> 4) % 10}.${(h >>> 8) % 10}`;
};

// Random motion. Each element draws its numbers once and keeps them (a loop whose numbers
// changed on every redraw would restart), drawing again only when its key changes: a unit's
// key includes its status, so every new spell of work gets a new trace.
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.round(rnd(a, b));
const drawn = new Map();
const draw = (key, make) => {
  if (!drawn.has(key)) { if (drawn.size > 400) drawn.clear(); drawn.set(key, make()); }
  return drawn.get(key);
};
const pulse = (key, min = 700, max = 1400) => draw(`pulse:${key}`, () => ({ ...PULSE, period: rint(min, max) }));
// The roll: a beam scrolling up the tube, over and over, each scanline flaring as it passes and
// then fading where it is, like phosphor. The light is drawn behind a fixed mask of dark gaps, so
// it only ever shows through the scanlines: the lines never move, only their brightness does.
// (For a beam at constant speed, a glow fading behind it, seen through fixed lines, is exactly each
// line decaying on its own.) A beam rides a native loop ("top"), which moves smoothly but always
// comes back the way it went. So there are two beams on mirrored loops, half a cycle apart, and a
// .frames list shows each only while it rises (a frame's text sets the beam's width: a long run of
// zeros or nothing). As one leaves the top, the other is already coming up from the bottom, and
// neither is seen going down. Loops and frames run on one clock, and the swaps happen while both
// beams are out of sight beyond the panel, so a frame early or late never shows.
// Loop values are window pixels (Herdr's zoom doesn't apply), so the zoom and the panel's height
// are measured; the scanlines are laid out on whole window pixels too (1 lit, 1 dark), so they
// stay crisp, each with a slight brightness of its own.
const ROLL_STEP = 50; // ms per frame of the swap list
const ROLL_PERIOD = Math.round(rint(22000, 38000) / ROLL_STEP) * ROLL_STEP; // each beam's loop; a sweep is half
const EDGE = 2, TRAIL = 150, STRIP = 3; // logical px: the beam's line, then its fade
const ROLL_SPAN = TRAIL + EDGE;
const ROLL_MARGIN = 20; // window px beyond each end: out of sight when the beams swap (~0.5 s at the slowest)
const INK = "#00000000";
const ahex = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, "0");
const HEAD_ALPHA = 0.2; // the fade's start, just behind the beam
const EDGE_ALPHA = 0.42; // the beam's own line
// Scanlines, in window px: a lit row, then a dark gap, every 2 px (the finest the screen draws).
// The gap lets a little of the glow through (phosphor bleed); each row has its own slight dimming.
const ROW_LIT = 1, ROW_GAP = 1, ROW_PITCH = ROW_LIT + ROW_GAP;
const GAP_ALPHA = 0.8;
const ROW_DIM = Array.from({ length: 1600 }, () => Math.random() * 0.12);
const TRAIL_STRIPS = Array.from({ length: TRAIL / STRIP }, (_, i) => ahex(C.crt, HEAD_ALPHA * Math.exp((-3 * (i + 0.5) * STRIP) / TRAIL)));
// Which beam shows: the first while its loop rises (the first half), the second in the second half.
const ROLL_SWAP = (() => {
  const n = ROLL_PERIOD / ROLL_STEP, on = "0".repeat(40);
  return { first: Array.from({ length: n }, (_, f) => (f < n / 2 ? on : "")), second: Array.from({ length: n }, (_, f) => (f < n / 2 ? "" : on)) };
})();

// The trace: 16 bars, each rising and falling natively at its own random pace and height, so
// together they read as a live signal that never lines up the same way twice. Flat (2 px) when
// the agent isn't working.
const bars = (key) => draw(`bars:${key}`, () => Array.from({ length: 16 }, () => ({
  from: rint(1, 3), to: rint(4, 16), period: rint(360, 1150), easing: Math.random() < 0.3 ? "linear" : "ease-in-out",
})));
const trace = (key, live, color) => h_flex().w(118).h(16).flex_none().gap(3).items_end()
  .children(live
    ? bars(key).map((b) => div().w(4).flex_none().bg(color).loop("height", b))
    : Array.from({ length: 16 }, () => div().w(4).h(2).flex_none().bg(color)));

export default class BladeRunner2Agents extends View {
  // The two beams' loops, in window px, from the measured zoom and panel height (defaults until
  // then). Top: the beam and its fade (below it) just out of sight above; bottom: just below.
  rollLoops() {
    const zoom = this.zoom ?? 1, height = this.height ?? 1100;
    if (this.rollFor !== `${zoom}:${height}`) {
      this.rollFor = `${zoom}:${height}`;
      const top = -(ROLL_SPAN * zoom + ROLL_MARGIN), bottom = height + ROLL_MARGIN;
      this.rollSpecs = [
        { from: bottom, to: top, period: ROLL_PERIOD, easing: "linear" }, // rises in the first half
        { from: top, to: bottom, period: ROLL_PERIOD, easing: "linear" }, // rises in the second half
      ];
    }
    return this.rollSpecs;
  }

  // The beams: each its bright line with the fade below it, shown only while it rises.
  roll() {
    const strip = (c) => div().w_full().h(STRIP).flex_none().bg(c);
    const edge = () => div().w_full().h(EDGE).flex_none().bg(ahex(C.crt, EDGE_ALPHA));
    const beam = (spec, list) => div().absolute().left(0).top(0).w_full().h(0).loop("top", spec)
      .child(div().absolute().left(0).top(-EDGE).h(ROLL_SPAN).overflow_hidden()
        .child(div().font_family(MONO).text_size(40).line_height(1).whitespace_nowrap().text_color(INK).frames(list, ROLL_STEP))
        .child(v_flex().absolute().top(0).left(0).size_full().children([edge(), ...TRAIL_STRIPS.map(strip)])));
    const [first, second] = this.rollLoops();
    return div().absolute().top(0).left(0).size_full()
      .child(beam(first, ROLL_SWAP.first))
      .child(beam(second, ROLL_SWAP.second));
  }

  // The scanline mask, in front of the glow: per window-px row pitch, a lit row (dimmed a little,
  // its own amount) and an opaque dark gap. Logical sizes are the window sizes over the zoom.
  scanlines() {
    const zoom = this.zoom ?? 1, rows = Math.ceil((this.height ?? 1100) / ROW_PITCH) + 1;
    return v_flex().absolute().top(0).left(0).w_full()
      .children(Array.from({ length: rows }, (_, i) => [
        div().w_full().h(ROW_LIT / zoom).flex_none().bg(ahex(C.bg, ROW_DIM[i % ROW_DIM.length])),
        div().w_full().h(ROW_GAP / zoom).flex_none().bg(ahex(C.bg, GAP_ALPHA)),
      ]).flat());
  }

  row(a) {
    const st = a.status;
    const retire = st === "idle" && Boolean(this.outdated?.has(a.address));
    const hot = st === "blocked";
    const ink = hot ? C.hot : a.focused ? C.crt : st === "idle" ? C.dim : C.crt;
    const name = [a.space_name, a.pane_name ?? a.program?.name ?? a.tab_name].filter(Boolean).join(" / ").toUpperCase();
    return v_flex().id(`unit-${a.address}`).px(12).py(6).gap(2).cursor_pointer()
      .bg(hot ? C.hotBg : a.focused ? C.glow : C.bg).border_l(2).border_color(hot ? C.hot : a.focused ? C.crt : C.bg)
      .hover((s) => s.bg(hot ? C.hotBg : C.glow))
      .when(hot, (el) => el.loop("opacity", pulse(a.address)))
      .on_click(() => run("pane.focus", { pane: a.pane }))
      .child(h_flex().gap(10).items_center()
        .child(div().w(52).flex_none().font_family(MONO).text_size(12).text_color(hot ? C.hot : C.dim).child(serial(a)))
        .child(div().flex_1().min_w(0).truncate().font_family(HEAD).text_size(13).text_color(ink).child(name)))
      .child(h_flex().gap(10).items_center().pl(62)
        .child(trace(`${a.address}:${st}`, st === "working", st === "working" ? C.crt : hot ? C.hot : C.faint))
        .child(retire ? retirePill() : div().flex_1().min_w(0).truncate().text_size(10).text_color(hot ? C.hot : st === "idle" ? C.dim : C.crt).child(WORD[st] ?? "")));
  }

  render() {
    const list = [...agents()].sort((x, y) => (RANK[x.status] ?? 9) - (RANK[y.status] ?? 9));
    setAgentOrder(list.map((a) => a.address));
    this.outdated = new Set(shared("claude-restart.outdated") ?? []);
    const count = (s) => list.filter((a) => a.status === s).length;
    const off = count("blocked");
    return div().id("lapd-screen").size_full().relative().overflow_hidden().bg(C.line)
      .on_size_change((size, cx) => { if (Math.round(size.height) !== this.height) { this.height = Math.round(size.height); cx.notify(); } })
      // The zoom, for the roll's travel: a 100 px probe's measured width.
      .child(div().id("lapd-zoom").absolute().top(0).left(0).w(100).h(1).opacity(0)
        .on_size_change((size, cx) => { const z = size.width / 100; if (z > 0 && z !== this.zoom) { this.zoom = z; cx.notify(); } }))
      // Behind the rows: the beam's glow, then the scanline mask over it (the panel's own colour,
      // C.line, is the lit rows' resting glow).
      .child(this.roll())
      .child(this.scanlines())
      .child(v_flex().absolute().top(0).left(0).size_full().py(10).gap(8)
        .child(h_flex().flex_none().px(12).items_center().gap(8)
          .child(div().font_family(HEAD).font_weight(600).text_size(13).text_color(C.crt).child("LAPD"))
          .child(div().flex_1().text_size(10).text_color(C.dim).child("BASELINE MONITOR"))
          .child(div().w(7).h(7).rounded(4).bg(off ? C.hot : C.crt).loop("opacity", draw(`scan:${off > 0}`, () => ({ from: rnd(0.1, 0.3), to: 1, period: off ? rint(450, 750) : rint(1400, 2400) }))))
          .child(div().font_family(MONO).text_size(11).text_color(C.dim).child("SCAN")))
        .child(div().flex_none().mx(12).h(0).border_t(1).border_color(C.faint))
        .child(v_flex().id("units").flex_1().min_h(0).gap(2).overflow_y_scrollbar()
          .children(list.map((a) => this.row(a)))
          .when(!list.length, (el) => el.child(div().px(12).py(8).text_size(11).text_color(C.dim).child("NO UNITS IN RANGE"))))
        .child(div().flex_none().mx(12).h(0).border_t(1).border_color(C.faint))
        .child(h_flex().flex_none().px(12).gap(10).font_family(MONO).text_size(11).text_color(C.dim)
          .child(`UNITS ${two(list.length)}`)
          .child(`INTERLINKED ${two(count("done"))}`)
          .child(div().text_color(off ? C.hot : C.dim).when(off > 0, (el) => el.loop("opacity", pulse("off"))).child(`OFF ${two(off)}`))));
  }
}
