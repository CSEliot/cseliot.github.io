# RubiX-O Smash-Style UI Design System & Asset Guide

Reference documentation for the `option-a-ux-pass` HUD design system and exported assets, intended as the source of truth when applying this style across the rest of the game's UI (Main Menu, Searching, Leaderboard, Settings, How To Play, Credits, and Replay / Post-Match).

## 1. Core Visual Rules

1. **Single Shared Angle (`15°`)**: Every container, internal divider, keycap, progress bar, and speed-shard uses a consistent `15°` slant (`tan(15°) ≈ 0.268`, CSS `skewX(-15deg)`). Avoid stepped notches, crooked rotations, or mixed slant angles.
2. **Clean Outside, Energy Inside**: Outer silhouettes stay crisp and continuous (solid frame + one uninterrupted `2px` white inner keyline). Visual energy lives inside the plates (interior color slashes, active-turn sheen sweeps, and parallel callout speed-shards).
3. **High-Contrast Calm Surfaces Behind Numbers**: Critical numbers (`15`, `26`, `15%`) always sit over a solid dark or solid player-colored surface, never over multi-layered busy graphics.
4. **Real Layering for Portraits**: Player plates punch a true transparent hole for the avatar window. Render the avatar on a layer *behind* the plate PNG so the plate's own frame occludes overflow cleanly.
5. **Colorblind & Glanceable Redundancy**: Never rely on red-vs-blue hue alone. Pair color with explicit markers (`▶ TURN` badge on the active plate, `[X]` / `[O]` icon inside the bottom action banner, scale/contrast separation between active and inactive plates).
6. **Safe-Area Framing (16:9)**: Anchor all four corner HUD widgets to a uniform outer margin (`1.5%` horizontal, `2.4%` vertical) so the center 3D cube stays unobstructed.

## 2. Color Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| Ink Black | `#0B0C10` | Primary plate fill, text outlines, drop shadows, timer slash |
| Dark Slate | `#191C22` | Upper plate gradient top, secondary dark surfaces |
| Keyline White | `#FFFFFF` | Outer uninterrupted inner border (`2px`), primary text |
| P1 Crimson | `#E61E2A` (`#E8242E` -> `#9E0D17`) | Player 1 (`X`) plate, active glow, marker banner trim |
| P2 Cobalt | `#1878F0` (`#1E82F5` -> `#0A47A6`) | Player 2 (`O`) plate, active glow, solve banner trim |
| Accent Gold | `#FACC15` | `TURN` indicator, focus rings, low-time/KO accent, Shuffle slash |
| Shuffle Lime | `#84CC16` -> `#16A34A` | Secondary Shuffle phase slash |
| Reveal Cyan / Rose | `#22D3EE` / `#F43F5E` | Reveal phase energy slashes |
| Light Stage Field | `#FFFFFF` -> `#E6E9EF` | Subtle diagonal speed-slash stage backdrop |

## 3. Typography & Numerals

- **Display / Labels**: Heavy condensed italic sans (`Bahnschrift` / `Arial Narrow` / `Impact` fallback), uppercase for headers (`SHUFFLE`, `TURNS LEFT`, `TIME`, `PLACE YOUR MARKER`, `SOLVE THE CUBE`, `OPPONENT`, `UNRANKED`).
- **Sculpted Battle Numerals (`15`, `26`, `15%`)**: Heavy italic condensed numerals with `tabular-nums`, vertical metallic gradient (white top to cool silver bottom; warm gold-to-white on `WIN %` and low-time warning), thick `#0B0C10` outline, and hard offset drop shadow.
- **Italic Overhang Rule**: Always add slight right padding (`~0.3cqw`) on right-aligned italic labels (`OPPONENT`) so clipped containers never shave the final glyph.

## 4. Motion & Feedback Rules

- **Active Turn**: Active plate scales up slightly (`1.03`), plays a brief recoil pop on turn switch, and runs a slow diagonal sheen sweep (`5.6s` cycle); inactive plate steps down (`0.965`, `brightness(0.76)`, `saturate(0.62)`).
- **Action Banner**: Non-clipping `180ms` directional slide/scale entrance when switching between `[X] PLACE YOUR MARKER` and `[O] SOLVE THE CUBE`.
- **Timer (`15s` -> `0s`)**: Depleting fill inside the `TIME` bar snaps immediately on reset (no slow refill animation). At `<= 5s`, digits shift to gold-orange-red with a per-second scale slam; paused state displays a `PAUSED` micro-pill.
- **Low Turns**: Turns counter highlights in gold urgency at `<= 5` turns remaining.
- **Reduced Motion**: Respect `@media (prefers-reduced-motion: reduce)` by disabling continuous sheen and slam animations.

## 5. Exported Asset Catalog

All vector sources live in `assets/*.svg` with matching high-resolution transparent PNGs in `assets/png/*.png` (previewable in `assets.html`):

| Asset | PNG Resolution | Notes |
| :--- | :--- | :--- |
| `p1-plate` / `p2-plate` | `1920x576` | Exact horizontal mirrors; true transparent `15°` avatar cutout window |
| `avatar-mask-p1` / `avatar-mask-p2` | `512x512` | Matching `15°` alpha masks for clipping square Steam avatars in-engine |
| `mark-x` / `mark-o` | `512x512` | Metallic glowing player emblems |
| `timer-slash` | `1440x528` | Single jet-black diagonal Smash slash |
| `shuffle-plate` / `reveal-plate` | `1520x592` | `15°` bottom-left phase & turns plates (gold/green vs. cyan/rose) |
| `banner-callout` / `banner-solve` | `2560x344` | Centered `15°` bottom action ribbons (crimson/gold vs. cobalt/cyan) |
| `controls-plate` | `1520x480` | `15°` bottom-right controls footer plate |
| `bg-slashes` | `3840x2160` | 4K subtle light-stage diagonal speed-slashes |
| `avatar-p1.png` | `256x256` | Sample P1 avatar asset for the demo |

## 6. Extending This System to the Rest of the Game

When porting this style to the full RubiX-O UI:

- **Main Menu & Play Group**: Use `15°`-slanted jet-black row plates with crisp white keylines; active/selected row flips to P1 Crimson (`#E61E2A`) or vibrant highlight with a subtle recoil pop and white bold italic text. Keep the 3D Rubik's cube framed clean on the left with subtle `bg-slashes` behind it.
- **Matchmaking / Searching**: Reuse the `banner-callout` ribbon style for status (`SEARCHING FOR OPPONENT...`) with a slow diagonal sheen sweep and a `15°` `CANCEL` button.
- **Leaderboard / Settings / How To Play / Credits**: Frame page headers in a skewed black title ribbon with a crimson/gold right speed-shard, use `#0B0C10` / `#191C22` dark content cards with `2px` white keylines, and reuse the `15°` keycap badge style for controls in How To Play.
- **Replay / Post-Match**: Reuse the `GAME!` diagonal KO slash for match end, then transition to mirrored P1/P2 result plates showing final scores in sculpted battle numerals.
- **In-Engine Implementation Tip (S&box `MenuPainter`)**: Draw the exported `assets/png/*.png` plates as texture quads with `MenuPainter` rendering dynamic text (`CSEliot`, `WIN 15%`, `15`, `26`) and the Steam avatar layer *behind* the plate's transparent cutout window.

## 7. Git Branch Map

- **`option-a-ux-pass`** (current): Recommended baseline with full UI/UX polish pass (`c79ae67`).
- **`option-a-unified-geometry`**: Pre-UX-pass Option A (`ecc48c4`).
- **`option-b-cutout-collage`** (tag `option-b-winner`): Pinned stepped cutout-collage variant (`4e57a40`).
- **`main`**: Pre-option-split baseline (`d8fa56c`).
