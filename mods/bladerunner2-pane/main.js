// Blade Runner 2 pane header for the `bladerunner2` layout: an Esper readout from 1982,
// where Deckard steered a photograph by grid coordinates ("enhance 224 to 176").
//   ⌜ CLAUDE CODE ⌟  ~/dev/herdr-config   X 0224 · Y 0176  ────────  ◆ WORKING  [TRACK →] [ENHANCE] [✕]
// The coordinates are the pane's own, read from its id. Focused: bone title with haze
// brackets over a haze hairline; otherwise ash. Blocked: red, pulsing.
// Props from the app: { pane, terminal }. Click: focus the pane.

import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run, home, shared } from "herdr";

const C = { bone: "#efe9dd", ash: "#8f877b", soot: "#3a2a20", night: "#080504", haze: "#ff8a2a", hazeHi: "#ffb15c",
  hazeDim: "#a85a1e", faint: "#4a2810", red: "#ff4a3a" };
const HEAD = "Barlow";
const MONO = "Share Tech Mono";
const WORD = { working: "WORKING", blocked: "OFF BASELINE", done: "COMPLETE", idle: "IDLE" };
const PULSE = { from: 0.3, to: 1, period: 1000 };
const SEEK = ["◇", "◈", "◆", "◈"];
const rint = (a, b) => Math.round(a + Math.random() * (b - a));
// Random paces: each element draws its numbers once per key and keeps them (a loop whose
// numbers changed on every redraw would restart). Keys include the status, so each new
// spell of work or wait draws again.
const drawn = new Map();
const draw = (key, make) => {
  if (!drawn.has(key)) { if (drawn.size > 400) drawn.clear(); drawn.set(key, make()); }
  return drawn.get(key);
};
const pulse = (key) => draw(`pulse:${key}`, () => ({ ...PULSE, period: rint(700, 1400) }));
const four = (n) => String(n).padStart(4, "0");

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}
function grid(id) {
  let h = 2166136261;
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h >>>= 0;
  return `X ${four(h % 512)} · Y ${four((h >>> 9) % 512)}`;
}

export default class BladeRunner2Pane extends View {
  init() { this.width = 0; }

  render() {
    const p = panes().find((x) => x.pane === props()?.pane);
    if (!p) return div();
    // A name someone gave the pane (pane.rename) comes first, as in Herdr's own pane header.
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const st = p.status;
    const pane = p.pane;
    const lit = p.focused;
    const roomy = this.width === 0 || this.width > 560;
    // The buttons stay until the pane is very thin; the name and folder truncate first (2026-12-09).
    const keysFit = this.width === 0 || this.width > 300;
    // FULL: the fullscreen mod's toggle (F11), for this pane: focus it first, so a split tab zooms it.
    const full = Boolean((shared("fullscreen.state") ?? {})[shared("layout")]);
    const toggleFull = () => { run("pane.focus", { pane }); run("fullscreen.toggle"); };
    const key = (id, label, command, args) => div().id(id).h(20).px(6).flex_none().border(1).border_color(C.faint)
      .text_color(lit ? C.ash : C.soot).text_size(11).cursor_pointer().hover((s) => s.border_color(C.haze).text_color(C.bone))
      .on_click((_e, cx) => { cx.stop_propagation(); if (typeof command === "function") command(); else run(command, args); })
      .child(label);
    return h_flex().id(`pane-head-${pane}`).size_full().px(10).gap(12).items_center().bg(C.night)
      .border_b(1).border_color(lit ? C.haze : C.soot)
      .on_size_change((size, cx) => { if (Math.abs(size.width - this.width) > 1) { this.width = size.width; cx.notify(); } })
      .on_click(() => run("pane.focus", { pane }))
      .child(h_flex().flex_shrink(1).min_w(0).gap(6).items_center()
        .child(div().text_color(lit ? C.haze : C.soot).child("⌜"))
        .child(div().min_w(0).max_w(240).truncate().font_family(HEAD).font_weight(lit ? 400 : 300).text_size(14)
          .text_color(lit ? C.bone : C.ash).child(name.toUpperCase()))
        .child(div().text_color(lit ? C.haze : C.soot).child("⌟")))
      .child(div().flex_shrink(1).min_w(0).max_w(360).truncate().font_family(MONO).text_size(12)
        .text_color(lit ? C.hazeDim : C.soot).child(folder(p.cwd)))
      .when(roomy, (el) => el.child(div().flex_none().font_family(MONO).text_size(11).text_color(lit ? C.hazeDim : C.soot).child(grid(pane))))
      .child(div().flex_1().min_w(10).h(0).border_t(1).border_color(lit ? C.faint : C.soot))
      .when(Boolean(WORD[st]), (el) => el.child(h_flex().flex_none().gap(6).items_center().text_size(11)
        .text_color(st === "blocked" ? C.red : lit ? C.hazeHi : C.ash)
        .when(st === "blocked", (e) => e.loop("opacity", pulse(pane)))
        .when(st === "working", (e) => e.child(div().frames(SEEK, draw(`seek:${pane}`, () => rint(160, 300)))))
        .child(WORD[st])))
      .when(keysFit, (el) => el
        .child(key(`ph-s-${pane}`, "TRACK →", "pane.split", { pane, direction: "right" }))
        .child(key(`ph-f-${pane}`, full ? "EXIT FULL" : "FULL", toggleFull))
        .child(key(`ph-z-${pane}`, p.zoomed ? "PULL BACK" : "ENHANCE", "pane.zoom", { pane }))
        .child(key(`ph-x-${pane}`, "✕", "pane.close", { pane })));
  }
}
