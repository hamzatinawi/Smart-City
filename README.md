# 3D Interactive Smart City (CSCI452 — Computer Graphics)

A modular **3D Interactive Smart City** simulation built with **Three.js (r170)** using pure HTML, CSS, and Vanilla ES Modules (`<script type="importmap">`). No Vite, Webpack, Node.js, or build tools are required—run directly with **VS Code Live Server** or any static HTTP server.

---

## Team Division (Nile University — CSCI452)

| Member | Module(s) | Key Files |
| :--- | :--- | :--- |
| **Hamza Ahmed Ismael** | Scene Setup, Expanded Environment, Day/Night & Motion-Sensing Lighting, Smart Parking, Monorail, Drones, Repo & Docs | `js/sceneSetup.js`, `js/environment.js`, `js/dayNight.js`, `js/main.js`, `README.md`, `index.html`, `style.css` |
| **Mohamed Amr Youssef** | Smart Buildings, Outer Districts, Smart Grid Conduits & Telemetry, Raycasting Selection & Phase 2 HUD | `js/buildings.js`, `js/interaction.js`, `js/ui.js`, `textures/` |
| **Lotfe Eissah** | Animated Vehicles (Cars, Buses, Ambulance), Adaptive Traffic Lights, Emergency Preemption, Pedestrians & Animation Loop | `js/vehicles.js`, `js/trafficLights.js`, `js/pedestrians.js`, `js/animationLoop.js` |

---

## Key Features

- **Expanded 180×180 Open City & Horizon:** Textured `180×180` city tile surrounded by a `1000×1000` meadow horizon, open avenues extending to the horizon, stone-paved sidewalks, and an airy perimeter tree border.
- **Smart Buildings & Live Smart Grid:** Skyscrapers, Hospital, Police & Fire Stations, Smart Mall, Data Center, Smart School, Smart Stadium, Botanical Conservatory, Power Plant (with spinning wind turbine), Residential Blocks, plus 4 outer Smart Districts (`Smart Innovation Hub`, `Smart Mobility Hub`, `Eco Vertical Farm`, `Smart Science Dome`). Dynamic Day/Night energy telemetry (`Generation`, `Consumption`, `Optimal` / `High Load`) and glowing orthogonal power conduits.
- **Solar-Canopy Smart Parking Hub & Smart Park:** 6-slot solar-roofed parking lot (4 sculpted cars, 2 free slots) with EV fast-charging stations, overhead red/green occupancy sensors, entry barrier gate, digital totem, and an adjacent Smart Park Plaza with an animated octagonal kinetic fountain and Smart Glass Bus Shelter.
- **Autonomous Smart Monorail & Flying Drones:** Elevated monorail loop with 2 gliding 3-car electric trains and 4 autonomous quadcopter drones patrolling above the skyline.
- **Realistic Traffic & Smart Pedestrians:** Sculpted cars, Smart Express transit buses with LED destination marquees, an Emergency Ambulance with flashing strobes and automatic intersection preemption, hooded traffic lights with walk signals, steel truss overhead dynamic status gantries, and articulated pedestrians obeying crosswalk signals.
- **Day/Night Lighting, Motion-Sensing Streetlamps & Smart Fog:** Atmospheric gradient sky dome, Sun/Moon/stars, ACES Filmic tone mapping, 28 gooseneck solar streetlamps (dimming to `0.4` at night and smoothly boosting to `2.5` when a vehicle or pedestrian is within `9` units), and smooth toggleable exponential Smart Fog synced with vehicle headlights.

---

## Project File Structure

```text
Smart-City/
├── index.html                  # Entry point, Three.js importmap, collapsible floating HUD
├── style.css                   # Full-screen canvas reset and HUD styling
├── README.md                   # Project overview, setup guide, and controls
├── textures/                   # Local asphalt, grass, building facade, emissive, and solar textures
├── tools/
│   └── generate_textures.py    # Script used to generate the building facade textures
└── js/
    ├── main.js                 # App entry point, system wiring, and animation loop
    ├── sceneSetup.js           # Scene, camera, renderer (ACES Filmic), OrbitControls, fogController, droneController
    ├── environment.js          # Terrain, roads, sidewalks, 28 streetlamps, parking lot, park, monorail, drones, clouds
    ├── dayNight.js             # Sky dome, Sun/Moon/stars, shadows, motion-sensing streetlights, Day/Night toggle
    ├── buildings.js            # All smart buildings, EV hubs, power conduits, dynamic Day/Night grid telemetry
    ├── interaction.js          # Raycaster building selection, highlight outline/ring, and camera focus
    ├── ui.js                   # Building Info card, Smart Grid telemetry, HUD controls, collapse toggle
    ├── vehicles.js             # Sculpted cars, buses, ambulance, collision prevention, headlight pools
    ├── trafficLights.js        # Adaptive signals, emergency preemption, crosswalks, overhead LED gantries
    ├── pedestrians.js          # Articulated pedestrians walking sidewalks and obeying crosswalk lights
    └── animationLoop.js        # Frame-rate independent animation loop (deltaTime capped at 0.1s)
```

---

## How to Run

Because the project uses ES Modules (`type="module"`) and loads local textures, serve it over a local HTTP server:

```bash
python -m http.server 5500
```

Then open `http://localhost:5500` in your browser (or use **VS Code Live Server**).

---

## Controls

- **Mouse (`OrbitControls`):** Left-drag to orbit, scroll wheel to zoom, right-drag to pan.
- **Click a building:** Highlights it, focuses the camera, and displays live stats in the **Building Info** card.
- **HUD Buttons:**
  - **Toggle Day / Night:** Switches lighting, sky dome, stars, emissive windows, headlights, and Smart Grid load.
  - **Switch Lights / Auto / Adaptive:** Manually toggle intersection signals or return to adaptive timing.
  - **Trigger Emergency Demo:** Dispatches the ambulance to trigger green-wave preemption.
  - **Drone View (`P`):** Starts/stops smooth aerial orbital patrol (automatically cancels on manual drag).
  - **Smart Fog (`F`):** Smoothly toggles heavy exponential fog and vehicle headlights.
  - **`−` / `+` button:** Collapses or expands the HUD overlay.
