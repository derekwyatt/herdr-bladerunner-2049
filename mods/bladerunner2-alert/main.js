// Blade Runner 2 alert for the `bladerunner2` layout: a hologram in the colours of 2049's
// giant Joi advertisement (magenta, violet, ice blue), floating over the work area only
// while an agent is blocked:
//   ◇  O F F   B A S E L I N E  ◇
//   HERDR-CONFIG / CLAUDE CODE              [ OPEN ]
//   A UNIT IS WAITING FOR YOU
// The panel shimmers and a scan line rolls down it, at a new random pace each time it appears. OPEN focuses that agent's pane.

import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, run } from "herdr";

const C = { magenta: "#ff5fd2", violet: "#9b6bff", ice: "#7fd8ff", deep: "#1a0626", bone: "#fff0fb", soft: "#f2b8e8" };
const HEAD = "Barlow";
// A magenta → violet → ice wash. Mods paint solid colours only, so it's 24 interpolated strips.
const mix = (a, b, t) => "#" + [0, 2, 4].map((i) => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - t) + parseInt(b.slice(1 + i, 3 + i), 16) * t)
  .toString(16).padStart(2, "0")).join("");
const WASH = Array.from({ length: 24 }, (_, i) => {
  const t = i / 23;
  return t < 0.6 ? mix("#ff5fd2", "#9b6bff", t / 0.6) : mix("#9b6bff", "#7fd8ff", (t - 0.6) / 0.4);
});
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.round(rnd(a, b));
// A new random look each time the alert appears: how deep and how fast the wash breathes,
// the scan line's speed and the title's flicker. Kept while it shows (a loop whose numbers
// changed on every redraw would restart).
const newLook = () => ({
  wash: { from: rnd(0.16, 0.26), to: rnd(0.36, 0.5), period: rint(1800, 3600) },
  scan: { from: 0, to: 118, period: rint(1600, 3400), easing: Math.random() < 0.5 ? "linear" : "ease-in-out" },
  title: { from: rnd(0.4, 0.65), to: 1, period: rint(800, 1600) },
});
const spread = (s) => [...String(s)].map((ch) => (ch === " " ? "  " : ch)).join(" ");

export default class BladeRunner2Alert extends View {
  render() {
    const blocked = agents().filter((a) => a.status === "blocked");
    if (!blocked.length) { this.look = null; return div(); }
    this.look ??= newLook();
    const look = this.look;
    const a = blocked[0];
    const n = blocked.length;
    const who = [a.space_name, a.pane_name ?? a.program?.name].filter(Boolean).join(" / ").toUpperCase();
    return div().relative().w(560).overflow_hidden().rounded(4).bg(C.deep)
      // The hologram: a magenta-to-violet wash that breathes, with an ice-blue scan line rolling down.
      .child(h_flex().absolute().top(0).left(0).size_full().loop("opacity", look.wash)
        .children(WASH.map((c) => div().flex_1().h_full().bg(c))))
      .child(div().absolute().left(0).w_full().h(2).bg(C.ice).opacity(0.6).loop("top", look.scan))
      .child(v_flex().relative().px(18).pt(10).pb(12).gap(8).border(1).border_color(C.magenta).rounded(4)
        .child(h_flex().gap(10).items_center().justify_center()
          .child(div().text_size(11).text_color(C.ice).child("◇"))
          .child(div().font_family(HEAD).font_weight(300).text_size(13).text_color(C.bone)
            .loop("opacity", look.title).child(spread("OFF BASELINE")))
          .child(div().text_size(11).text_color(C.ice).child("◇")))
        .child(h_flex().gap(14).items_center()
          .child(div().flex_1().min_w(0).truncate().font_family(HEAD).font_weight(400).text_size(20).text_color(C.bone).child(who))
          .child(div().id("alert-open").h(28).px(16).flex_none().border(1).border_color(C.bone).rounded(14)
            .text_size(13).text_color(C.bone).cursor_pointer().hover((s) => s.bg(C.magenta))
            .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
            .on_click(() => run("pane.focus", { pane: a.pane }))
            .child(h_flex().h_full().items_center().child(spread("OPEN")))))
        .child(div().text_size(11).text_color(C.soft)
          .child(n > 1 ? `${n} UNITS ARE WAITING · OPEN GOES TO THE FIRST` : "A UNIT IS WAITING FOR YOU")));
  }
}
