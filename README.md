# Bizzee Brain

Realistic 3D mechanical puzzle boxes for the phone (Three.js, no build step).

## Controls
- **Turn**: drag empty space with one finger, or use two fingers; it turns on every axis. Twist two fingers to spin it in place, pinch to zoom (mouse: drag, wheel)
- **Triple tap** the chest or empty space: the nearest side faces you squarely; triple tap again for the start view
- **One finger on a part**: slide it along its groove
- **Tap**: press / turn / switch (binary actions)
- **Drag a loose object off the screen**: store it in the bag, then drag it from the bag onto the box

## Puzzles
1. The Clockmaker's Chest: a laser-cut plywood puzzle box built in code. Engravings, wood and backdrop made with Higgsfield (GPT Image 2.6); key model via Meshy. Apprentice 12 steps, Craftsman 16, Master 24.

## Difficulty
- **Apprentice**: one dial, unlimited hints.
- **Craftsman**: the dial needs a number engraved on the plate under the chest, 3 hints.
- **Master**: three dials, no hints, and the front keyhole is a trap: the real lock is on the back.

Best times are kept per difficulty in the browser. Intro and win films were made with Higgsfield (Seedance 2.0).

## Languages
English and French. The first visit follows the phone's language; the EN / FR switch on the start screen changes it. Texts live in `src/i18n.js`.

## Project layout
```
index.html, manifest.webmanifest   page and home-screen app settings
gate.html                          access code page (private test)
aide.html                          how to add the game to the home screen (Android, iPhone), open without the code
src/main.js, src/style.css         the game (plain ES modules, no build step)
src/i18n.js                        English and French texts
assets/                            textures, models (glTF JSON), films
icons/                             home-screen icons
vendor/                            Three.js r170 + three add-ons, three-mesh-bvh 0.8.3 (all MIT)
tests/                             headless playthroughs (Playwright)
TODO.md                            what comes next
deploy/docker-compose.yml          VPS deploy
deploy/HTTPS.md                    domain + https plan (Caddy)
```

## Run locally
`python3 -m http.server` in this folder, then open http://localhost:8000.
Three.js r170 is vendored in `vendor/three` (MIT).

## Tests
Serve the folder on port 8099 (`python3 -m http.server 8099`), then run with Node and Playwright:
- `MODE=apprentice|craftsman|master node tests/playthrough.test.js`: solves a whole mode with real touches, step by step, and checks after every step that no part floats (`tests/floating.js`)
- `node tests/mobile-start.test.js`: emulated iPhone on a plain-http address, the menu starts a game
- `node tests/view.test.js`: free rotation and the triple-tap face / start view
- `BB_URL=<gated address> BB_CODE=<code> node tests/gate.test.js`: the access gate

## Deploy
`deploy/docker-compose.yml` runs on the VPS as the Docker project `bizee-brain` (port 8781). Restarting the project pulls the latest `main`.

While the game is in private test, nginx (`deploy/nginx.conf.template`) only serves the game to visitors who entered the access code on `gate.html`. The code is not in this repository: the VPS project's environment holds `BB_GATE_HASH`, the SHA-256 of `bizee-brain:` followed by the code in lower case (`printf 'bizee-brain:%s' "$CODE" | sha256sum`). Without it the site stays closed.
