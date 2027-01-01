# Town Builder

A relaxed medieval village builder for the browser. Grow a Town outward from its Castle, one randomly drawn Item at a time.

**Play it at <https://scottharrisondev.github.io/town-builder-game/>**

## Running it

```bash
npm install
npm run dev
```

Then open the address it prints.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the game locally and reloads on changes |
| `npm test` | Runs the tests |
| `npm run build` | Type-checks and builds into `dist/` |
| `npm run preview` | Serves the built version |

## Controls

| Action | Control |
|---|---|
| Place the Next Item | Left-click |
| Rotate it 60° | `R`, or `Shift` + `R` for the other way |
| Undo the last placement | `Ctrl`/`Cmd` + `Z`, or the button |
| Orbit | Right-drag |
| Pan | Middle-drag, or `W` `A` `S` `D` |
| Zoom | Wheel |

Items can go on any empty Hex right next to one already in the Town. The controls also appear in the game with each new Town, and from the **?** button at the top right.

Your Town is saved in the browser as you play.

## Publishing

Every change to `main` is tested, built and published to GitHub Pages by `.github/workflows/deploy.yml`.

## Credits

Models are from the [KayKit Medieval Hexagon Pack](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0) by [Kay Lousberg](https://www.kaylousberg.com), released under CC0.
