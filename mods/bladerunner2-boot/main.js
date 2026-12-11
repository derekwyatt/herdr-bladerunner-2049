// Blade Runner 2 wake-up sequence: a full-window dialog the header opens once per app run.
// Three stages drawn from 2049, 7 seconds in all:
//   1 HAZE      0.0–1.8 s  the Las Vegas orange: HERDR in wide thin capitals, the year below
//   2 BASELINE  1.8–4.8 s  the LAPD baseline test on a washed-out green tube: an organic
//                          scan (concentric rings breathing) while call and response type in
//   3 DENABASE  4.8–7.0 s  DNA rows reading past, a record match, WITHIN BASELINE stamped
// Then it closes itself. A click or Esc skips it. The stage changes are one-shot timers;
// the typing, rings, scan and DNA are native animations.

import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, closeOverlay, spaces, agents } from "herdr";

const C = { haze: "#ff8a2a", hazeHi: "#ffb15c", hazeDim: "#a85a1e", dusk: "#1a0b03", night: "#050302", bone: "#efe9dd",
  crt: "#8fe3c4", crtDim: "#4f9a80", crtFaint: "#1d3a30", crtBg: "#06110d" };
const HEAD = "Barlow";
const MONO = "Share Tech Mono";
const STAGES = [1800, 4800, 7000];
const spread = (s) => [...String(s)].map((ch) => (ch === " " ? "  " : ch)).join(" ");
const two = (n) => String(n).padStart(2, "0");

// A line that types in after `wait` ms, a letter every 45 ms, then holds.
function typed(text, wait) {
  const out = Array.from({ length: Math.round(wait / 45) }, () => "");
  for (let i = 1; i <= text.length; i++) out.push(text.slice(0, i));
  for (let i = 0; i < 120; i++) out.push(text);
  return out;
}
function dnaRow(seed, n) {
  let h = seed * 2654435761 >>> 0, s = "";
  for (let i = 0; i < n; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; s += "GATC"[h & 3]; }
  return s;
}
const reading = (seq, w) => Array.from({ length: seq.length - w }, (_, i) => seq.slice(i, i + w).split("").join(" "));

export default class BladeRunner2Boot extends View {
  init(_props, cx) {
    this.stage = 0;
    STAGES.forEach((ms, i) => cx.timer.after(ms, (cx) => {
      if (i === STAGES.length - 1) return this.close();
      this.stage = i + 1;
      cx.notify();
    }));
    this.handle = cx.focus_handle();
    cx.timer.after(30, () => this.handle.focus());
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    closeOverlay(props().overlay);
  }

  haze() {
    return v_flex().size_full().items_center().justify_center().gap(14)
      .bg(C.dusk)
      .child(div().font_family(HEAD).font_weight(300).text_size(54).text_color(C.hazeHi)
        .loop("opacity", { from: 0.25, to: 1, period: 3600, easing: "ease-out" }).child(spread("HERDR")))
      .child(div().w(280).h(0).border_t(1).border_color(C.hazeDim))
      .child(div().font_family(HEAD).font_weight(300).text_size(20).text_color(C.haze).child(spread(`LOS ANGELES  ${new Date().getFullYear()}`)));
  }

  baseline() {
    const ring = (r, period) => div().absolute().left(150 - r).top(150 - r).w(r * 2).h(r * 2).rounded(r).border(1)
      .border_color(C.crt).loop("opacity", { from: 0.12, to: 0.85, period });
    return h_flex().size_full().items_center().justify_center().gap(64).bg(C.crtBg)
      .child(div().relative().w(300).h(300).flex_none().overflow_hidden()
        .child(ring(140, 2300)).child(ring(118, 1900)).child(ring(96, 2700)).child(ring(74, 1700))
        .child(ring(52, 2100)).child(ring(30, 1500)).child(ring(12, 1300))
        .child(div().absolute().left(0).w(300).h(1).bg(C.crt).loop("top", { from: 0, to: 300, period: 1600, easing: "linear" })))
      .child(v_flex().w(440).gap(14).font_family(MONO).text_size(20)
        .child(div().text_size(12).text_color(C.crtDim).child("LAPD · BASELINE TEST · K-SCAN"))
        .child(div().h(0).border_t(1).border_color(C.crtFaint))
        .child(div().h(28).text_color(C.crt).frames(typed("CELLS.", 150), 45))
        .child(div().h(28).text_color(C.crtDim).frames(typed("INTERLINKED.", 750), 45))
        .child(div().h(28).text_color(C.crt).frames(typed("WITHIN CELLS INTERLINKED.", 1450), 45))
        .child(div().h(28).text_color(C.crtDim).frames(typed("INTERLINKED.", 2350), 45)));
  }

  denabase() {
    const sp = spaces().length, ag = agents().length;
    return v_flex().size_full().px(64).py(56).gap(4).bg(C.night)
      .child(h_flex().justify_between().items_baseline()
        .child(div().font_family(HEAD).font_weight(600).text_size(18).text_color(C.haze).child("DENABASE"))
        .child(div().font_family(MONO).text_size(12).text_color(C.hazeDim).child("RECORD SEARCH")))
      .child(div().mb(20).h(0).border_t(1).border_color(C.hazeDim))
      .children(Array.from({ length: 9 }, (_, i) => div().overflow_hidden().whitespace_nowrap().font_family(MONO).text_size(15)
        .text_color(i === 4 ? C.hazeHi : C.hazeDim).opacity(i === 4 ? 1 : 0.35 + (i % 3) * 0.15)
        .frames(reading(dnaRow(i + 7, 240), 60), 40 + i * 9)))
      .child(div().flex_1())
      .child(h_flex().justify_between().items_end()
        .child(v_flex().gap(4).font_family(MONO).text_size(14).text_color(C.hazeDim)
          .child(`RECORD MATCH · ${two(sp)} DISTRICT${sp === 1 ? "" : "S"} · ${two(ag)} UNIT${ag === 1 ? "" : "S"}`)
          .child(div().loop("opacity", { from: 0.2, to: 1, period: 700 }).child("▸ OPENING LAYOUT BLADE RUNNER 2049")))
        .child(div().px(16).py(6).border(2).border_color(C.crt).font_family(HEAD).font_weight(600).text_size(22).text_color(C.crt)
          .child(spread("WITHIN BASELINE"))));
  }

  render() {
    const screen = [() => this.haze(), () => this.baseline(), () => this.denabase()][this.stage]();
    return div().id("bladerunner2-boot").size_full().bg(C.night).cursor_pointer()
      .track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") this.close(); })
      .on_click(() => this.close())
      .child(screen);
  }
}
