# 3D Interactive Smart City (CSCI452 — Computer Graphics)

A modular **3D Interactive Smart City** built with **Three.js** using pure HTML, CSS, and Vanilla ES Modules (`<script type="importmap">`). No Vite, Webpack, Node.js, or build tools are required—open directly with **VS Code Live Server** or any static HTTP server.

---

## Team Division (Nile University — CSCI452)

| Member | Assigned Module(s) | Files |
| :--- | :--- | :--- |
| **Hamza Ahmed Ismael** | Scene Setup, Environment & Textures, Day/Night Lighting System, Repo & Docs | `index.html`, `style.css`, `textures/`, `js/sceneSetup.js`, `js/environment.js`, `js/dayNight.js`, `js/main.js`, `README.md` |
| **Teammate 2** *(add name)* | Smart Buildings, Raycasting Selection & Building Info HUD | `js/buildings.js`, `js/interaction.js`, `js/ui.js`, building textures in `textures/` *(hooked in `js/main.js` & `#building-info-panel`)* |
| **Teammate 3** *(TBD)* | Animated Vehicles & Traffic Light System + Traffic Controls HUD | `js/traffic.js` *(hooked in `js/main.js` & `#traffic-controls-panel`)* |

---

## Project File Structure

```text
Smart-City/
├── index.html            # Canvas entry point, importmap for Three.js, floating HUD
├── style.css             # Full-screen canvas reset and HUD styling
├── README.md             # Project documentation and setup guide
├── textures/
│   ├── asphalt.jpg       # Local road asphalt texture
│   ├── grass.jpg         # Local ground grass texture
│   ├── facade_glass.png / facade_concrete.png / facade_brick.png   # Building wall textures
│   ├── facade_*_emissive.png                                       # Lit-window maps used at night
│   └── solar_panel.png   # Solar panel texture of the power plant
├── tools/
│   └── generate_textures.py  # Python script that generated the building textures (original work)
└── js/
    ├── main.js           # App entry point, animation loop, teammate integration hooks
    ├── sceneSetup.js     # Scene, PerspectiveCamera, WebGLRenderer, OrbitControls, resize
    ├── environment.js    # Grass terrain, cross-intersection roads, sidewalks, 4 streetlamps
    ├── dayNight.js       # Ambient + Directional sun/moon shadows, streetlamp PointLights, toggle
    ├── buildings.js      # Skyscrapers, hospital, police station, smart power plant, residential blocks, lit windows, wind turbine
    ├── interaction.js    # Raycaster building selection, highlight outline and ground ring
    └── ui.js             # Building Info card shown in the HUD
```

---

## How to Run

> **Note:** Because the project uses ES Modules (`type="module"`) and loads local textures (`textures/*.jpg`), opening `index.html` directly via `file://` is blocked by browser CORS policies. Run it over a local HTTP server:

### Option 1: VS Code Live Server (Recommended)
1. Open the `Smart-City` folder in **Visual Studio Code**.
2. Install the **Live Server** extension (if not already installed).
3. Right-click `index.html` and select **"Open with Live Server"**.

### Option 2: Python Built-in HTTP Server
```bash
python -m http.server 5500
```
Then open `http://localhost:5500` in your browser.

---

## Controls

### Mouse / Camera Controls (`OrbitControls`)
- **Left-Click + Drag:** Rotate / orbit around the city
- **Scroll Wheel:** Zoom in and out
- **Right-Click + Drag:** Pan across the city

### UI Controls
- **Toggle Day / Night Button:** Switches between **Day Mode** (sky blue `0x87CEEB`, bright sunlight, streetlamps OFF) and **Night Mode** (dark night sky `0x0B1026`, dim moonlight, warm glowing streetlamps ON).
- **Click a building:** Highlights it (yellow outline and ground ring) and shows its name, type, function, energy usage and status in the **Building Info** card. Click empty ground to clear the selection.
- **Hover a building:** The mouse cursor changes to a pointer.
- **Night Mode:** Building windows light up and the wind turbine of the power plant keeps spinning.
