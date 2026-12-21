[![Saltline 2.0 — Mina Rao watches a rescue helicopter approach the burning rig](screenshots/saltline.jpg)](https://play-saltline.gaurav-upreti.chatgpt.site/)

<p align="center">
  <strong><a href="https://play-saltline.gaurav-upreti.chatgpt.site/">Play Saltline</a></strong> &nbsp; · &nbsp;
  <a href="release/Saltline.html">Offline copy</a> &nbsp; · &nbsp;
  <a href="#controls">Controls</a> &nbsp; · &nbsp;
  <a href="#optional-online-leaderboard">Leaderboard</a> &nbsp; · &nbsp;
  <a href="#deployment-and-rebuilding">Build and test</a>
</p>

# Saltline 2.0

[![CI](https://github.com/G-aUr-aV/Saltline/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/G-aUr-aV/Saltline/actions/workflows/ci.yml)
[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-4B32C3)](https://deepwiki.com/G-aUr-aV/Saltline)

**Nineteen people are calling from a rig evacuated last winter. Captain Ward orders you to silence the signal. Then you recognize your sister’s voice.**

You’re Mina Rao, a coastal rescuer aboard Rescue Seven. Fight across a burning cargo deck, slip past patrols and take the helm in rough water. Across eight missions, the people you rescue and the evidence you recover shape four possible endings.

<p align="center">
  <a href="screenshots/dead-air.jpg"><img src="screenshots/dead-air.jpg" width="49%" alt="Dead Air — aiming down a reflex sight between burning shipping containers"></a>
  <a href="screenshots/cold-storage.jpg"><img src="screenshots/cold-storage.jpg" width="49%" alt="Cold Storage — the radar station above a snowbound coast"></a>
</p>

<p align="center">
  <a href="screenshots/pressure-hatch.jpg"><img src="screenshots/pressure-hatch.jpg" width="49%" alt="Below the Line — Noor looks through the pressure hatch"></a>
  <a href="design/whitewater.jpg"><img src="design/whitewater.jpg" width="49%" alt="Whitewater — steering the lifeboat through green lights"></a>
</p>

<p align="center">
  <a href="screenshots/air-support.jpg"><img src="screenshots/air-support.jpg" width="49%" alt="Whitewater — covering the lifeboat from the helicopter"></a>
  <a href="screenshots/crossing-fire.jpg"><img src="screenshots/crossing-fire.jpg" width="49%" alt="Crossing Fire — escorting the battery across the rescue ferry"></a>
</p>

## Play

Open the [public game](https://play-saltline.gaurav-upreti.chatgpt.site/) in a modern browser. Play with a keyboard and mouse, a controller or touch controls. No account or installation required.

**Offline** — On GitHub, open [Saltline.html](release/Saltline.html) and choose **Download raw file**. Open the saved HTML in your browser. A clone already contains **`release/Saltline.html`**. Offline play needs no installation, network or API key. If you have the previous edition open, reload the page. You can hear the distress call on the title screen.

**First run** — Choose **Tutorial**. Briggs will walk you through moving, looking, aiming, hitting both plates, reloading and switching on the radio. There is no time limit or incoming fire. Choose **Campaign on Rookie → Deploy** when you finish. The tutorial can be replayed without replacing a campaign save.

| Difficulty | What changes |
| --- | --- |
| Rookie | The default for a new game. One guard at first, generous aiming help, unlimited reserve rounds, faster healing and a rescue shield for you and the lifeboat. Follow the gold route. Use the on-screen **Face** prompt if you get lost. |
| Story | Smaller squads, guided routes, lower recoil and faster recovery. Your health can run out. |
| Regular | Full squads and standard handling. Crouch behind cover to heal, aim to peek and use supplies. |
| Veteran | More accurate fire, higher damage and less time to react. |

Change difficulty at the briefing or while paused. **Retry on Rookie** keeps the current checkpoint. Holdout and Crossfire have their own settings. Rookie still allows defeat in those modes.

### Controls

| Action | Keyboard and mouse | Standard gamepad |
| --- | --- | --- |
| Move and look | WASD and mouse, or arrow keys to look | Left and right sticks |
| Sprint | Shift | Press left stick |
| Jump or vault | Space, move forward to climb low cover | A |
| Crouch or slide | C, slide during a sprint | B |
| Fire and aim | Left and right mouse, or F and Z | RT and LT |
| Reload and switch | R and Q, or 1 / 2 / wheel to switch | X and Y |
| Grenade and melee | G and V | LB and press right stick |
| Use, collect or face a prompt | E | RB |
| Steer and change speed | A / D and W / S | Left stick |
| Pause | P or Escape | Menu |

On a phone, landscape gives a wider view. Drag the left stick to move and push to its edge to sprint. Drag on the right to look. The fire button also accepts drags. **Controls** adapts to the current input. If a browser blocks mouse capture, drag to look or use the keyboard. Losing focus pauses play. Disconnecting the active gamepad also pauses play.

### Field guide

<p align="center">
  <a href="screenshots/loadout.jpg"><img src="screenshots/loadout.jpg" width="49%" alt="Inspecting the Kestrel M4 and its attachments"></a>
  <a href="screenshots/training.jpg"><img src="screenshots/training.jpg" width="49%" alt="Aiming at a target in the training yard"></a>
</p>

- **Loadout** lets you turn and inspect a Kestrel M4 rifle, Marlin 9 submachine gun or Breaker 8 shotgun. Every kit includes an Osprey 12 marksman rifle. Equip a suppressor immediately, a grip at 350 XP or an extended magazine at 1,000 XP. Stealth missions automatically silence your primary.
- **Dead Air and Below the Line** — Take cover until you heal. Turquoise supply crates refill your health, ammunition and grenades. Answer the pressure hatch with two separate taps.
- **Silent Running and Cold Storage** — Crouch and avoid the red arcs on the radar. Cutting the lights shortens the patrols’ sight range. You can still finish after an alarm. At the receiver, press Use when the marks line up.
- **Whitewater** — Fire short bursts from the helicopter. When you take the helm as Noor, steer through nine pairs of green lights. A checkpoint separates the two sequences.
- **The Narrows and Crossing Fire** — Shoot the amber cores in order or disable them at close range. Choose who gets the helicopter. Travel inside the moving circle to escort the battery. Step away to fight and return to start it again.
- **Open Channel** — Hold the flight deck for three waves, then choose what to transmit. Three optional logs, one each on the cargo deck, in the pump room and on the flight deck, can unlock an extra choice. There are four endings.

### Beyond the campaign

**Mission select** opens individual chapters and their challenges without moving your campaign checkpoint. **More modes** includes Holdout, a wave survival game, Crossfire, a local six-combatant match against five bots with respawns and a three-minute or ten-elimination limit, and a firing range with free practice or a 45-second challenge. The clock starts on the first shot.

**Field records** keeps crew dossiers, ship logs, endings, radio transcripts and a Career page with ranks, nine commendations and statistics. You can listen again to recovered conversations. Challenges and best chapter times appear in Mission select.

### Campaign saves

Progress lives under `saltline.2` in the browser. On first launch, the game copies a previous `saltline.1` profile if it can see one. After that, opening Classic and playing either edition leaves the other edition’s progress alone. Earlier checkpoint and difficulty IDs remain valid. Continuing an old save resumes its chapter. Mission select lets you visit added chapters that occur earlier in the story. Separate browser profiles, local file paths, previews and published Sites can have separate storage. If storage is blocked, progress lasts for the current tab. The standalone game stays offline. Crossfire opponents are bots in both builds.

### Optional online leaderboard

The [server-backed build](online/README.md) adds **More modes → Leaderboard**. Before your first timed range, Holdout or Crossfire round, choose **Enable auto-save** or **Play privately**. Enter a public callsign or leave it blank for a generated one. Auto-save posts eligible scores when a round ends and keeps your best. Holdout also lets you pause and choose **End run → Finish run**. Changing difficulty during combat makes that run ineligible.

Open **More modes → Leaderboard → Callsign** to change your name on all boards or switch off future automatic submissions. Usernames are display labels and may repeat. Avoid personal details. Private players can still choose to post a single score from the results screen.

Use **Remove my score** in the same browser to withdraw your best from the selected board. Clearing site cookies loses access to that callsign and does not delete the score. Scores are client-reported, with server checks for plausible values. These are casual rankings.

### Graphics

**Settings → Renderer** shows the active path. Auto tries a suitable WebGPU or WebGL 2 adapter and can switch to software if acceleration is unavailable or persistently slow. The software rasterizer uses WebAssembly, with an equivalent JavaScript build when Wasm is blocked. Adaptive quality adjusts internal resolution while keeping the HUD sharp. Try Performance on a slow device. Changing renderer or quality may briefly show a mission card while shaders and geometry are prepared. Camera motion and rain can be reduced. The initial preference follows the device’s reduced-motion setting.

## Deployment and rebuilding

To host your own copy on ChatGPT Sites, build the project, then attach **`release/Saltline - Sites.zip`** and use the [handoff in SITES.md](SITES.md). The archive contains a single playable page at `dist/index.html` plus that guide. The standalone HTML and the HTML in the archive are byte-for-byte identical. The optional preview is a staged, frame-stepped edit of the game. It is separate from the playable download.

Use Node.js 24, npm and Python 3. From the root of a fresh clone or an extracted **`Saltline - Source.zip`**, run the following commands.

```sh
npm ci
npm run package
```

This builds the page, tests the game and generates the standalone HTML and both ZIPs in `release/`. It checks every archived file against its input. `npm run build` is enough to refresh `dist/index.html` during development. Open that file instead of the source template. Art, fonts, GLBs, compiled rasterizer and audio are included. The optional film, Blender exports and voice regeneration are described in [ART.md](ART.md).

## Independent checks

1. In a fresh profile, complete the tutorial. Start Rookie and activate the first relay. Pause, return home, reload and check **Continue campaign**.
2. Open **More modes → Firing range**. Hit a moving target and check that the timed score starts on your first shot. Return home and confirm that your original campaign checkpoint is still offered.
3. Open **Mission select**, choose a different chapter and try a challenge. Check that the regular campaign still resumes where you left off.
4. Test the actual published Site again after uploading. In an embedded preview, try keyboard-only play and drag aiming. In a direct browser tab try mouse capture.

The browser suites use Chrome or Chromium. Set `CHROME` if the executable differs from `/usr/bin/google-chrome`. Build before running them from the project root. Browser profiles are disposable. Some tests write screenshots under `design/`.

| Command | What it checks |
| --- | --- |
| `npm test` | GLB structure, expected parts, animation tracks, bundled voice files, 11 deterministic campaign runs and targeted movement, recovery, navigation, progression, decision and mode tests. |
| `npm run test:browser` | Desktop, touch, loadouts, Classic migration and save isolation, recovery, radio, endings, restricted iframe, simulated controller, six tutorial lessons and 80 result layouts. Some scenes use seeded saves or a private layout fixture. |
| `npm run test:distribution` | A packaged standalone page without storage, pointer lock or Wasm. Decodes every radio clip and checks playback of the optional film if present. |
| `npm run test:saves` | Restarts Chrome with the same disposable profile. When the previous edition is available under `release/Classic` or through `CLASSIC`, also checks upgrading in place and playing both editions. |
| `npm run test:modes` | Range scoring, bot match and rematch, replay save isolation, difficulty changes and persistence. |
| `npm run test:campaign -- rookie` | A fresh eight-chapter Chrome run. Substitute `story`, `regular` or `veteran`. A temporary copy exposes state to an observer. A scripted player sends keyboard and mouse events, collects all three logs, chooses an ending and checks the saved career after reload. |
| `npm run test:graphics -- webgl` and `npm run test:graphics -- webgpu` | Real backend selection, rendered pixel variety, weapon inspection, aiming, reload, scope, changing quality and restarting. The WebGL check also deliberately loses its context. Requires the named backend. |
| `npm run test:compat` | Chrome, Firefox and WebKit, including offline loading, audio decode, nonempty frames, input, orientation and persistence. |
| `npm run test:performance` | A synthetic rotating view of an eleven-guard Holdout wave. Reports delivered frames and frame-time percentiles for both software paths. Compare devices at the same settings. |

The optional compatibility suite uses Playwright browser binaries. Install them with `npx playwright-core install webkit firefox` on a development machine with the corresponding runtime libraries. For one engine, use `npm run test:compat -- firefox`, for example. The graphics tests accept a final `emulated` argument for a disposable Linux Chrome process with SwiftShader and Mesa Vulkan. Those flags are confined to the tests.

## Source map

- `src/main.js` coordinates input, screens, saves and frame scheduling. `src/game.js` runs movement, combat and objectives. `src/operation.js` defines the mission order independently of stable save IDs.
- `src/balance.js`, `src/training.js` and `src/guidance.js` define difficulty, practical training and optional routing. `src/guards.js`, `src/tactics.js` and `src/matches.js` implement combatants, cover, movement, team behavior and practice modes.
- `src/world.js`, `src/landmarks.js`, `src/geometry.js` and `src/models.js` build environments and equipment. `src/cinema.js`, `src/chase.js` and `src/helm.js` choreograph camera movement and the vehicles.
- `src/engine.js` sends the same simulation and geometry to the two rendering paths. `src/graphics.js` selects the renderer. `src/enhanced.js`, `src/surfaces.js` and `src/cast.js` provide the Three.js implementation, textures, shadows and glTF character rigs.
- `src/render.c` compiles to `assets/core.wasm` and is translated into `src/portable.js` by Binaryen. To change the software renderer, use Zig 0.14.1 and run `ZIG=/path/to/zig npm run renderer` in a POSIX shell, then rebuild.

## Credits and licensing

[Art and sound notes](ART.md) cover the original artwork, synthesized voices and production tools. [Third-party notices](licenses) cover the fonts, Three.js and Binaryen. The repository includes no separate license for the original game code or assets.
