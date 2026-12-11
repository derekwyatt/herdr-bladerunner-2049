// Blade Runner 2 spaces for the `bladerunner2` layout: the Denabase, the LAPD's mechanical
// archive of DNA cards that K searches (card files, rolodex and microfiche, per Territory Studio).
//   DENABASE · DISTRICT INDEX            03
//   ┌ N° 01 ┐
//   │ HERDR-CONFIG          WSL · main ✓ │   each space is an index card; the shown one is
//   │ G A T T C G A C T A G G C ...      │   pulled out of the drawer, lit up; its DNA
//   └────────────────────────────────────┘   strip is read from its name
// A working space's strip runs (a sequencer reading it); a blocked one's tab turns red and pulses.
// Click: show it. Right-click: the space menu.
// Drag any card, shown or not, to file it elsewhere: it lifts out and follows the pointer, the
// other cards slide aside, and a dashed slot shows where it lands. Near the drawer's top or bottom
// edge the drawer scrolls. A space stays among its own machine's spaces, as Herdr keeps them.

import { View, div } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import { spaces, run, openOverlay, settings } from "herdr";

// Local change: the same washed-out phosphor green as the baseline monitor (bladerunner2-agents),
// not the orange it had, which looked out of place beside it.
const C = { crt: "#8fe3c4", crtHi: "#c2f5e1", dim: "#4f9a80", faint: "#1d3a30", card: "#081410", cardOn: "#0f2a20",
  bone: "#e2f5ec", ash: "#7f998e", soot: "#26403a", red: "#ff4a3a", redBg: "#2a0806" };
const BASE = { G: "#c2f5e1", A: "#8fe3c4", T: "#a9c2b7", C: "#4f9a80" };
const HEAD = "Barlow";
const MONO = "Share Tech Mono";
const PULSE = { from: 0.35, to: 1, period: 1000 };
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
const LEN = 22;
const two = (n) => String(n).padStart(2, "0");

// Dragging. Event positions and measured sizes are window px; dividing by the zoom gives the px
// this script writes, which is what the scroll handle reports.
const GAP = 8; // between cards: the drawer's gap
const SLOP = 4; // how far a press moves before it is a drag rather than a click
const EDGE = 28; // this close to the drawer's top or bottom edge, a drag scrolls it
const SCROLL_EVERY = 140;
const FALLBACK_H = 84; // a card's height until it has been measured
const SLIDE = { duration: 160, easing: "ease-out" };
const zoom = () => Number(settings()?.zoom) || 1;
const machineOf = (s) => s?.machine ?? null;
// Local addition: a machine's short name for when names are tight, "voight-kampff" -> "VK"
// (initials of a name of two or more words; a one-word name stays as it is).
const shortMachine = (m) => {
  const words = String(m ?? "").split(/[-_\s.]+/).filter(Boolean);
  return words.length > 1 ? words.map((x) => x[0]).join("") : String(m ?? "");
};
const whereOf = (w, short) => [w.machine ? (short ? shortMachine(w.machine) : w.machine).toUpperCase() : "LOCAL", w.branch]
  .filter(Boolean).join(" · ");
const WHERE_MAX = 140; // the machine tag's widest, script px
const MARK_W = 12; // a status mark's width, script px (about; it's one glyph)
const NAME_WEIGHT = (on) => (on ? 400 : 300);

// A space's DNA: the same letters every time for the same name.
function dna(name, n) {
  let h = 2166136261;
  for (const ch of String(name)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let out = "";
  for (let i = 0; i < n; i++) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; out += "GATC"[h & 3]; }
  return out;
}
// The strip as a sequencer reads it: the sequence slides one base per frame.
const reading = (seq) => Array.from({ length: seq.length }, (_, i) => (seq.slice(i) + seq.slice(0, i)).slice(0, LEN).split("").join(" "));

export default class BladeRunner2Spaces extends View {
  init() {
    this.scroll = ScrollHandle.new();
    this.heights = new Map(); // space id -> its card's height, script px
    // While a card is pressed: { id, grab, startY, live, localY, to, ghostTop }. `grab` is where on
    // the card it was picked up; `live` once it has moved past SLOP; `localY` the pointer in the
    // drawer's box; `to` where it would land, in the order without it; `ghostTop` in the content.
    this.drag = null;
    // After a drop, until Herdr's order shows it: { id, to }. The drawer shows that order meanwhile.
    this.pending = null;
    this.scrollTask = null;
    // Local addition: measured widths (window px), for shortening the machine tag. Per space: its
    // name as written, its full tag, and the name row it sits in.
    this.nameW = new Map();
    this.whereW = new Map();
    this.rowW = new Map();
  }

  // Record a measured width; redraw only when it changed.
  measure(map, id, width, cx) {
    const wpx = Math.round(width * 2) / 2;
    if (map.get(id) !== wpx) { map.set(id, wpx); cx.notify(); }
  }

  // Tight: some space's name would be cut short beside its machine's full name. Then every card
  // gives the short one (VK), so they stay alike. Unmeasured cards count as fitting.
  tightFor(list) {
    const z = zoom();
    return list.some((w) => {
      if (!w.machine || shortMachine(w.machine) === w.machine) return false;
      const name = this.nameW.get(w.id), where = this.whereW.get(w.id), row = this.rowW.get(w.id);
      if (name == null || where == null || row == null) return false;
      const mark = w.status === "blocked" || w.status === "done" || w.status === "working" ? (8 + MARK_W) * z : 0;
      return name + 8 * z + Math.min(where, WHERE_MAX * z) + mark > row + 0.5;
    });
  }

  // Hidden copies of each name and full tag, at their natural widths.
  probes(list) {
    return div().absolute().top(0).left(0).w(4000).h(0).overflow_hidden().opacity(0)
      .child(h_flex().items_start().children(list.flatMap((w) => [
        div().id(`np-${w.id}`).flex_none().whitespace_nowrap().font_family(HEAD).font_weight(NAME_WEIGHT(w.active)).text_size(15)
          .on_size_change((size, cx) => this.measure(this.nameW, w.id, size.width, cx)).child(w.name.toUpperCase()),
        div().id(`wp-${w.id}`).flex_none().whitespace_nowrap().font_family(MONO).text_size(10)
          .on_size_change((size, cx) => this.measure(this.whereW, w.id, size.width, cx)).child(whereOf(w, false)),
      ])));
  }

  height(id) { return this.heights.get(id) ?? FALLBACK_H; }

  // Each card's top in the drawer's content when listed in `order`.
  tops(order) {
    const out = new Map();
    let y = 0;
    for (const s of order) { out.set(s.id, y); y += this.height(s.id) + GAP; }
    return out;
  }

  // The order the drawer would show if the dragged card landed at `to`.
  landed(list, d) {
    const rest = list.filter((s) => s.id !== d.id);
    const me = list.find((s) => s.id === d.id);
    if (me) rest.splice(d.to, 0, me);
    return rest;
  }

  // Where the dragged card lands, kept inside its machine's block (space.move can't leave it). It
  // passes a card above once its top edge is above that card's middle, and one below once its
  // bottom edge is below that card's middle: the same distance either way.
  target(list, d) {
    const me = list.find((s) => s.id === d.id);
    const others = list.filter((s) => s.id !== d.id);
    const from = list.indexOf(me);
    const tops = this.tops(list);
    let to = 0;
    list.forEach((s, k) => {
      const middle = tops.get(s.id) + this.height(s.id) / 2;
      if (k < from ? d.ghostTop >= middle : k > from && d.ghostTop + this.height(d.id) > middle) to++;
    });
    const mine = others.map((s, k) => (machineOf(s) === machineOf(me) ? k : -1)).filter((k) => k >= 0);
    if (mine.length === 0) return list.indexOf(me);
    return Math.min(Math.max(to, mine[0]), mine[mine.length - 1] + 1);
  }

  // Follow the pointer: where the ghost is and where it would land.
  follow(d) {
    const list = spaces();
    if (!list.some((s) => s.id === d.id)) return false;
    // Kept within the drawer's cards, so it never stretches the scroll area.
    const end = list.reduce((sum, s) => sum + this.height(s.id) + GAP, -GAP) - this.height(d.id);
    d.ghostTop = Math.min(Math.max(d.localY + this.scroll.offset().y - d.grab, 0), Math.max(end, 0));
    d.to = this.target(list, d);
    return true;
  }

  press(w, e, cx) {
    cx.stop_propagation();
    const grab = (e.local_position?.y ?? 0) / zoom();
    const top = this.tops(spaces()).get(w.id) ?? 0;
    // y0: the pointer in the list's box (script px) at the press: the panel's top in the content,
    // less the scroll, plus where on the panel it was picked up.
    this.drag = { id: w.id, grab, startY: e.position.y, y0: top - this.scroll.offset().y + grab, live: false, localY: 0, to: 0, ghostTop: 0 };
  }

  move(e, cx) {
    const d = this.drag;
    if (!d) return;
    // Released outside the window, where no release reaches us.
    if (e.pressed_button !== "left") return this.cancel(cx);
    // Where the pointer is in the list's box, from where it was pressed plus how far it has moved
    // (window px over the zoom). Not the list's own local_position: since Herdr 0.1.18 that
    // already counts the scroll, so a drag in a scrolled list (the bottom spaces) went astray.
    d.localY = d.y0 + (e.position.y - d.startY) / zoom();
    if (!d.live) {
      if (Math.abs(e.position.y - d.startY) / zoom() < SLOP) return undefined;
      d.live = true;
      this.scrollTask = cx.timer.every(SCROLL_EVERY, (later) => this.edgeScroll(later));
    }
    if (!this.follow(d)) return this.cancel(cx);
    cx.notify();
    return undefined;
  }

  release(cx) {
    const d = this.drag;
    if (!d) return;
    this.stopScroll();
    this.drag = null;
    const list = spaces();
    const from = list.findIndex((s) => s.id === d.id);
    if (from === -1) return cx.notify();
    if (!d.live) run("space.select", { id: d.id });
    else if (d.to !== from) {
      run("space.move", { id: d.id, index: d.to + 1 });
      const pending = { id: d.id, to: d.to };
      this.pending = pending;
      cx.timer.after(1500, (later) => { if (this.pending === pending) { this.pending = null; later.notify(); } });
    }
    return cx.notify();
  }

  cancel(cx) {
    this.stopScroll();
    this.drag = null;
    cx.notify();
  }

  stopScroll() {
    this.scrollTask?.cancel();
    this.scrollTask = null;
  }

  // Held near the top or bottom edge: bring the next card past that edge into view.
  edgeScroll(cx) {
    const d = this.drag;
    if (!d?.live) return;
    const list = spaces();
    if (!this.follow(d)) return;
    const view = this.scroll.viewport_size().height;
    const offset = this.scroll.offset().y;
    const tops = this.tops(list);
    let reveal = -1;
    if (d.localY < EDGE) list.forEach((s, i) => { if (tops.get(s.id) < offset - 1) reveal = i; });
    else if (d.localY > view - EDGE) reveal = list.findIndex((s) => tops.get(s.id) + this.height(s.id) > offset + view + 1);
    if (reveal >= 0) this.scroll.scroll_to_item(reveal);
    cx.notify();
  }

  card(w, i, look = {}) {
    const on = w.active || look.ghost;
    const dragging = this.drag?.live;
    const blocked = w.status === "blocked";
    const seq = dna(w.name, LEN * 2);
    const where = whereOf(w, this.tight);
    const full = whereOf(w, false);
    const mark = blocked ? "!" : w.status === "done" ? "✓" : w.status === "working" ? "◆" : "";
    const strip = w.status === "working"
      ? div().font_family(MONO).text_size(11).text_color(on ? C.crt : C.dim).whitespace_nowrap().frames(reading(seq), draw(`dna:${w.id}:${w.status}`, () => rint(110, 230)))
      : h_flex().gap(4).font_family(MONO).text_size(11).whitespace_nowrap()
        .children(seq.slice(0, LEN).split("").map((b) => div().text_color(on ? BASE[b] : C.soot).child(b)));
    return v_flex().id(`${look.ghost ? "ghost" : "card"}-${w.id}`).flex_none().ml(on ? 0 : 12).mr(on ? 0 : 4)
      .when(!look.ghost, (el) => el
        .on_size_change((size) => { this.heights.set(w.id, size.height / zoom()); })
        .on_mouse_down("left", (e, cx) => this.press(w, e, cx))
        .on_mouse_down("right", () => openOverlay({ mod: "menu", kind: "popup", width: 200, height: 260, props: { tab: "space", target: { id: w.id } } })))
      // Sliding aside for a dragged card.
      .when(dragging && !look.ghost, (el) => el.relative().top(look.shift ?? 0).transition("top", SLIDE))
      .when(look.ghost, (el) => el.opacity(0.96).cursor_grabbing())
      // The index tab sticking up from the card.
      .child(h_flex().w(64).h(16).px(6).items_center().gap(4).rounded_t(3)
        .bg(blocked ? C.red : look.ghost ? C.bone : on ? C.crt : C.faint).text_color(blocked || on ? C.card : C.ash)
        .font_family(MONO).text_size(10)
        .when(blocked, (el) => el.loop("opacity", pulse(w.id)))
        .child(`N° ${two(i + 1)}`))
      .child(v_flex().px(10).py(7).gap(3).rounded_b(3).rounded_tr(3).border(1)
        .border_color(look.ghost ? C.bone : blocked ? C.red : on ? C.crt : C.faint)
        .bg(blocked ? C.redBg : on ? C.cardOn : C.card)
        .when(look.ghost, (el) => el.shadow_lg())
        .when(!look.ghost && !dragging, (el) => el.hover((s) => s.border_color(on ? C.crtHi : C.dim)))
        // The machine (and branch) sit to the right of the name, not on a line of their own.
        .child(h_flex().id(`nr-${look.ghost ? "ghost" : w.id}`).gap(8).items_center()
          .when(!look.ghost, (el) => el.on_size_change((size, cx) => this.measure(this.rowW, w.id, size.width, cx)))
          .child(div().flex_1().min_w(0).truncate().font_family(HEAD).font_weight(NAME_WEIGHT(on)).text_size(15)
            .text_color(on ? C.bone : C.ash).child(w.name.toUpperCase()))
          .child(div().id(`wh-${look.ghost ? "ghost" : w.id}`).flex_none().max_w(WHERE_MAX).truncate().font_family(MONO).text_size(10)
            .text_color(on ? C.dim : C.soot).when(where !== full, (el) => el.tooltip(full)).child(where))
          .when(Boolean(mark), (el) => el.child(div().flex_none().text_size(12).text_color(blocked ? C.red : C.crtHi).child(mark))))
        .child(div().overflow_hidden().child(strip)));
  }

  // Where the dragged card will land: an empty, dashed slot of its size.
  slot(w, n, shift) {
    return v_flex().id(`slot-${w.id}`).flex_none().h(this.height(w.id)).ml(12).mr(4)
      .relative().top(shift).transition("top", SLIDE)
      .border(1).border_dashed().border_color(C.dim).rounded(3).items_center().justify_center()
      .font_family(MONO).text_size(10).text_color(C.dim).child(`FILE HERE · N° ${two(n)}`);
  }

  render() {
    let list = spaces();
    // Just dropped: show the new order until Herdr's catches up.
    const p = this.pending;
    if (p) {
      const at = list.findIndex((s) => s.id === p.id);
      if (at === -1 || at === p.to) this.pending = null;
      else list = this.landed(list, p);
    }
    this.activeAt = list.findIndex((w) => w.active);
    // Bring the active space into view when it, or its place in the list, changes (Ctrl+PgUp/PgDn
    // included); a row already in view stays put. As in Herdr's own spaces list.
    const active = list[this.activeAt]?.id;
    if (!this.drag?.live && (active !== this.revealed || this.activeAt !== this.revealedAt)) {
      this.revealed = active;
      this.revealedAt = this.activeAt;
      if (this.activeAt >= 0) this.scroll.scroll_to_item(this.activeAt);
    }

    this.tight = this.tightFor(list);

    // While dragging, the cards keep their places in the list and slide by `top` to where they'd be.
    const d = this.drag?.live ? this.drag : null;
    let cards;
    if (d) {
      const order = this.landed(list, d);
      const from = this.tops(list), to = this.tops(order);
      const shift = (s) => to.get(s.id) - from.get(s.id);
      const number = (s) => order.findIndex((o) => o.id === s.id) + 1;
      cards = list.map((w) => (w.id === d.id ? this.slot(w, number(w), shift(w)) : this.card(w, number(w) - 1, { shift: shift(w) })));
      const me = list.find((s) => s.id === d.id);
      if (me) cards.push(div().absolute().left(0).right(0).top(d.ghostTop).child(this.card(me, d.to, { ghost: true })));
    } else {
      cards = list.map((w, i) => this.card(w, i));
    }

    return v_flex().size_full().min_h(0).px(12).gap(10).relative()
      .child(this.probes(list))
      .child(h_flex().flex_none().items_baseline().gap(8)
        .child(div().font_family(HEAD).font_weight(600).text_size(13).text_color(C.crt).child("DENABASE"))
        .child(div().flex_1().text_size(10).text_color(C.ash).child("DISTRICT INDEX"))
        .child(div().font_family(MONO).text_size(12).text_color(C.dim).child(two(list.length))))
      .child(div().flex_none().h(0).border_t(1).border_color(C.faint))
      .child(v_flex().id("drawer").relative().flex_1().min_h(0).gap(GAP).overflow_y_scrollbar().track_scroll(this.scroll)
        // A block above growing, or the window resizing, shrinks this list and can push the active space out.
        .on_size_change((_size, cx) => { if (this.activeAt >= 0 && !this.drag?.live) { this.scroll.scroll_to_item(this.activeAt); cx.notify(); } })
        // A press on any card starts here; moves and the release are followed window-wide, so the
        // drag keeps going over the gaps, past the drawer's edges and over terminals.
        .on_window_mouse_move((e, cx) => this.move(e, cx))
        .on_window_mouse_up("left", (_e, cx) => this.release(cx))
        .children(cards))
      .child(h_flex().id("new-record").flex_none().h(28).items_center().justify_center().border(1).border_color(C.faint)
        .rounded(3).text_size(11).text_color(C.ash).cursor_pointer().hover((s) => s.border_color(C.crt).text_color(C.bone))
        .on_click(() => run("space.new")).child("+  NEW RECORD"));
  }
}
