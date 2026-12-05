# RubiX-O Smash Bros. Ultimate UI Demo

Self-contained local demo of the Super Smash Bros. Ultimate style HUD redesign with standalone exported SVG and high-res transparent PNG assets.

## Architecture

- **UI (`assets/` + `styles.css`)**: Real, standalone, exportable SVG and high-res PNG UI assets. See [UI-STYLE-GUIDE.md](UI-STYLE-GUIDE.md) for the full design system, tokens, asset catalog, and guidelines for applying this style to the rest of the game.
- **Game (`app.js` 3D cube)**: Faked locally to exercise mark placement, layer spins, turn switches, and timer states.

## Run Locally

- **Windows**: Double-click `start.bat` (or open `index.html` directly in any browser).
- **Linux / macOS**: Run `./start.sh` (or open `index.html` directly in any browser).

## Controls

- **Click front tiles** or press `Q W E / A S D / Z X C`: Place `X` or `O` mark, decrement turns, reset timer, switch active player (`PLACE YOUR MARKER` / `SOLVE THE CUBE`).
- **Drag the cube** or press `O P K L`: Spin cube layers / inspect 3D cube.
- **Click `DEMO`** (or press `Tab`): Toggle HUD state controls.
- **Click `ASSETS`**: Open `assets.html` to inspect and download each SVG and high-res PNG asset.
