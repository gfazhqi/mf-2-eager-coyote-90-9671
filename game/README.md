# Drift Horizon

An original 2D space-exploration browser game. Fly a ship through a procedurally
generated star system, mine resource nodes, dodge asteroids, and dock at a planet
to bank cargo and repair your hull.

## Run

Serve the `game/` folder over HTTP and open `index.html` (ES modules need HTTP,
`file://` will not load them):

    cd game && python3 -m http.server 8000
    # then open http://localhost:8000/

Pass a `?seed=` query param for a reproducible system:

    http://localhost:8000/?seed=my-seed

## Controls

- `W A S D` or arrow keys - thrust left / up / down / right.
- `Space` - undock from a planet.
- Fly into a cyan resource node to collect it (adds cargo + score).
- Touch an asteroid and you take hull damage.
- Get close to the ringed planet to dock: cargo is banked for score and hull repaired.

## Files

- `index.html` - canvas, HUD, and the module script tag.
- `src/main.js` - game loop: input, physics, collisions, dock logic, rendering.
- `src/world.js` - seeded RNG and the procedural star-system generator.
