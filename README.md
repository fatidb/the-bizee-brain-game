# Bizee Brain

Realistic 3D mechanical puzzle boxes for the phone (Three.js, no build step).

## Controls
- **Turn**: drag empty space with one finger, or use two fingers; it turns on every axis. Twist two fingers to spin it in place, pinch to zoom (mouse: drag, wheel)
- **Triple tap** the chest or empty space: the nearest side faces you squarely; triple tap again for the start view
- **One finger on a part**: slide it along its groove
- **Tap**: press / turn / switch (binary actions)
- **Drag a loose object off the screen**: store it in the bag, then drag it from the bag onto the box

## Puzzles
1. The Clockmaker's Chest (3D assets made with Higgsfield: GPT Image 2.6 → Meshy v7 GLB)

## Difficulty
- **Apprentice**: one dial, unlimited hints.
- **Craftsman**: the dial needs a number engraved on the plate under the chest, 3 hints.
- **Master**: three dials, no hints, and the front keyhole is a trap: the real lock is on the back.

Best times are kept per difficulty in the browser. Intro and win films were made with Higgsfield (Seedance 2.0).

## Project layout
```
index.html, manifest.webmanifest   page and home-screen app settings
src/main.js, src/style.css         the game (plain ES modules, no build step)
assets/                            textures, models (glTF JSON), films
icons/                             home-screen icons
vendor/three/                      Three.js r170 and the three add-ons used (MIT)
tests/                             headless playthroughs (Playwright)
TODO.md                            what comes next
deploy/docker-compose.yml          VPS deploy
```

## Run locally
`python3 -m http.server` in this folder, then open http://localhost:8000.
Three.js r170 is vendored in `vendor/three` (MIT).

## Tests
Serve the folder on port 8099 (`python3 -m http.server 8099`), then run with Node and Playwright:
- `node tests/apprentice.test.js`: full Apprentice playthrough
- `node tests/master.test.js`: Master mode, fake front lock, real back lock
- `node tests/mobile-start.test.js`: emulated iPhone on a plain-http address, the menu starts a game
- `node tests/view.test.js`: free rotation and the triple-tap face / start view

## Deploy
`deploy/docker-compose.yml` runs on the VPS as the Docker project `bizee-brain` (port 8781). Restarting the project pulls the latest `main`.
