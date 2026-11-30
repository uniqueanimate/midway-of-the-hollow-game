# Midway of the Hollow

A first-person 3D horror-puzzle game that runs entirely in the browser. No installs, no accounts, no servers — just open the page and play.

You are a former pier electrician, called back to a seaside amusement pier that burned down in 1987. Something is still walking it: **the Calliope**, the pier's carousel organ fused into a brass, many-limbed creature that **hunts by sound**.

![Title screen](screenshots/01-menu.jpg)

---

## Features

- **7 rooms per site**, each with its own puzzle: levers, carried electrical charge, a procedurally generated maze, a mirror-and-beam puzzle, a poster code, long-range valve pulls, and a final chase.
- **4 selectable sites** — Grimsby's Pier, Metro · Vashti Central, The Marrow House, New Kestrel. Each has its own materials, props, lighting, room names and intro.
- **3 difficulty levels** and **4 optional challenge rules** (No Lamp, Quiet Feet, No Hiding).
- **A creature that listens.** Every action makes noise. It investigates, chases, loses you, and remembers where you hid.
- **Survival tools**: hide in lockers and hold your breath, throw bolts to distract it, sprint — but stamina runs out.
- **Autosave** with a Continue prompt, per-site best records, and an end-of-run rank.
- **Runs offline** — Three.js is vendored locally, and every texture and sound is generated in code.

| | |
|---|---|
| ![The Turnstile](screenshots/02-the-turnstile.jpg) | ![Metro](screenshots/03-metro.jpg) |
| ![The Calliope](screenshots/04-the-calliope.jpg) | ![Mobile](screenshots/05-mobile.jpg) |

---

## Play

### Desktop
| Input | Action |
|---|---|
| `W` `A` `S` `D` | Walk |
| Mouse | Look |
| `Shift` | Sprint (fast, very loud) |
| `Ctrl` / `C` | Crouch (quietest) |
| `Space` | Jump · hold breath in a locker |
| `E` | Use / hide |
| Left click | Fire the Reach (grab · grapple · charge) |
| Right click / `Q` | Swap tip — Hook ↔ Spark |
| `F` | Wrist lamp |
| `G` | Throw a bolt |
| `Esc` | Pause · `M` Mute |

### Mobile
Left stick to move, drag the right side to look, and the on-screen buttons: **REACH · USE · TIP · LAMP · THROW**. Play in landscape; fullscreen turns on with your first tap.

---

## Run it locally

No build step. Any static server works:

```bash
# from the repository root
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk also works, but a local server is closer to how it behaves online.

---

## Deploy to GitHub Pages

1. Create a new repository and push these files to the default branch:

   ```bash
   git init
   git add .
   git commit -m "Midway of the Hollow"
   git branch -M main
   git remote add origin https://github.com/<your-user>/<your-repo>.git
   git push -u origin main
   ```

2. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, then pick **`main`** and **`/ (root)`**. Save.
3. Wait a minute. The game is live at `https://<your-user>.github.io/<your-repo>/`.

`.nojekyll` is included so GitHub serves the files as-is without Jekyll processing.

---

## Project structure

```
index.html            all markup: HUD, terms, menus, dialogs
css/style.css         every style, including the responsive/mobile layout
js/engine.js          renderer, procedural textures, synthesised audio, input, interaction
js/world.js           zone grids, prop builders, the seven room builders
js/game.js            player controller, creature AI, puzzles, main loop
js/fx.js              sky dome, lightning, glow sprites, dust, mobile quality
js/fullscreen.js      automatic fullscreen + orientation lock
js/save.js            autosave, Continue screen, rank
js/tension.js         stamina, lockers, breath, proximity dread, scares
js/sites.js           the four sites, difficulty levels, theme decoration
js/storage.js         storage with cookie/memory fallbacks
js/extras.js          surface noise, throwable bolts, challenge rules, best records
js/villain.js         the Calliope's arms, jaw, eyes and hunting behaviour
vendor/three.min.js   Three.js r160 (MIT), vendored so the game runs offline
screenshots/          images used in this README
```

Load order matters — the scripts at the bottom of `index.html` are intentionally in dependency order.

---

## Technical notes

- **No assets.** Textures are drawn on `<canvas>` at runtime; every sound is synthesised with the Web Audio API.
- **Grid-based level geometry.** Rooms are ASCII maps; walls are instanced meshes and collision is a grid lookup, which keeps movement and pathfinding cheap.
- **The creature pathfinds** with breadth-first search over the same grid, and reacts to a noise value rather than to the player directly — that is what makes stealth work.
- **Saving** uses `localStorage`, falls back to cookies, then to memory, and tells the player when a browser refuses to store data.

---

## Credits

- Built with [Three.js](https://threejs.org/) r160 — MIT licensed, used unmodified with its license banner intact. Full notice in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Every location, character, puzzle and line of story in this project was created for it. All content and code are original work.

## License

MIT — see [LICENSE](LICENSE).
