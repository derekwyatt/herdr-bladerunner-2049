# Blade Runner 2049

Herdr as the technology of *Blade Runner 2049*: a sodium-orange Las Vegas haze over near-black,
a black-and-bone title bar with almost no labels, and every terminal under a thin orange hairline.
On the left the LAPD's Denabase keeps your spaces as DNA index cards; on the right a washed-out
green baseline monitor (scanlines, a slow phosphor roll) lists your agents; along the bottom runs
K's spinner dashboard. Type is Barlow in wide, thin, letter-spaced capitals, with Share Tech
Mono for numbers. Colour appears only where something needs you.

![Blade Runner 2049](preview.png)

## What you see

The window is a 14 px padded column with 10 px gaps over a vertical gradient from `#2a1306` (top)
to `#050302` (bottom). Layout colours: accent `#ff8a2a`, background and canvas `#0b0705`, border
`#3a2214`, chrome `#070403`, hover `#1f1208`, input `#4a2a12`, popover and surface `#0c0705`,
selected `#2a1608`. No title bar (`titlebar: "none"`).

- **Top, the title bar (84 px, `#050403`, 1 px `#2b2722` border, radius 2, padding 8/18)**
  (`bladerunner2-header`). Row one (32 px): the unicorn emblem (26 px, bone), HERDR in
  letter-spaced 15 px Barlow 300, a 4 px haze-orange dot, 2049 in ash, the shown space's name
  centred in 22 px capitals, then `·△·` and the machine name (THIS COMPUTER when there is none).
  On a window with its own buttons it adds MIN, MAX/RESTORE and ✕. Row two: `◧ INDEX` at the left
  end, then the tabs, a `+`, a hairline, then the keys FILES, DIFF, MD, SKILLS, TIMELINE, STACK and
  `LAPD ◨`. A tab is a dot, a two-digit number (Share Tech Mono) and its name in capitals; the
  shown tab is bone white (`#efe9dd`) with a filled ● over a haze-orange hairline (`#ff8a2a`),
  the others ash (`#8f877b`) with ○. When the stacked docking is on, `◧ LAPD` sits beside INDEX
  and `LAPD ◨` is gone. A key is plain text with a hairline under it when on.
- **Left, the DENABASE (290 px, 200-480; `#06110d`, 2 px `#3d7a64` border, radius 2)**
  (`bladerunner2-spaces`): "DENABASE", "DISTRICT INDEX" and the space count, then one index card
  per space: a tab sticking up with `N° 01`, the name in 15 px capitals, the machine and git
  branch (`WSL · main`) in 10 px mono, a status mark, and a 22-letter DNA strip (G, A, T, C)
  derived from the name. The shown card is lit (`#0f2a20`, border `#8fe3c4`, not indented);
  others are dim and indented. At the bottom `+  NEW RECORD`. When names are tight the machine
  shortens to initials (`voight-kampff` becomes `VK`).
- **Centre, the terminals**: each pane has a 30 px Esper header (`bladerunner2-pane`, always
  shown, on top, `#080504`): `⌜ NAME ⌟`, the folder in mono, a coordinate like `X 0224 · Y 0176`
  (derived from the pane id; hidden when the pane is under 560 px wide), a hairline, the status
  word, then keys TRACK →, FULL / EXIT FULL, ENHANCE / PULL BACK and ✕. Pane border 1 px
  `#2a1a10`, focus border 1 px `#ff8a2a`, radius 2, gap 10, `lone: true`, `veil: 0.3`.
  Terminal padding 14 / 12.
- **Side panel (hidden until opened, 368 px, min 280; Markdown 640 px)**: `#0c0705`, 1 px
  `#3a2214` border, radius 2, padding 6; a stack of Files, Changes and the Markdown panel
  (md-review).
- **SKILLS panel (400 px, 380-720)**: the skillsgate mod, opened by the SKILLS key.
- **Right, the LAPD BASELINE MONITOR (310 px, 220-520; `#06110d`, 2 px `#3d7a64`, radius 2)**
  (`bladerunner2-agents`): "LAPD", "BASELINE MONITOR", a blinking dot and SCAN; one row per agent
  with a serial like `CL6-3.7` (the program's first two letters plus digits from its address), the
  space and pane name, a 16-bar trace and a status word; a footer `UNITS 04  INTERLINKED 01  OFF 01`.
  Phosphor-green `#8fe3c4` on `#0b1c16`, a 2 px-pitch scanline mask and a slow rolling beam sit
  behind the rows. Empty: NO UNITS IN RANGE. A second copy, `agents-docked`, sits under the
  Denabase when STACK is on.
- **Bottom row (58 px)**: the status bar (`bladerunner2-status`, weight 1.6, `#0a0604`, 1 px
  `#3a2214`, padding 0/16): a SCAN tape (120 px, 21 tick marks, a needle with a fading burn-in),
  readouts DISTRICTS and UNITS (each with 8 segments), ACTIVE, OFF BASELINE, MACHINES (two-digit
  numbers, 99 max), then the palette key as bound (e.g. `CTRL+SHIFT+P`) and the clock (24 px,
  HH:MM) over the date (DD.MM.YYYY). Beside it usage limits (`usage-limits`, weight 1.4, min 130,
  `#0a0604`, padding 0/14).
- **Alert**: the Joi hologram (`bladerunner2-alert`, 560 px, top centre of the work area) appears
  only while an agent is blocked (see below).

## How it behaves

- **Agent status words**: the monitor says WITHIN BASELINE (working), OFF BASELINE (blocked),
  INTERLINKED (done), DORMANT (idle); rows sort blocked, working, done, idle.
  - **Working**: the monitor's trace bars rise and fall at random paces in `#8fe3c4`; the pane
    header shows WORKING with a cycling ◇ ◈ ◆ ◈; the tab trails marching dots in haze orange; the
    space's DNA strip scrolls and its card shows ◆.
  - **Blocked**: red (`#ff4a3a`; `#ff6a4a` on the monitor) and pulsing: the monitor row with a
    `#2a0d08` ground and a flat red trace; the pane header shows OFF BASELINE; the tab turns red
    with ▲; the card's tab and border go red with `!`; the status bar's OFF BASELINE readout turns
    red and pulses; the footer OFF count pulses.
  - **Done**: the monitor says INTERLINKED; the tab shows a ✓ in `#ffb15c`; the pane header says
    COMPLETE; the card shows ✓.
  - **Idle**: the monitor row is dim green with a flat 2 px trace and DORMANT; the pane header
    says IDLE. An idle Claude Code session that is out of date shows a filled amber RETIRE pill
    (`#ffb347`) instead of DORMANT.
- **Blocked agent**: the hologram floats top centre of the work area: ◇ OFF BASELINE ◇, "SPACE /
  PANE" in capitals, an OPEN button, and "A UNIT IS WAITING FOR YOU" ("N UNITS ARE WAITING · OPEN
  GOES TO THE FIRST" for several). A magenta, violet and ice wash breathes and an ice scan line
  rolls down at random paces. OPEN focuses that agent's pane (`pane.focus`).
- **First show per app run**: the wake-up (`bladerunner2-boot`, 7 s, a full-window modal):
  HERDR over LOS ANGELES and the year on haze orange (0-1.8 s); the LAPD baseline test on a green
  tube with breathing rings and typed CELLS. / INTERLINKED. / WITHIN CELLS INTERLINKED.
  (1.8-4.8 s); DENABASE DNA rows, `RECORD MATCH` with the district and unit counts, `▸ OPENING
  LAYOUT BLADE RUNNER 2049` and a WITHIN BASELINE stamp (4.8-7 s). A click or Esc skips it.
- **Denabase**: click a card to show that space; right-click for the space menu; drag a card to
  reorder (it lifts out, the others slide aside, a dashed `FILE HERE · N° 02` slot marks the
  landing; the drawer scrolls near its edges; a card stays among its own machine's spaces).
- **Title bar**: click a tab to show it, drag to reorder, double-click to rename, right-click for
  its menu, scroll to switch tabs (`tab.prev` / `tab.next`); `+` opens Herdr's new-menu. FILES,
  DIFF and MD toggle the side panel; SKILLS toggles the skills panel (`layout.toggle`); TIMELINE
  opens or closes the Timeline pane (it lights while one is open in the shown tab). INDEX and
  LAPD fold the left and right columns. STACK moves both into the left column (Denabase over a
  second baseline monitor); pressing it when LAPD is hidden shows it. Each space remembers which
  side panel it had open, and at what width.
- **Status bar**: the palette key opens the palette (Herdr's, or palette-nav per the option).
  Pane keys: TRACK → splits right, FULL toggles fullscreen for that pane, ENHANCE zooms it, ✕
  closes it; a click on the header focuses the pane.
- **Keys** (`keys.json`): Ctrl+Shift+M Markdown, Ctrl+Shift+B INDEX, Ctrl+Shift+A LAPD,
  Ctrl+Shift+D split/stacked docking (this layout only); F11 fullscreen, Ctrl+Shift+Y previous
  space, Alt+Shift+M Timeline (global).
- **Unfocused window**: everything dims except the terminals and a shown Markdown panel
  (`focus-dim`).
- **Settings > Look** has this layout's options: which Markdown mod the panel shows
  (md-review or markdown-panel), which palette the status bar's key opens (Herdr's or
  palette-nav), and switches for usage limits, the SKILLS key, the TIMELINE key and the Claude
  restart pill (it restarts nothing until you click it).

## Built from

- Layout `layouts/BladeRunner-2049.json` (preview `layouts/BladeRunner-2049.svg`): root column →
  `tabs` block (`bladerunner2-header`, 84 px, `window_drag`) → `middle` row (`sidebar` column
  290 px, 200-480, resizable, with `spaces` weight 1.15, min 160, and a hidden `agents-docked`
  weight 1, min 140; `work-body` row, weight 1, with `main` (the tab block, pane header mod
  `bladerunner2-pane`), `panel` column (hidden; `panel-body` stack: `files`, `changes`,
  `markdown` → md-review, `markdown-local` → markdown-panel, hidden) and `skillsgate-panel`
  (400 px, 380-720, holding `skillsgate`); `monitor` column 310 px, 220-520, with `agents`) →
  `status-row` row, 58 px (`status`, `usage-limits` hidden by default, props `look: "bladerunner2"`,
  `scale: 1.4`, `panelScale: 1.82`, `hiddenWindows: ["claude:weekly_scoped:Fable"]`). `work-body`
  floats `alert` (`bladerunner2-alert`, edge top, align centre). Root floats: `focus-dim`,
  `space-swap`, `fullscreen`, `claude-restart` (props `look: "bladerunner2"`, edge top, align
  centre). `ui_font: "Barlow"`, `terminal_padding: [14, 12]`, `gap: 10`,
  `link_handlers: ["link-router"]`.
- Options: `markdown` (choice; its `set` shows one Markdown block and hides the other),
  `palette` (choice, read by `bladerunner2-status`), `usage_limits` (switch; `set` shows or hides
  the block), `skillsgate` and `timeline` (switches read by the header), `claude_restart`
  (switch; the pill is hidden by turning it off, not by removing the mod).
- Own mods: `bladerunner2-header` (the MD, SKILLS, TIMELINE keys; `tabdrag.js`, `unicorn.svg`,
  Barlow and Share Tech Mono in `fonts/`), `bladerunner2-spaces`, `bladerunner2-agents`,
  `bladerunner2-pane`, `bladerunner2-status` (the palette button), `bladerunner2-alert`,
  `bladerunner2-boot`, `focus-dim`, `fullscreen`, `space-swap`, `claude-restart` (`helper.sh`,
  `rotate.svg`), `timeline-toggle`, `link-router`.
- Other people's mods, shipped unchanged (except that over9k-prompts has `place: "none"`):
  - `md-review`: [h0ru5/herdr-md-review](https://github.com/h0ru5/herdr-md-review), Apache-2.0.
  - `over9k-prompts` (the Timeline): herunan's
    [herdr-over9k](https://github.com/herunan/herdr-over9k), MIT.
  - `usage-limits`: [nozikov/herdr-usage-limits](https://github.com/nozikov/herdr-usage-limits), MIT.
  - `skillsgate`: [skillsgate/skillsgate](https://github.com/skillsgate/skillsgate)
    (`herdr/skillsgate`), MIT.
- Fonts: Barlow and Share Tech Mono (both SIL OFL, licences in `mods/bladerunner2-header/fonts`), bundled.
- Herdr's own mods it uses: files and changes (side panel), menu (tab and space right-click),
  new-menu (the `+`). The tab behaviour is copied from Herdr's tabs mod.
- `herdr` functions: `spaces`, `agents`, `panes`, `focused`, `machines`, `keys`, `layout`,
  `layoutOptions`, `run`, `openOverlay`, `closeOverlay`, `shared`/`setShared`, `setAgentOrder`,
  `window`, `settings`, `nextCommand`, `home`, `props`. Commands: `layout.select`, `layout.show`,
  `layout.hide`, `layout.resize`, `layout.toggle`, `mod.open`, `app.palette`, `pane.split`,
  `pane.close`, `pane.zoom`, `pane.focus`, `fullscreen.toggle`, `space.select`, `space.move`,
  `space.new`, `tab.prev`, `tab.next`, `window.minimize`, `window.maximize`, `window.close`.
- Programs: claude-restart runs `sh` and its `helper.sh`; link-router runs `sh` and the system
  opener; usage-limits, over9k-prompts and md-review run their own helper scripts.
- Keys file: `keys.json` (section `layout:BladeRunner-2049` for the four panel and dock keys).
  `tools/install.sh` installs the package.

## Watch out

- The `ui_font` and the mods' HEAD font are Barlow (Light to Bold), a free DIN-style face standing in
  for Windows' Bahnschrift. It loads from `mods/bladerunner2-header/fonts`, so keep that mod even if
  you replace the header: without it every name falls back to Herdr's UI font.
- A floating block whose mod is missing shows an error box, so `claude-restart` is never removed
  as a mod. Switch it off with the `claude_restart` option instead.
- A hidden block may name a missing mod; a floating one may not. That's why the two Markdown
  blocks are swapped by an option's `set`, and why `usage-limits` starts hidden and its option
  shows it.
- The SKILLS and TIMELINE keys can't tell that their mod is gone: if you delete skillsgate or the
  Timeline mods, switch their keys off in Settings > Look.
- usage-limits here is the upstream one, so it draws its own look, not this layout's
  (`props.look` is ignored).
- Install mod folders whole: a mod folder Herdr sees before its `mod.json` gets docked into the
  shown layout (`tools/install.sh` stages them beside the home and moves each in whole).
- The agents mod appears twice (`agents-docked` and `agents`); it's the same mod, and only one
  of the two columns is shown at a time (split: `monitor`; stacked: `agents-docked`).
- The window decides `terminal_padding` and `terminal_opacity`; overlay layouts ignore their own.
- The wake-up opens once per app run; its year and the clock come from the system clock.
- The pane header's coordinates are decoration derived from the pane id, not a real position.
- The status bar's scan tape measures hidden probes at start, then builds its frame lists; the
  needle may be a plain bar for a moment after a zoom change.
- Pane header buttons hide when the pane is under 300 px wide; the coordinates hide under 560 px.
- On Windows with WSL, `appHome()` is a Windows path: the mods that run scripts convert it to
  `/mnt/c/...` (see claude-restart and link-router).

## Done when

- `herdr-app check` passes for every folder in `mods/`.
- Switching to BladeRunner-2049 shows the title bar, the Denabase, the terminals with Esper
  headers, the baseline monitor and the status bar with usage limits, and `herdr-app status`
  lists no errors.
- The first show per app run plays the 7 s wake-up; a click skips it.
- MD (or Ctrl+Shift+M) opens the side panel at 640 px with md-review; the key again closes it.
  SKILLS opens the skills panel; INDEX and LAPD (Ctrl+Shift+B and A) fold the side columns; STACK
  puts both in the left column.
- With the usage-limits mod deleted, the layout still loads with no errors and the bottom-right
  block stays hidden; with the `markdown` option on `markdown-panel` and md-review deleted, MD opens
  markdown-panel instead.
- With the window unfocused, the terminals and the open Markdown panel stay lit and the rest dims.
- A blocked agent turns its tab, card, monitor row and pane header red, floats the hologram, and
  OPEN focuses it.
- Dragging a Denabase card reorders spaces; dragging a tab reorders tabs.
