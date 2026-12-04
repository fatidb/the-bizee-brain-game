# Bizee Brain

Realistic 3D mechanical puzzle boxes for the phone (Three.js, no build step).

## Controls
- **Two fingers**: turn the object, pinch to zoom (mouse: drag empty space, wheel)
- **One finger on a part**: slide it along its groove
- **Tap**: press / turn / switch (binary actions)
- **Drag a loose object off the screen**: store it in the bag, then drag it from the bag onto the box

## Puzzles
1. The Clockmaker's Chest (3D assets made with Higgsfield: GPT Image 2.6 → Meshy v7 GLB)

## Run locally
`python3 -m http.server` in this folder, then open http://localhost:8000.
Three.js r170 is vendored in `vendor/three` (MIT).
