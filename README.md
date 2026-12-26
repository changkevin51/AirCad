# AirCAD

A spatial CAD sketching app: draw lines and closed outlines in millimetres on a 3D work plane, then extrude them into solids using a camera-tracked green keycap or the mouse. The browser owns the CAD model; Python tracks the green keycap and can export the model to FreeCAD.

<img width="806" height="524" alt="image" src="https://github.com/user-attachments/assets/2946dd32-e8eb-4c26-b05a-19cdebb4bbe8" />


## Requirements

- **Python 3.10, 3.11, or 3.12** (recommended for optional OAK-D support)
- **Node.js 18+** (to install and build the web UI)
- A webcam is optional. Without one, run with `--no-camera` and draw with the mouse.
- An **OAK-D S2** is optional. Depth tracking needs the extra package in `requirements-depth.txt` (`depthai==2.30.0.0`). The default install does not install DepthAI.

## Install

### Windows

Install Python from [python.org](https://www.python.org/downloads/) and tick **Add python.exe to PATH**. Install [Node.js 18+](https://nodejs.org/). Then double-click **install.bat**.

### macOS

Install Python 3.10–3.12 and Node 18+, then double-click **install.command** (allow it in System Settings if macOS blocks it the first time).

Alternatively from a terminal:

```bash
# macOS / Linux
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cd web && npm install && npm run build && cd ..
```

```bat
REM Windows
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
cd web && npm install && npm run build && cd ..
```

A macOS `.venv` copied onto Windows will not work; `install.bat` replaces it. Keep separate checkouts if you need both at once.

Optional OAK-D support (does not replace the base install):

```bash
.venv/bin/python -m pip install -r requirements-depth.txt
```

```bat
.venv\Scripts\python.exe -m pip install -r requirements-depth.txt
```

`install.bat` / `install.command` accept `--depth` to do that in one step. Do not install DepthAI 3.x; this project uses the v2 API.

## Run

Double-click **Start AirCAD.bat** (Windows) or **Start AirCAD.command** (macOS). The server opens http://127.0.0.1:8765/ in your browser.

```bash
# macOS / Linux
.venv/bin/python server.py
```

```bat
REM Windows
.venv\Scripts\python.exe -u server.py
```

Useful flags:

- `--no-camera` — skip the webcam; the mouse drives the cursor
- `--no-browser` — do not open a browser tab
- `--camera 1` — another webcam index
- `--source oak` — start with the OAK-D depth camera (`--target keycap`, `--color green`)
- `--tracking-debug` — write bounded JSONL diagnostics to `.runtime/depth-tracking.jsonl`
- `--port 8765` — HTTP port

If Windows or macOS asked for camera access on first launch, allow it and start the app again.

## Sketch a house

1. Press **1** for the top view and draw a closed rectangle: the floor (for example 4000 × 3000 mm).
2. Press **0** for the isometric view, then **Tab** until the plane preview shows **XZ Front**.
3. Hold **Space** starting on a floor border and draw the other three sides of the wall upwards: one continuous stroke completes against the shared border. You can also draw the three sides as three separately committed straight strokes — the third one assembles the wall.
4. **Tab** until **YZ Right** and repeat the same border-start stroke on a side border; do the same on the remaining borders (Tab back to **XZ** or **YZ** so the plane stands on that border) to raise the other walls.
5. Roof: hover a wall top corner, hold **Space** and draw a straight line to the opposite wall top. Vertex snaps connect the ends.
6. **A** switches to optional **Auto** mode, where the work plane follows the view and what you hover — a face interior, an edge, or a vertex. Check the plane preview before drawing and press **Tab** or **1 / 2 / 3** to pick a plane when the choice is ambiguous. The plane locks while you draw and never moves mid-stroke.
7. Press **L** to type an exact size (`4000` or `4000x3000`) for the selected, hovered, or last entity, **E** to export to FreeCAD.

**H** opens the same walkthrough plus the full key list.

## Draw a closed outline

Hold **Space** or left-drag around any simple closed shape. A closed loop that is even loosely rectangular — including round loops, rounded corners, and wobbly sides — squares up to a rectangle. Circles are not fitted. Fitted triangles stay as a dedicated triangle entity. Distinct concave outlines stay polygons. You can also draw the sides as separate lines whose endpoints snap together: the closed loop is then recognised and selectable as one outline. An outline must lie flat on one work plane and must not cross itself; holes are not supported.

Select any shape and press **M** to move it on the work plane, or **R** to scale it by dragging a corner while the opposite corner stays fixed. **Enter** (or **M** / **R**) applies the preview as one undoable edit. **Esc** cancels.

## Extrude with the green keycap

1. Draw a closed outline — one stroke, or separate endpoint-connected lines. New shapes are selected automatically. To select another shape, point inside it and press **S** or click it. The selected outline stays highlighted.
2. Press **Q** to start push/pull. The face most facing the camera is highlighted — hover another face of the same shape (while Space is released) or press **Tab** to switch which side you push/pull. **E** remains the FreeCAD export shortcut.
3. Hold **Space** and move the keycap to pull the highlighted face **out**, or back to push it **in**. Pulling a cap face sets the depth; pulling a side face moves that boundary edge. Grid snapping applies to the pull distance. If tracking is lost, the preview freezes; show the green keycap, release Space, then hold Space again to resume.
4. Release **Space** to pause. Reposition the keycap and hold **Space** again to continue. Hold **Shift** to orbit or **Ctrl** to pan even during a pull; the preview stays fixed while you move the view. Release the navigation key to continue pulling from the current position without a depth jump.
5. Press **Enter** or **Q** to apply, or **Esc** to cancel. **L** types an exact pull distance for the active face (`500`, `-250`, or `2 m`); **0** shows the result in isometric view. A zero-depth preview cannot be applied.

Without a webcam, use **Q**, then **left-drag** (or hold **Space** while moving) along the highlighted direction. Release to pause, then **Enter** to apply. Extrusion is one undoable edit; undo restores the outline. Select an existing solid and press **Q** to push/pull any of its faces. **L** on a solid edits depth with one value or, for rectangular bases, base size with `width x height`.

Extrusion supports any simple closed planar outline: triangles (as triangular prisms), concave shapes, and loops of endpoint-connected lines. Open paths, single lines, and saved circles cannot be extruded; circles remain loadable and renderable but are read-only.

## Measure and download solids

Select a completed solid to see its volume in mm³ and surface area in mm². These update when you commit dimension changes. To check the workflow, extrude a 40 × 30 mm rectangle by 8 mm. The inspector should show 9,600 mm³ and 3,520 mm².

Open **AirCAD** in the top bar and choose a download format. Both run locally in the browser and include every completed solid. Flat sketches are skipped and overlapping bodies remain separate.

- **Download STL (mm)** saves a binary mesh for a slicer. Import in millimetres. AirCAD checks each body's edges for closure and consistent winding after converting coordinates to 32-bit floats. It also compares each rounded mesh’s signed volume against the original profile area times absolute depth. Export stops if any solid loses or gains more than 1% of its volume. Moving the model closer to the origin can reduce rounding error.
- **Download GLB** saves a model for web viewers with one named node per solid. Translated copies with identical local triangle data share a single mesh. AirCAD converts from Z-up millimetres to Y-up metres.

### GLB size benchmark

Run `npm run test:ui -- size-benchmark` from `web/` with Playwright Chromium installed. The test exports a grid of identical L-shaped parts (20 triangles each), reloads the file with GLTFLoader and checks each part's name and world bounds to the nearest millimetre. Sizes are raw GLB bytes before transport compression.

| Parts | Original exporter (8665530) | Shared mesh |
| ---: | ---: | ---: |
| 1 | 2,356 | 2,428 |
| 10 | 20,060 | 3,140 |
| 100 | 198,684 | 10,428 |
| 1,000 | 1,996,348 | 85,132 |

At 1,000 copies, one mesh and 1,000 named nodes reduced file size by 95.7%. Each distinct shape still needs its own mesh. A single part can cost slightly more because its placement is stored separately.

## Controls

Keys stand in for pen buttons. Click the browser window first so it receives input.

### Pen buttons (hold)

| Key | Action |
| --- | --- |
| **Space** | Pen button 1 — hold to draw a line or any closed outline, release to commit |
| **Shift** | Pen button 2 — hold and move to orbit |
| **Ctrl** | Pen button 3 — hold and move to pan (Cmd is used for edit shortcuts on macOS) |
| **X / Y / Z** | Hold while drawing to lock to that world axis |

### Views and camera

| Key | Action |
| --- | --- |
| **1 / 2 / 3** | Top / Front / Right view (also pins the work plane to XY / XZ / YZ) |
| **0** | Isometric view |
| **5** | Orthographic / perspective |
| **F** | Fit the sketch in view |
| **= / -** | Zoom in / out around the cursor (or use the mouse wheel) |

Views glide smoothly into place, and releasing an orbit within about 6° of a view settles onto it.

### Work plane and snapping

| Key | Action |
| --- | --- |
| **A** | Automatic / manual work plane (auto picks XY / XZ / YZ from the view and what you hover) |
| **Tab** | Cycle work plane XY → XZ → YZ and pin it (A returns to auto; while extruding: switch the pushed face) |
| **G** | Grid snap on / off |

Nearby vertices, midpoints, and edges attract the cursor before the grid. A soft axis alignment (±16°) uses an exact edge intersection when possible, but will not keep a stroke floating beside a nearby line. A stroke drawn nearly parallel to an existing edge can adopt that edge's direction and length. X / Y / Z remain hard axis locks. Starting on an object snap moves the work plane through that point.

Roughly matching adjacent rectangles align along the entire shared border, with matching dimensions when the new size is close. Closed outlines can be messy — bowed sides, rounded corners, extra wiggles, and a sizable closing gap still snap to a clean rectangle. This works for closed outlines and continuous three-sided strokes; the preview shows the exact result before release. Clearly smaller attachments keep their partial border, and existing rectangles are never resized. Use L afterward for exact dimensions.

### Editing and tools

| Key | Action |
| --- | --- |
| **Ctrl+Z** / **Cmd+Z** | Undo |
| **Ctrl+Shift+Z** / **Ctrl+Y** | Redo |
| **Delete** / **Backspace** | Delete the selected, hovered, or last entity |
| **Ctrl+Backspace** / **Cmd+Backspace** | Clear the sketch |
| **Esc** | Cancel the current stroke / move / scale / extrusion, deselect, or close overlays |
| **S** | Select the shape under the cursor (or click) |
| **Q** | Start push/pull on a selected closed outline or solid; press again to apply |
| **M** | Move the selected shape on the work plane; press again to apply |
| **R** | Scale the selected shape from a corner; press again to apply |
| **Enter** | Apply the move, scale, or extrusion preview |
| **L** | Type a line length, rectangle size (W x H), or extrusion depth; mm/cm/m accepted |
| **V** | Speak a distance for the active line or face pull (recognizer picked in the voice panel) |
| **E** | Export to FreeCAD |
| **P** | Camera picture-in-picture |
| **H** | Help overlay |

### Depth camera (OAK-D S2)

Keep the camera **fixed, upright, and approximately level**. The browser maps camera millimetres after you set an origin; rotating the 3D view does not change that mapping.

| Control | Action |
| --- | --- |
| Input panel | Webcam / Depth camera / Mouse, Green keycap, scale |
| **O** | Set origin from a 400 ms stable capture (maps that pose to world 0,0,0) |
| **Shift+R** | Recenter mapping on the last committed endpoint |
| **F** | Fit a local workspace cube (about 400 mm physical × scale) |
| **Space** | Draw a line, rectangle, or triangle on the current work plane (assembled / shared-border still apply) |
| **G** | Optional XYZ grid (off by default in depth mode) |
| **X / Y / Z** | Hard axis lock in millimetres |

Depth drawing is always planar. In Auto mode the last-used plane is only a provisional reference (HUD: *decided by stroke*); the plane is chosen from the stroke direction after pen-down and then locked. Tab / 1 / 2 / 3 still pin a plane in Manual mode and force every sample onto it. Nearby vertices, midpoints, and edges attract the cursor before pen-down, with a 1.5× magnet at pen-down and pen-up. In-plane distance is used so stereo depth noise is less likely to miss a point on the plane. Straight strokes snap to an axis if the in-plane angle is under 30° or over 60°; between 30° and 60° the line is committed and you are prompted to type the exact angle (any finite angle is allowed). A stroke drawn near an existing line adopts that line's direction (parallel, or collinear if close enough); starting on an edge can snap perpendicular to it. Snapping uses the larger of 40 mm × scale and ~40 screen pixels. Default scale is 10 (1 physical mm = 10 model mm) and is remembered. Colour tracking prefers a textured/opaque tip — a bare LED often has no measurable stereo surface.

If you move or unplug the camera, press **Retry** and set the origin again. Calibration is not saved.

### Mouse (no webcam)

Move the pointer to drive the cursor. Left click selects; left drag draws (or adjusts depth in extrusion mode), right drag orbits, middle drag pans, wheel zooms toward the cursor (faster spin zooms faster).

## Coordinate system

Everything is in millimetres. The origin is `(0, 0, 0)`, **Z is up**. The work plane is one of XY (top), XZ (front), or YZ (right) and always passes through an anchor point (the origin until you snap or commit).

## Development

Serve the tracker without a camera and run Vite for hot reload:

```bash
.venv/bin/python server.py --no-camera --no-browser
cd web && npm run dev
```

On Windows use `.venv\Scripts\python.exe -u server.py --no-camera --no-browser`. Vite proxies `/ws` and `/api` to `http://127.0.0.1:8765`. Open the URL Vite prints (usually http://127.0.0.1:5173/).

`window.aircad` in the browser is the same command surface (`commands.setDimension`, undo, export payload) that a later voice/AI layer can call.

## Send a sketch to FreeCAD

Finish at least one shape, then press **E** in the AirCAD viewport. Every press exports a fresh millimetre snapshot to a new document in the running FreeCAD window, brings that window forward, and fits an isometric view. Lines become wires; rectangles and triangles become faces; rectangular extrusions and triangular prisms become closed solids. The current move, scale, or extrusion preview is included without committing it or changing undo history; a zero-depth extrusion preview is exported as a face. Close a measurement field before using the shortcut. Earlier FreeCAD documents remain unchanged when you draw more or export again.

The bridge looks for `FreeCAD` on `PATH`, the standard macOS app executable, and typical Windows install folders under Program Files. If FreeCAD is installed elsewhere:

```bash
# macOS / Linux
FREECAD_EXECUTABLE="/Applications/FreeCAD.app/Contents/MacOS/FreeCAD" \
  .venv/bin/python server.py
```

```powershell
# Windows
$env:FREECAD_EXECUTABLE = "C:\Program Files\FreeCAD 1.0\bin\FreeCAD.exe"
.\.venv\Scripts\python.exe -u server.py
```

Set `FREECAD_EXECUTABLE` to the executable (not the `.app` directory or a Windows install folder). An empty export means nothing has been committed yet.

## Tests

```bash
# macOS / Linux
.venv/bin/python -m unittest discover -s tests -p 'test_*.py' -v
cd web && npm test
```

```bat
REM Windows
.venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py" -v
cd web && npm test
```

Python tests use synthetic observations and never require a webcam. The TypeScript tests cover recognition, snapping, work planes, sketch history, measurements, face selection, and extrusion gestures including tracking loss. Python tests cover solid export validation and import as well.

## Troubleshooting

- **Camera does not open (macOS):** allow the app running Python (such as Terminal) under System Settings → Privacy & Security → Camera. Quit and reopen that app after changing permission.
- **Camera does not open (Windows):** allow camera access under Settings → Privacy & security → Camera, close other camera apps, or try `--camera 1`.
- **Browser shows “web UI is not built yet”:** run **install.bat** / **install.command**, or `npm install && npm run build` inside `web/`.
- **Keys do nothing:** click the 3D viewport so it has focus. If a measurement field is open, finish or cancel it first.
- **Plane is edge-on:** press **A** for auto, **Tab** or **1 / 2 / 3**, or orbit with **Shift**.
- **FreeCAD not found:** set `FREECAD_EXECUTABLE` as above and confirm `freecad_import.py` is beside `server.py`.
- **Depth camera will not start:** install `pip install -r requirements-depth.txt` (DepthAI 2.30.0.0), use USB3, and close `track-finger.py` if it still has the device.
- **Origin needed:** press **O** and hold still for about half a second. Unplugging the OAK invalidates calibration.
- **Missing Python packages:** run **install.bat** / **install.command**, or `pip install -r requirements.txt` in `.venv`.
- **Missing Node packages:** run `npm install` inside `web/`.



## Green keycap tracking

Both webcam and OAK-D inputs follow the green keycap center. Hold **Space** to draw or grab, press **S** to select, hold **Shift** to orbit or **Ctrl** to pan, and use **+ / −** to zoom. Mouse input remains available. A brief webcam detection gap freezes the current line without adding samples. While Space stays held, the same nearby keycap can resume it within 250 ms as one undoable edit. A longer loss, different identity, or remote recovery finishes the line at its last valid point; release and press Space again to start a new stroke. Active move, scale and face-pull previews pause until you release and re-grab.

The detector in `tracker/keycap.py` adapts the supplied `test/tracker.js`: dominant-green calibration, connected components, convex-outline centering, two-frame acquisition, and immediate rejection of missing, clipped, weak or implausibly displaced targets. `tracker/keycap-model.json` was calibrated from the supplied `IMG_6363.png` crop at x=35.5%, y=47%, width=23.5%, height=19%; the small reference fixture is in `tests/fixtures/green-keycap.png`. The attached folder is not needed at runtime.

The supplied tracking folder's pipeline is implemented with a coarse search (maximum 640 pixels on the long edge), followed by native-resolution outline measurement. Established targets are measured in a local crop first, keeping distant green objects out of the search. Acquisition tolerates frame intervals up to 300 ms, and the bounded movement gate scales with elapsed camera time. Invalid candidates are excluded before scoring so a clipped green background cannot hide an intact keycap. Missing measurements immediately stop CAD sampling; idle and briefly suspended line warnings wait 250 ms to avoid flashing on single-frame gaps.

Each webcam preview carries the measurement from its own captured frame. The browser paints that image and its independently smoothed dot onto one canvas, so newer CAD cursor packets cannot move the dot ahead of the displayed keycap. Preview delivery is capped at 30 fps; CAD measurements follow the camera rate. Both filters use camera timestamps instead of network-arrival timing.

Webcam smoothing is applied in viewport coordinates with at most one pixel of smoothing lag relative to the measurement. This bounds filter delay, not camera accuracy or latency. Similar green objects, motion blur and occlusion can still interrupt tracking. Keep the keycap visible and evenly lit. No hand model or model download is required. Images are processed locally and previewed in the local browser.

The legacy-named `track-finger.py` diagnostic also uses this shared green keycap depth tracker; Space sets its origin, C clears it, and Q exits.
