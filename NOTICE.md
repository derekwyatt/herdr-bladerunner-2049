# Third-party parts

This package carries these mods and fonts from other people, each under its own licence
(the licence file sits in the mod's or font's folder).

| Part | From | Licence | Changes here |
|---|---|---|---|
| `mods/md-review` | [h0ru5/herdr-md-review](https://github.com/h0ru5/herdr-md-review) (a remix of jlopezlira's [herdr-kanso](https://github.com/jlopezlira/herdr-kanso) Markdown panel) | Apache-2.0 | none |
| `mods/over9k-prompts` | herunan's [herdr-over9k](https://github.com/herunan/herdr-over9k), `over9k-timeline` | MIT | `mod.json` `place` is `"none"` (upstream: `"right"`), so installing it doesn't dock it into your layout; the TIMELINE key opens it |
| `mods/usage-limits` | [nozikov/herdr-usage-limits](https://github.com/nozikov/herdr-usage-limits) | MIT | none |
| `mods/skillsgate` | [skillsgate/skillsgate](https://github.com/skillsgate/skillsgate), `herdr/skillsgate` | MIT | none |
| Barlow font (`mods/bladerunner2-header/fonts`) | The Barlow Project Authors ([jpt/barlow](https://github.com/jpt/barlow)) | SIL OFL 1.1 | none |
| Share Tech Mono font (`mods/bladerunner2-header/fonts`) | Carrois Type Design, Ralph du Carrois | SIL OFL 1.1 | none |

Versions taken on 2026-12-10: herdr-md-review `1609a35`, herdr-over9k `2fde4a4`,
herdr-usage-limits `862bff4`, skillsgate `7c0ff92`.

Everything else (`bladerunner2-agents`, `bladerunner2-alert`, `bladerunner2-boot`, `bladerunner2-header`, `bladerunner2-pane`, `bladerunner2-spaces`, `bladerunner2-status`, `claude-restart`, `focus-dim`, `fullscreen`, `link-router`, `space-swap`, `timeline-toggle`, the layout)
is this package's own, under the MIT licence in [LICENSE](LICENSE).
