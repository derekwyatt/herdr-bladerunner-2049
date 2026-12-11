// Blade Runner 2 header for the `bladerunner2` layout: the Wallace Corporation stratum of
// 2049's technology. Pure, minimal, geometric, black and white, almost no labels:
//   (unicorn) H E R D R  ·  2 0 4 9        H E R D R - C O N F I G          ·△·  THIS COMPUTER
//   ● 01 CLAUDE CODE ···   ○ 02 ZSH   ▲ 03 REVIEW   +  ────────────────  FILES  DIFF  MD
// A tab is a dot and a name; the shown one is bone white over a haze-orange hairline.
// Working tabs trail marching dots, done ones a ✓, blocked ones a red pulsing ▲.
// Behavior kept from `tabs`: drag to reorder, double-click to rename, right-click menu,
// scroll to switch, per-space side panel memory. ◧ INDEX and LAPD ◨ at the row's ends fold
// away the spaces and the agents. STACK docks them two ways: split (INDEX on the left, LAPD
// on the right) or stacked (both in the left column, as in the Blade Runner layout). It also opens the wake-up sequence
// (bladerunner2-boot) the first time this layout shows in an app run.

import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, panes, run, openOverlay, window, shared, setShared, layout, nextCommand, focused, layoutOptions } from "herdr";
import { TabDrag } from "./tabdrag.js";

const C = { bone: "#efe9dd", ash: "#8f877b", soot: "#3a352f", night: "#050403", haze: "#ff8a2a", hazeHi: "#ffb15c",
  red: "#ff4a3a" };
const HEAD = "Barlow";
const MONO = "Share Tech Mono";
const PULSE = { from: 0.3, to: 1, period: 1000 };
const MARCH = ["·  ", "·· ", "···", " ··", "  ·", "   "];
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
const two = (n) => String(n).padStart(2, "0");
// Wallace type is wide and quiet: letters spread with thin spaces (gpui has no tracking).
const spread = (s) => [...String(s)].map((ch) => (ch === " " ? "  " : ch)).join(" ");

// Side panel widths: Markdown reads better wide.
const PANEL_PX = { files: 368, changes: 368, markdown: 640, "markdown-local": 640 };
// The side panel's Markdown block: the layout's "markdown" option picks md-review ("markdown", the
// standard one) or markdown-panel ("markdown-local"); the other one stays hidden, so its mod may be missing.
const mdChild = () => (layoutOptions().markdown === "markdown-panel" ? "markdown-local" : "markdown");
// Add-on keys (layout options, on unless switched off in Settings > Look).
const addOn = (key) => layoutOptions()[key] !== false;
// px: the width this space keeps for the panel (syncPanel); else the panel's usual width.
const showPanel = (id, px) => {
  run("layout.select", { stack: "panel-body", child: id });
  run("layout.resize", { id: "panel", px: px ?? PANEL_PX[id] ?? 368 });
  run("layout.show", { id: "panel" });
};
function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}
// Docking. Split: the "sidebar" column holds INDEX, the "monitor" column LAPD. Stacked:
// "monitor" stays hidden and "sidebar" holds INDEX over "agents-docked", a second LAPD.
// The mode is kept in shared state (saved across restarts); what's shown lives in the nodes.
const DOCK = "bladerunner2.dock";
const dockMode = () => (shared(DOCK) === "stacked" ? "stacked" : "split");
const isShown = (root, id) => { const n = find(root, id); return Boolean(n && !n.hidden); };
const shownNow = (root, mode) => (mode === "stacked"
  ? { index: isShown(root, "sidebar") && isShown(root, "spaces"), lapd: isShown(root, "sidebar") && isShown(root, "agents-docked") }
  : { index: isShown(root, "sidebar"), lapd: isShown(root, "monitor") });
const set = (id, on) => run(on ? "layout.show" : "layout.hide", { id });
const place = (mode, { index, lapd }) => {
  if (mode === "stacked") {
    set("monitor", false); set("spaces", index); set("agents-docked", lapd); set("sidebar", index || lapd);
  } else {
    set("agents-docked", false); set("spaces", true); set("sidebar", index); set("monitor", lapd);
  }
};
const toggleSide = (which) => {
  const mode = dockMode(), s = shownNow(layout(), mode);
  place(mode, { ...s, [which]: !s[which] });
};
const switchDock = () => {
  if (!find(layout(), "agents-docked")) return;
  const mode = dockMode(), next = mode === "split" ? "stacked" : "split";
  const s = shownNow(layout(), mode);
  setShared(DOCK, next);
  // Switching shows LAPD if it was hidden, so the switch is never invisible.
  place(next, { index: s.index, lapd: true });
};

const toggleMarkdown = () => {
  const root = layout(), panel = find(root, "panel"), body = find(root, "panel-body");
  if (panel && !panel.hidden && body?.active === mdChild()) run("layout.hide", { id: "panel" });
  else showPanel(mdChild());
};

// The Timeline (over9k-prompts) as a pane in the shown tab: the TIMELINE key lights while one is
// open, and timeline-toggle opens or closes it.
const timelineOn = () => {
  const f = focused();
  return Boolean(f?.tab && panes().some((p) => p.tab === f.tab && p.mod === "over9k-prompts"));
};
const toggleTimeline = () => run("mod.open", { name: "timeline-toggle" });

export default class BladeRunner2Header extends View {
  init(_props, cx) {
    this.tabdrag = new TabDrag(22); // dragging tabs to reorder them (tabdrag.js)
    this.panels = JSON.parse(localStorage.getItem("panels") ?? "{}");
    // The width each space keeps for each side panel: { space: { panel: px } }.
    try { this.sizes = JSON.parse(localStorage.getItem("panel-sizes") ?? "{}"); } catch { this.sizes = {}; }
    // Keys (keys.json, layout:BladeRunner-2049): ctrl-shift-m the Markdown panel,
    // ctrl-shift-b INDEX, ctrl-shift-a LAPD, ctrl-shift-d split/stacked docking.
    const COMMANDS = { markdown: toggleMarkdown, index: () => toggleSide("index"), lapd: () => toggleSide("lapd"), dock: switchDock };
    cx.spawn(async (cx) => { for (;;) { COMMANDS[await nextCommand()]?.(); cx.notify(); } });
    // The wake-up plays once per app run: the flag lives in the runtime's memory, so a file
    // save keeps it and a restart clears it.
    if (!globalThis.bladerunner2Booted) {
      globalThis.bladerunner2Booted = true;
      cx.timer.after(60, () => openOverlay({ mod: "bladerunner2-boot", kind: "dialog", modal: true, frame: "none", width: 1, height: 1 }));
    }
  }

  // The side panel is remembered per space, as in Herdr's tab bar.
  syncPanel(space, panel, body, enabled) {
    if (!space || !panel) return;
    const now = panel.hidden ? null : body?.active ?? null;
    if (space.id !== this.space) {
      const first = this.space === undefined;
      this.space = space.id; this.pending = null;
      if (!(first && !(space.id in this.panels))) {
        const stored = this.panels[space.id] ?? null, want = enabled.includes(stored) ? stored : null;
        this.shownNow = want;
        if (want !== now) {
          this.pending = { want, until: Date.now() + 1000, px: want ? this.sizes[space.id]?.[want] ?? PANEL_PX[want] ?? 368 : null };
          if (want) showPanel(want, this.sizes[space.id]?.[want]);
          else run("layout.hide", { id: "panel" });
          return;
        }
        // The same panel is open in both spaces: give it this space's width.
        const mine = want ? this.sizes[space.id]?.[want] : null;
        if (mine && mine !== panel.size?.px) {
          this.pending = { want, until: Date.now() + 1000, px: mine };
          run("layout.resize", { id: "panel", px: mine });
          return;
        }
      }
    }
    if (this.pending) {
      const settling = this.pending.want !== now || (this.pending.px && this.pending.px !== panel.size?.px);
      if (settling && Date.now() < this.pending.until) return;
      this.pending = null;
    }
    // A panel just opened here by something that doesn't know this space's width for it (a rail
    // key, a link, a panel key of another mod): give it that width.
    const opened = now && now !== this.shownNow;
    this.shownNow = now;
    const kept = opened ? this.sizes[space.id]?.[now] : null;
    if (kept && panel.size?.px && Math.round(panel.size.px) !== kept) {
      this.pending = { want: now, until: Date.now() + 1000, px: kept };
      run("layout.resize", { id: "panel", px: kept });
      return;
    }
    // Settled in this space: note the open panel's width whenever it changes (a drag of its edge).
    const px = now ? Math.round(panel.size?.px ?? 0) : 0;
    if (px > 0 && this.sizes[space.id]?.[now] !== px) {
      this.sizes[space.id] = { ...this.sizes[space.id], [now]: px };
      localStorage.setItem("panel-sizes", JSON.stringify(this.sizes));
    }
    if (this.panels[space.id] === now) return;
    this.panels[space.id] = now;
    localStorage.setItem("panels", JSON.stringify(this.panels));
  }

  // A text key: no box, a hairline under it when on.
  key(id, label, action, on = false) {
    return div().id(id).h(22).px(2).flex_none().border_b(1).border_color(on ? C.haze : C.night)
      .text_size(12).text_color(on ? C.bone : C.ash).cursor_pointer().hover((s) => s.text_color(C.bone))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action).child(spread(label));
  }

  render() {
    const space = spaces().find((p) => p.active);
    const shown = this.tabdrag.arrange(space?.tabs ?? []);
    const w = window();
    const mac = w?.platform === "macos";
    const ps = panes();

    const item = (c, i) => {
      const program = ps.find((p) => p.tab === c.id && p.program?.agent)?.program ?? ps.find((p) => p.tab === c.id)?.program;
      const name = /^(tb)?\d+$/.test(c.name) ? program?.name ?? "Terminal" : c.name;
      const blocked = c.status === "blocked";
      const ink = blocked ? C.red : c.active ? C.bone : C.ash;
      return h_flex().id(`tab-${c.id}`).h(24).gap(7).flex_none().items_center().border_b(1)
        .border_color(c.active ? (blocked ? C.red : C.haze) : C.night).text_color(ink).text_size(13)
        .cursor_pointer().hover((s) => s.text_color(blocked ? C.red : C.bone))
        .when(blocked, (el) => el.loop("opacity", pulse(c.id)))
        .on_mouse_down("left", (e, cx) => this.tabdrag.press(c, shown, e, cx))
        .on_window_mouse_move((e) => this.tabdrag.see(c.id, e))
        .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: c.id, space: space.id } } }); })
        .child(div().text_size(9).child(blocked ? "▲" : c.active ? "●" : "○"))
        .child(div().font_family(MONO).text_size(11).text_color(c.active ? C.hazeHi : C.soot).child(mac && i < 9 ? `⌘${i + 1}` : two(i + 1)))
        .child(div().max_w(220).truncate().child((c.zoomed ? `${name} (zoom)` : name).toUpperCase()))
        .when(c.status === "working", (el) => el.child(div().w(18).font_family(MONO).text_color(C.haze).frames(MARCH, draw(`march:${c.id}`, () => rint(100, 200)))))
        .when(c.status === "done", (el) => el.child(div().text_color(C.hazeHi).child("✓")));
    };

    const root = layout();
    const panel = find(root, "panel"), body = find(root, "panel-body");
    const skillsgate = find(root, "skillsgate-panel");
    // The Denabase (left) and the baseline monitor (right) fold away; ctrl-shift-b / ctrl-shift-a too.
    const mode = dockMode(), sides = shownNow(root, mode);
    const side = (which, label) => this.key(`side-${which}`, label, () => toggleSide(which), sides[which]);
    const enabled = [...(shared("workspace.panels") ?? ["files", "changes"]), mdChild()];
    this.syncPanel(space, panel, body, enabled);
    const panelKey = (id, label) => {
      const on = panel && !panel.hidden && body?.active === id;
      return this.key(`panel-${id}`, label, () => (on ? run("layout.hide", { id: "panel" }) : showPanel(id, this.sizes[space?.id]?.[id])), on);
    };

    return v_flex().size_full().min_w(0).justify_between()
      .on_scroll_wheel((e) => { if (Math.abs(e.delta.y) >= 1) run(e.delta.y > 0 ? "tab.prev" : "tab.next"); })
      .child(h_flex().h(32).gap(16).items_center().min_w(0)
        .child(svg("mods/bladerunner2-header/unicorn.svg").w(26).h(26).flex_none().text_color(C.bone))
        .child(div().flex_none().font_family(HEAD).font_weight(300).text_size(15).text_color(C.bone).child(spread("HERDR")))
        .child(div().flex_none().w(4).h(4).rounded(2).bg(C.haze))
        .child(div().flex_none().font_family(HEAD).font_weight(300).text_size(15).text_color(C.ash).child(spread("2049")))
        .child(h_flex().flex_1().min_w(0).justify_center()
          .child(div().truncate().font_family(HEAD).font_weight(300).text_size(22).text_color(C.bone)
            .child(spread((space?.name ?? "—").toUpperCase()))))
        .child(div().flex_none().font_family(MONO).text_size(12).text_color(C.ash).child("·△·"))
        .child(div().flex_none().text_size(11).text_color(C.ash)
          .child(spread((space?.machine ?? "this computer").toUpperCase())))
        .when(Boolean(w?.buttons), (el) => el
          .child(this.key("minimize", "MIN", () => run("window.minimize")))
          .child(this.key("maximize", w.maximized ? "RESTORE" : "MAX", () => run("window.maximize")))
          .child(this.key("close-window", "✕", () => run("window.close")))))
      .child(h_flex().gap(14).items_center().min_w(0)
        .child(side("index", "◧ INDEX"))
        // Local change: the agents key sits on the side the agents are: beside INDEX when
        // stacked in the left column, at the far right when split into their own column.
        .when(mode === "stacked", (el) => el.child(side("lapd", "◧ LAPD")))
        .child(h_flex().id("tab-scroll").flex_1().min_w(0).items_center().gap(22).overflow_x_scrollbar()
          // A press on a tab starts a drag; moves and the release are followed window-wide (tabdrag.js).
          .on_window_mouse_move((e, cx) => this.tabdrag.move(e, cx))
          .on_window_mouse_up("left", (_e, cx) => this.tabdrag.release(cx))
          .children(shown.map((c, i) => this.tabdrag.place(item(c, i), c.id)))
          .child(div().id("tab-new").h(24).px(4).flex_none().text_color(C.ash).text_size(16).cursor_pointer()
            .hover((s) => s.text_color(C.bone))
            .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
            .on_click(() => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 })).child("+"))
          .child(div().flex_1().min_w(20).h(0).border_t(1).border_color(C.soot)))
        .when(enabled.includes("files"), (el) => el.child(panelKey("files", "FILES")))
        .when(enabled.includes("changes"), (el) => el.child(panelKey("changes", "DIFF")))
        .child(panelKey(mdChild(), "MD"))
        .when(Boolean(skillsgate) && addOn("skillsgate"), (el) => el.child(this.key("panel-skillsgate", "SKILLS",
          () => run("layout.toggle", { id: "skillsgate-panel" }), !skillsgate.hidden)))
        .when(addOn("timeline"), (el) => el.child(this.key("panel-timeline", "TIMELINE", toggleTimeline, timelineOn())))
        .when(Boolean(find(root, "agents-docked")), (el) => el.child(this.key("dock", "STACK", switchDock, mode === "stacked")))
        .when(mode === "split", (el) => el.child(side("lapd", "LAPD ◨"))));
  }
}
