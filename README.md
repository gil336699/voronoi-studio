# Voronoi Studio

Voronoi Studio is a browser app for designing Voronoi patterns to make things with. Pick a sheet size and shape, or import your own outline from an SVG, choose how many cells and how they're placed, shape them with gradients (including one from your own photo or drawing), stretch them into long cells that can follow a flow, split them with veins like an insect wing or a leaf, and relax them, and drag, add or erase cells by hand. Then export them at real size: a laser-ready SVG or a DXF for cutting, or an SVG or PNG for artwork. It rebuilds and extends Gil's Voronoi Lab.

**Use it online:** https://gil336699.github.io/voronoi-studio/

![Voronoi Studio in use: random points relax into even cells, a radial gradient makes cells smaller toward the centre, the cells become holes, a cell is dragged by hand, a leaf-shaped SVG outline with a hanging hole is dropped in and filled, and a laser SVG is exported.](docs/demo.gif)

[Watch the demo as a video](https://github.com/gil336699/voronoi-studio/releases/download/v1.1.0/voronoi-studio-demo.mp4) (MP4, 1920 × 1200, 22 seconds).

Everything runs in your browser. Your designs, files, pictures and what the camera sees stay on your computer.

## Run

Requirements: Node.js 22.12 or newer and a current desktop browser.

```bash
npm install
npm run dev
```

Open the address Vite prints, normally `http://localhost:5173`.

To build static files you can host anywhere, run `npm run build`. The site is written to `dist/`. Preview it with `npm run preview`.

## Publish

Each push to `main` runs lint and the tests, then builds the app and publishes it to GitHub Pages through `.github/workflows/pages.yml`. The site is live a few minutes later. If a check fails, the live site stays as it was. The build uses relative paths, so `dist/` also works on any other static host, in a subfolder, or on a custom domain.

## Layout

The sheet fills the window, and the controls float above it on translucent glass, in the style of Apple's Liquid Glass. The look follows the system's light or dark appearance, and its Reduce transparency and Increase contrast settings. In Windows contrast themes, buttons, switches and sliders are drawn in the theme's own colours.

- **Top left.** The app name and the **?** button for shortcuts and the quick start.
- **Left panel.** Four tabs: **Pattern** (cells, placement, gradient, stretch, veins, relaxation), **Sheet** (size, units, shape or imported outline, border), **Style** (Lines or Holes, colours) and **File** (project, **Ready to cut?** and exports). A dot on Pattern means hand edits are holding back new settings; a dot on File means unsaved changes.
- **Above the sheet.** Tools (Move, Add, Erase, Pan, and Move picture with a Picture gradient) on the left. Sites, Edges or Holes, Delaunay, Picture (with a Picture gradient), and zoom on the right. A caption explains the current tool.
- **Below the sheet.** The action dock: **Generate**, **Relax**, **Auto-relax**, the status, and Undo and Redo.
- **Right panel.** **Measurements**: sheet size, cells, holes, average cell size, size variation (how much the cell areas differ), the narrowest hole or shortest edge, and the total length of the cuts in the cut files.

Narrower windows show tool and action buttons as symbols only. On tablets the sheet sits on top with both panels below it. On phones everything is in one column, and pinching zooms.

## Help in the app

- **Hover any control**, or move to it with Tab, to see a one-sentence description and its keyboard shortcut. Unavailable controls say why, for example why the cell count is locked when you set the spacing yourself.
- **Measurements with a dotted underline** explain themselves on hover. Descriptions need a mouse, trackpad or keyboard; touch screens don't show them.
- **Ready to cut?** rows on the File tab light their problems up on the sheet when you point at them, and their tooltips say what to change.
- **A number past a field's limit** is set to the nearest value allowed, and the field says so for a few seconds.
- **Quick start** shows three steps on the first visit. Reopen it from the **?** button, which also lists every shortcut.

## Workflow

1. **Sheet.** Choose a preset such as a 200 mm tile, A4, a 12 × 12 in laser sheet or a Ø 100 mm coaster, or type a size. Choose Rectangle or Ellipse and a border. Or press **Import SVG shape…**, or drop an SVG on the window, to fill your own outline; outlines inside it become holes.
2. **Pattern.** Set the number of cells and the placement. Add a density gradient for cells that get smaller toward one side, the centre or the edge, or where a picture of yours is dark: choose **Picture**, or drop a photo on the window. Turn up **Stretch** for cells that grow longer in one direction, or along a flow: rings round a centre, waves, swirls, noise, the veins or a picture's contours.
3. **Relax.** New patterns get a few relaxation steps. Press **Relax** for more, or **Auto-relax** to keep going until you stop it. While it's on, change the cell count, placement, gradient or sheet and watch the new pattern relax, or drag a point and watch the cells around it follow; the point stays under the pointer until you let go. Once the points settle it waits for your next change. Stop, Undo, Redo, New and Open turn it off.
4. **Edit by hand.** Drag points to move cells, Alt-click (or the Add tool) to add one, Shift-click (or the Erase tool) to remove one. A press only becomes a drag once the pointer has moved 4 px (8 px with a finger), so a click on a point moves nothing. Once points are edited by hand, pattern settings wait for **Apply settings…** so your edits aren't lost by accident.
5. **Style.** **Lines** draws each edge once. **Holes** cuts each cell out, leaving a web of material, with rounded corners and a smallest-hole limit.
6. **Check, save and export.** **Ready to cut?** on the File tab checks the design against your laser's kerf and your material's smallest web and smallest feature, and shows where any problem is. **Save** writes an editable `.voronoi.json` project with every point. **Laser SVG** and **DXF** are for cutting; **SVG** and **PNG** are for artwork.

The app asks before New, Open, Generate or Apply settings would replace unsaved work or hand edits, and Undo can bring the previous design back. Only real changes count as unsaved: a project you've just opened or saved stays saved through clicks on points and choices of the option already chosen. The current design is also kept in the browser, so it comes back after a reload or a crash. The copy is updated a moment after each change, at least every 2 seconds while Auto-relax runs, and when the tab closes. Each tab keeps its own design, so two tabs don't overwrite each other; a new tab opens the latest one. If the browser has no room for the copy, the app says so and asks before you close the tab. Save waits for a pattern that's still updating, so the file always holds what the settings say.

## Features

Every variation, side by side. Each tile is the same round 200 mm panel of 800 cells, made in the app and saved with its own SVG export, with one setting changed.

[![Every variation, side by side: 31 Voronoi patterns from Voronoi Studio, each the same round 200 mm panel with one setting changed, in six families. Placement: random, even, hex, square and relaxed. Density gradient: linear, radial, radial toward the edge, and a picture of a spiral. Stretch: one direction, rays, spiral, rings, saddle, waves, swirl grid, noise, swirling noise, along the veins and along the picture. Veins: wing, leaf, leaf with loops, leaf from the centre, and a lacewing's imported veins tapering from the base. Sheet: a rectangle and an imported leaf outline with a hanging hole. Cell style: holes, filled holes, walls that follow cell size, and sites with their Delaunay triangles. At the top, a gold panel cut like a skeleton leaf.](docs/variations.png)](docs/variations.png)

The table as a [vector PDF](https://github.com/gil336699/voronoi-studio/releases/download/v1.12.2/voronoi-studio-variations.pdf) zooms and prints sharp. The lacewing's primary veins are redrawn from Hoffmann et al., *PNAS* 2018, figure 4B.

### Placement

| Placement | What it does |
| --- | --- |
| Random | Points land anywhere. Cells vary in size and can clump. |
| Even | Poisson-disk sampling: points keep a minimum distance, so cells are even but organic. |
| Hex | A honeycomb grid. Jitter loosens it. |
| Square | A square grid. Jitter loosens it. |

With **Auto spacing** on, the spacing follows the cell count. Turn it off to set the spacing yourself; the count then follows the spacing.

### Imported shapes

Any closed outline in an SVG can be the sheet: a logo, a lamp shade, a pill-shaped panel with a mounting hole. The pattern fills it, and the border runs round the outside and round every hole.

| What | How it works |
| --- | --- |
| What's read | Paths, rectangles (rounded too), circles, ellipses and polygons, with their transforms. Curves are flattened to within 0.02 mm, or 1/20,000 of the drawing's size when that's finer (0.002 mm for a 40 mm drawing), and keep their leftmost, rightmost, top and bottom points, so the size comes out exact and a small drawing stays smooth when it's made bigger. Points are kept to 0.1 µm. Open lines become the design's veins (see Imported, under Veins). |
| Holes | Outlines inside other outlines are holes, the way laser software reads nested cut lines. Overlapping outlines cancel where they overlap. |
| Separate pieces | Every piece gets its share of cells, such as each letter of a logo. Even placement grows outwards from its points, so it starts again in any piece it can't reach. A border shrinks every piece, so thin letters can disappear; use a small or zero border for lettering. If the border leaves nothing, the status and the Sheet tab say so. |
| Small or thin shapes | A border made for a bigger sheet can leave no room: 5 mm leaves 1 % of a 44 × 18 mm wing. When importing a shape would leave less than a third of it for cells, the border is lowered to the widest round number, in your units, that leaves at least half. The status and the Sheet tab say so, one Undo takes back the shape and the border together, and you can type another border at any time. Shapes with enough room keep yours. |
| Too many cells for a small shape | 300 cells on a 30 × 8.6 mm wing are all under 1 mm wide, too small to cut. When the average cell of an imported shape would be smaller than your material allows, the cells are lowered to a round number that's about 1.6 times that size, 40 for that wing. The size needed is the smallest web in Lines style, and the web plus the smallest hole or feature in Holes style. The Sheet and Pattern tabs say so, with a button that gives you your own number back, **Use 300 cells**, and one that returns. Any number can be set at any time, and once you've asked for more, the shapes you import next keep your number. A sheet size picked from the presets brings back your own border and cells. All of this is saved with the design, so it's still there after a reload. With Auto spacing off, the spacing sets the count, so nothing changes. |
| Pictures | When Illustrator can't write a shape's look as SVG (a freeform gradient, a mesh or an effect), it saves a picture of the shape trimmed by a clipping mask. A file like that, with no closed outlines of its own, gives the mask's outline instead, placed where the mask is used, and the app says so. A picture with no mask can't be used; the app says how to fix it in Illustrator. |
| Size | Taken from the file's width and height. A file that doesn't give them is read at 96 units per inch, the web standard, or 72 if it looks like it came from Illustrator. The Sheet tab says when it had to assume, so check the size there. |
| Resizing | Width and height keep the shape's proportions. Swap is off, since it would stretch the shape. |
| Cut files | The shape's holes are cut with the other inner cuts, ahead of its outside edge. |

Where a cell wraps right round a hole in the shape, the app leaves a bridge of web through it, so the frame round that hole stays joined to the sheet.

### Density gradient

| Gradient | What it does |
| --- | --- |
| None | Cells are about the same size everywhere. |
| Linear | Cells get smaller toward a direction (0° is right, 90° is up). |
| Radial | Cells get smaller toward the centre, or toward the edge. |
| Picture | Cells get smaller where a picture is dark, or where it's light. |

**Strength** is how many times smaller in area the smallest cells are than the largest. Relaxation keeps the gradient.

### Picture gradient

Choose **Picture**, or drop a picture on the window, and the cells follow it: small where it's dark, large where it's white. A faint copy shows behind the cells; the **Picture** button above the sheet, or key 4, hides it. To place it by hand, choose the **Move picture** tool (M): drag the picture to move it, or drag a corner to resize it while the opposite corner stays put. Each drag is one Undo step.

| File type | How it opens |
| --- | --- |
| JPG, PNG, WebP, AVIF, GIF (first frame), BMP, ICO | The browser decodes it. Phone photos are turned upright from their EXIF orientation. |
| HEIC and HEIF (iPhone photos) | Safari decodes it. Elsewhere the app loads a HEIC decoder (libheif, about 0.8 MB compressed) the first time one is opened. |
| TIFF (8 or 16 bit, uncompressed, LZW or Deflate) | Safari decodes it. Elsewhere the app loads UTIF and its inflater (about 40 kB compressed). A TIFF with several pages uses the largest. |
| SVG | Drawn as a picture. Dropping an SVG asks whether it's the sheet shape or the density picture. |
| JPEG XL | Only where the browser reads it: Chrome 155, Firefox 158 and Safari 17 or newer. |

Photoshop files and PDFs aren't read; the app says to export a JPG or PNG. Transparent parts, and the paper around a fitted picture, count as white.

| Control | Effect |
| --- | --- |
| Strength | How many times smaller in area the cells in the darkest part are than in white (1–20×). At 20× cells are about 4.5× narrower. |
| Small cells at | Dark parts get the small cells, like ink, or light parts do. |
| Contrast | Spreads the mid-greys apart (up to +100 %) or brings them together (down to −100 %). The darkest and lightest parts are always stretched to black and white first. |
| Softness | Blurs the picture by about this distance first: softens hard edges, and turns a line drawing into cells that shrink near its lines. |
| Picture size | **Fit** starts from the whole picture, centred; **Fill** starts from the picture covering the sheet, cutting off what doesn't fit. |
| Scale | Resizes the picture about its centre, from 10 to 400 % of the Fit or Fill size. Around a smaller picture counts as white paper. |
| Move right, Move down | Moves the picture's centre from the sheet's centre, in the sheet's units (negative moves it left or up). **Reset size and position** goes back to 100 % and centred. |

The picture is kept in the project at up to 512 × 512 pixels in grey, about 260 kB, so a project opens with the same picture and the same pattern anywhere. Pattern settings, including the picture, wait for **Apply settings…** after hand edits, like the other gradients.

What to expect: a cut sheet has to be covered with cells, so white gets the largest cells, not none, and the picture reads as a soft halftone. Logos, lettering, silhouettes and high-contrast photos read best. Gil's test portrait reads well at 3,000 cells as Holes and at 5,000 as Lines, at 16×.

### Stretch

**Stretch** makes cells longer in one direction, like wood grain, bone or a dragonfly wing. Each point measures distance with the same ellipse instead of a circle, so with **Amount** at 3× relaxed cells are about three times as long as they are wide, along **Direction** (0° is right, 90° is up). Edges stay straight, so holes, rounded corners and cut files work as before. It works with every placement (a stretched honeycomb with Hex), every gradient including Picture, and imported shapes.

**Follows** chooses what the stretch follows. Each choice has its own controls:

| Follows | What cells do |
| --- | --- |
| One direction | All stretch the same way, along **Direction**. |
| Around a centre | Point out from **Centre X**, **Centre Y** like rays (**Turn** 0°), wrap round it in rings (90°), or spiral in between. |
| Saddle | Come in along **Direction** and leave at right angles to it, round the centre. |
| Waves | Run along **Direction**, swinging from side to side: **Waves** in a length equal to the sheet's longer side, **Swing** degrees each way. |
| Swirl grid | Follow a grid of swirls, each turning the other way from its neighbours (**Swirls** along the longer side). |
| Noise | Follow directions that wander smoothly; **Detail** sets how often they turn, and **New flow** picks another field. |
| Swirling noise | Follow eddies that wrap round each other, like smoke or marbling, with **Detail** and **New flow**. |
| Along the veins | Flow along every vein and turn smoothly from one vein to the next, across the whole sheet, the way wood grain bends between knots. Where veins meet at a steep angle, cells stay round in a small patch. Needs veins on. |
| Along the picture | Run along the density picture's contours, where dark meets light, and stay round in flat areas. Needs a picture, though the gradient itself can be off. |

With a field, each place has its own ellipse, turned to follow it. Cells tile the sheet exactly and never cross themselves; their walls are straight, with a slight bend where the field turns sharply. In testing, 1,200 relaxed cells at 3× lined up within 1.1–1.8° of the field, and were about as even in size as with one direction. A field that turns faster than cells that size can follow, such as a vortex's eye, a swirl's centre or busy noise with few cells, leaves the cells there round. The hint under the controls says how much of the sheet follows the field, and when that's under 60 % it suggests lowering the detail or adding cells. With Along the veins, cells follow the veins on 89 % of a 200 mm sheet with 1,200 cells and eight Leaf loops, and on 99–100 % with Wing or open Leaf veins.

Long cells leave long, thin webs between them, so a stretched panel is stiffer along the stretch than across it, and thin webs can break; in Holes style, check the narrowest hole in the measurements. With Stretch on, **Minimum spacing** is the spacing before stretching: points end up farther apart along the stretch and closer across it.

### Veins

**Veins** split the sheet into regions, and each region gets its own cells, as an insect wing's main veins divide it (Hoffmann et al., *A simple developmental model recapitulates complex insect wing venation patterns*, PNAS 2018). No cell reaches across a vein. A region with less room than a quarter of an average cell can stay empty, and so can some regions when there are fewer cells than regions.

| Veins | What it does |
| --- | --- |
| Wing | Veins follow a flow from **Start from** (the middle of a side, or the centre) out to the far edges. They run side by side near the start, join only where they'd touch, and never cross, like a dragonfly's or a grasshopper's wing. |
| Leaf | Veins grow from the start and fan out as smooth, branching curves, thickest at the start and tapering along their whole length (space colonization, as in Jason Webb's experiments). Each runs on to the edge, or ends on a vein in its way, so veins never cross. With **Join into loops**, thinner veins grow between the main veins and join where they meet, like a leaf's finer veins: from the centre they make rings of loops round radiating ribs, and no vein stops in the middle of a region. |
| Imported | Open lines from an SVG: lines or paths with a stroke and no fill. **Import veins…** places them by the file's page, or by its outline if it has one. Importing a sheet shape whose file also has open lines makes those lines its veins. They're widest nearest **Start from** and narrow along the lines from there, branches included. |

**Vein ends** sets how many veins reach the edge (Wing) or exactly how many branch ends there are (Leaf without loops, 2 to 60). With loops it's **Loops**: about how many regions the veins close off. **Vein width** is their width at the start, and **Taper** how much narrower their far ends are. Wing and imported veins narrow with distance along the veins from **Start from**, so a branch begins as wide as the vein it leaves. In Holes style a vein is solid, with the web added on each side; in Lines style it's drawn solid, and cut files cut round it.

**Walls follow cell size** (Style tab) thins the web between smaller cells, as a wing's veins thin out where its cells are small: at 100 %, cells half as wide get a web half as thick, down to 15 %. In Lines style it varies the line width in the view, PNG and artwork SVG; laser files keep hairlines.

### Throw a handful (experiment)

At the end of the Pattern tab. Scatter rice, coins, buttons or pebbles on a plain table, and each one becomes a cell. Press **Throw a handful…**, then **Use the camera**: the cells are drawn over your table, and follow when you move a thing by hand. **Use these cells** makes them the design. Without a camera, or on a laptop, **Choose a photo…** does the same with a picture.

| What | How it works |
| --- | --- |
| What you get | Points, like ones placed by hand, in one Undo step. Relax them, style them, save them and cut them as usual. The sheet, border, style, veins and stretch stay as they are. |
| The camera | It starts only when you press the button, and the browser asks first. The picture is looked at on your device, isn't kept, and the camera goes off when the dialog closes. |
| What counts | Things that stand out from a plain background, dark or pale. Uneven light is fine. Things that touch are parted where they narrow, so round ones work best. Anything over about an eighth of the picture, such as a hand, is left out, and so are crumbs. In three test photos, it found 24 of 24 touching coins, all 24 worn ancient coins (one of them counted twice), and 14 of 14 sweets. |
| What doesn't | A patterned table, or things nearly the table's colour: put a sheet of paper under them. Heaps count as fewer things than they are. |
| Checking it | A dot marks each thing that was found, so a missed one shows. |
| The sheet | The picture is cut to the proportions of the area cells fill. Things outside an ellipse or an imported shape don't count. |

The nearest earlier work we found is Scott Snibbe's *[Boundary Functions](https://www.snibbe.com/projections/boundaryfunctions)* (1998), where people standing on a floor are the points and the lines between them are projected round their feet. A [teaching tool](https://ieeexplore.ieee.org/document/10024454) for Voronoi diagrams uses pieces of Styrofoam.

### Ready to cut?

The File tab checks the cut files against your machine before you export. Give it your laser's **Kerf** and your material's **Smallest web** and **Smallest feature** (0.15, 1 and 0.5 mm to start). They're saved with the project, shown in the sheet's unit, and kept when you press New or open a project saved before 1.13.

| Check | Style | Counted when | Change |
| --- | --- | --- | --- |
| Cells left solid | Holes | a cell is narrower than Smallest hole once the web is taken out, so it has no hole, or an imported outline cuts a cell into pieces and a piece has none | Web width or Smallest hole, or relax |
| Webs the laser burns away | Holes | the material between two holes, or between a hole and the sheet outline when the outline is cut, is no wider than the kerf | Web width, Walls follow cell size, Border |
| Webs under the smallest web | Holes | that material is wider than the kerf but thinner than the smallest web | the same |
| Holes under the smallest feature | Holes | a hole is narrower than the smallest feature | raise Smallest hole to leave them solid, or use fewer cells |
| Cuts shorter than the smallest feature (a note) | Lines | a wall between two cells is between 5 µm and the smallest feature long: the laser cuts it as little more than a dot, so the cells around it seem to meet at one corner, though every piece is still cut out. A wall a stretch bends into straight pieces is measured whole | relax |
| Cells narrower than the smallest web | Lines | a cell, cut out as a piece, is narrower than the smallest web; a cell an imported outline cuts apart is each of its pieces | relax, or use fewer cells |
| Border under the smallest web | Lines | the frame between the pattern and the cut sheet outline is thinner than the smallest web. Round an ellipse it narrows toward the ends of the long axis, and is measured there | Border, or Include the sheet outline |
| Veins under the smallest web | Lines | a vein, cut along both sides, narrows below the smallest web | Vein width or Taper, or use Holes |
| Outlines that cross themselves, holes too small for the files | Holes | shown only if there are any | Corner radius or Smallest hole |
| Sites or Delaunay lines in the cut files (a note) | both | they're shown, so the files hold them as marks on their own layers | set those layers to score or off, or hide them |

Rows with a grey dot are notes: worth knowing before cutting, but not problems. They're listed after any problems and aren't counted in the summary, so a new design in Lines style, which has a few short cuts, reads "Ready to cut: no piece is narrower than 1 mm."

Point at a row and its problems light up in orange on the sheet, each with a ring round it, so even a 0.1 mm web shows at full view. Click the row to keep them shown while you change settings on other tabs; Esc clears it (an Esc that closes a dialog doesn't). It only warns: every export stays available, except that Laser SVG and DXF stay off when Holes leaves no hole.

Webs are measured between the hole outlines as drawn. A convex hole is its core grown by its corner radius, so the gap between two is exact; holes in cells clipped by an imported outline or a vein are measured on their outlines. Anything within 1 µm of a limit passes, the precision the cut files are written to, so a web drawn exactly at the smallest web isn't listed. When a value and its limit would read the same, the row shows more decimals: "Thinnest 0.997 mm, under 1 mm". The kerf isn't taken off: a web drawn 1 mm wide is about 0.85 mm once cut with a 0.15 mm kerf, so set Smallest web to the narrowest web you'd draw.

### Exports

| Export | Contents | Units |
| --- | --- | --- |
| Laser SVG | 0.025 mm hairlines with no fill. Inner cuts in red: holes or cell edges in group `cut-inner`, with an imported shape's own holes. The sheet outline is orange (`#ff8000`), in `cut-outer`, so you can cut it last. When shown, sites as green circles in `sites` and Delaunay lines in magenta in `delaunay`. Marks first, then inner cuts, then the outline. | mm, or in for inch sheets |
| DXF | AutoCAD R12 text. Holes as closed polylines whose rounded corners are true arcs, lines as LINE, round sheets as CIRCLE, imported outlines as polylines, and veins that run out to the sheet edge as open polylines. Layers `CUT_INNER` (red) and, for the sheet outline, `CUT_OUTER` (orange, colour 30); when shown, sites as CIRCLE on `SITES` (green) and Delaunay lines as LINE on `DELAUNAY` (magenta). | mm, or in for inch sheets |
| SVG | The design as shown: colours, line width, fill, background, sites and Delaunay lines if visible, and the density picture in group `picture` if shown. | mm, in, or px for pixel sheets |
| PNG | The design at the sheet's pixels per inch, with the density picture if shown, optionally with a transparent background. The file says its pixels per inch, so other programs open it at real size. | px |
| Project | Settings, every point, any imported shape, any density picture and veins, and the machine values for Ready to cut?, as `.voronoi.json` (schema `voronoi-studio/project`, version 6; versions 1 to 5 open too). | mm |

Every export holds what the view shows: the **Sites**, **Edges** or **Holes**, and **Delaunay** buttons above the sheet decide what goes in, so turn Sites off for a file with only cuts. The density picture goes in the SVG and PNG when shown, but never in Laser SVG or DXF, where laser software would engrave it. The File tab lists what a cut file will hold. Cut files contain each line once, so a laser never cuts the same edge twice (with no border, the ends of veins that run out to the sheet edge belong to the outline), and leave out cuts shorter than 5 µm, which a laser would only fire as a dot; hole outlines have no piece shorter than 10 µm. Every stroke has round caps and joins. With Holes and no cell big enough for a hole, Laser SVG and DXF are off, and the File tab says why. Exports always show the whole sheet, whatever the zoom.

Exports and Save use the system save dialog where the browser has one, and download otherwise, including in browsers that have the dialog's API but can't show it. The status says what happened: saved, downloaded, or cancelled.

## Controls

| Control | Effect |
| --- | --- |
| Cells | Number of points, one per cell (2–10,000). Typed or on a log slider. Lowered when you import a shape too small to cut that many from, with a button to use your number anyway. |
| Minimum spacing / Grid spacing | Distance between points when Auto spacing is off. |
| Jitter | How far grid points may wander, as a share of half the spacing. |
| Seed, Shuffle | The same seed and settings always give the same pattern. Shuffle picks a new seed. |
| Tries per point | Poisson-disk attempts per point for Even placement (30 is standard). |
| Steps when generating | Lloyd relaxation steps for each new pattern and each press of Relax (0–50). |
| Preset, Units, Width, Height | Sheet size. Switching units converts the numbers; the sheet keeps its size. |
| Shape | Rectangle, the ellipse that fits the width and height, or Imported. |
| Import SVG shape… | Use a closed outline from an SVG as the sheet. Dropping an SVG on the window does the same. |
| Border | Gap between the sheet edge and the pattern. In Holes style, the width of the solid frame. Lowered when you import a shape too small or thin for it. |
| Pixels per inch | Resolution for pixel sizes and PNG. On a pixel sheet, changing it keeps the pixel size. |
| Keep points when the sheet changes | On: points stretch to the new size or shape. Off: a new pattern is made. |
| Cell style | Lines or Holes. |
| Web width, Corner radius, Smallest hole | Holes only: material between holes, corner rounding, and the narrowest hole kept. |
| Line width, colours, fill | Appearance in the preview, PNG and artwork SVG. Laser files always use hairlines. |
| Include the sheet outline | Adds the sheet edge as the outer cut in Laser SVG and DXF: orange in both, on layer `CUT_OUTER` in a DXF. |
| Gradient, Strength, Direction, Small cells at | The density gradient: None, Linear, Radial or Picture, how strong it is and which way it runs. |
| Choose picture…, Replace…, Contrast, Softness, Picture size, Scale, Move right, Move down | The Picture gradient's picture, how it's read, and its size and place on the sheet (see Picture gradient above). |
| Stretch: Amount, Follows, Direction | How many times longer than wide cells are (Off, or 1.1–5×), what they follow, and which way (0° is right, 90° is up). |
| Centre X, Centre Y, Turn, Waves, Swing, Swirls, Detail, New flow | The settings of the field the stretch follows (see Stretch above). |
| Veins, Join into loops, Loops or Vein ends, Start from, Vein width, Taper, Import veins… | Veins that split the sheet into regions (see Veins above). |
| Walls follow cell size | Thinner web or lines between smaller cells (0–100 %). |
| Sites, Edges or Holes, Delaunay, Picture | Show or hide each part of the design, in the view and in every export (the picture stays out of cut files). |
| Kerf, Smallest web, Smallest feature | File tab, Ready to cut?: the laser and material values the cut files are checked against. Saved with the project; New keeps them, and so does opening a project saved before 1.13. |

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| G | Generate a new pattern |
| R | Relax |
| P | Auto-relax on or off |
| V, A, E, H, M | Move, Add, Erase, Pan and Move picture tools |
| Space + drag | Pan with any tool, also right after clicking a button |
| Alt-click, Shift-click | Add a cell, erase a cell |
| Scroll, pinch | Zoom. Pinching with Add or Erase chosen changes no cells |
| +, −, F | Zoom in, out, fit |
| 1, 2, 3, 4 | Sites, edges or holes, Delaunay, picture |
| ⌘Z, ⇧⌘Z | Undo, redo |
| ⌘S, ⌘O | Save, open project |
| Esc | Close a dialog (the browser's Back does too), leave a number box, clear a pinned Ready to cut? row, or go back to Move |
| ? | Shortcuts and quick start |

On Windows and Linux, use Ctrl for ⌘. Space pans, as in most design tools, rather than running the main action. On a button you've reached with Tab, it presses the button.

## How it works

- **Cells.** [d3-delaunay](https://github.com/d3/d3-delaunay) builds the Delaunay triangulation and Voronoi cells, clipped to the pattern area. Ellipses are clipped against a 256-sided polygon, so a cell edge on the rim is within 0.008 % of the radius of the true ellipse.
- **Even placement** uses Bridson's Poisson-disk sampling with a spacing that varies with the gradient. For a set count it tightens the spacing until there are enough points, then drops the extra few at random.
- **Relaxation** is Lloyd's method: each point moves to the centre of its cell. With a gradient the centre is weighted by the density squared, which is what keeps the gradient through hundreds of steps. Auto-relax counts the points as settled, and waits, when no point moves more than 1/2,000 of the typical spacing in a step.
- **Picture gradient.** The picture is reduced to at most 512 pixels a side and turned grey by brightness (Rec. 709). Its darkest pixel becomes black and its lightest white, then Contrast, Softness (a three-pass box blur close to a Gaussian) and Small cells at give each pixel a tone from 0 to 1, and its density is Strength to the power of the tone. Relaxing weights each cell's centre by the density squared, as for the other gradients, but integrates it exactly over the picture's pixels instead of sampling it: by Green's theorem, each cell's weight and centre come from running sums along the pixel rows, taken around its outline (Secord, *Weighted Voronoi Stippling*, 2002). So sharp edges in the picture stay sharp and the points settle. On a white-to-black ramp at 9×, 2,000 relaxed cells come within 3 % of the expected count in every tenth of the width.
- **Stretch.** One ellipse for every point (a Mahalanobis distance, as in Feng et al., *Cellular topology optimization on differentiable Voronoi diagrams*, International Journal for Numerical Methods in Engineering 124(1), 2023) turns the diagram into an ordinary Voronoi diagram in a squeezed copy of the sheet. The app squeezes the points and the pattern area by 1/√s along the direction and stretches them by √s across it, which keeps areas, builds and clips the cells there, then maps them back. New points are placed evenly in the squeezed copy, so they start stretched, and relaxing still moves each point to its cell's centre, which is what lowers the energy for any fixed ellipse. At 3× along 30°, relaxed cells measure 3.03 times as long as wide, along 30.0°. With one direction this is exact, and the app keeps that path.
- **Stretch that follows a field.** With a different ellipse at each place the exact cells would have curved edges, so the app builds them from straight pieces. Points are joined into Delaunay triangles, and each edge is flipped until it's Delaunay in the average ellipse of its four points. Each cell's corners are its triangles' circumcentres, each found in that triangle's average ellipse and kept inside the triangle, so a cell's corners stay in order round its point. Relaxing moves each point to (∫M)⁻¹ ∫M·x over its cell, where M is the ellipse at x. That is the Lloyd step that lowers the energy when the ellipse varies, and the plain centre would drift points into a vortex's eye. For relaxing only, each wall also bends twice, where its two points are equally far in the ellipse there. In a curving field a straight wall gives part of each cell to its outer neighbour, so relaxing would crowd cells toward the curve's centre. Against Lloyd's method done exactly on pixels, straight walls left points 2.2 times as dense near a vortex's eye as farther out; with the bends they matched it within 10 %. Drawings and cut files keep a wall's bends only where one moves the wall by more than 6 % of its length, as where veins meet at a steep angle, so cut files grow by about a third rather than tripling. The field is read with a structure tensor, so a direction and its reverse count the same. The direction comes from a patch about one cell spacing across. The stretch fades over a 2.5-spacing patch wherever the directions go most of the way round, as at an eye or a saddle. Along the veins comes from the veins' centre lines. Their directions, held as (cos 2θ, sin 2θ) so a line and its reverse count the same, are fixed on the veins and filled in between by Laplace's equation (over-relaxation on the 128-node grid), the smoothest field that runs along every vein. Then 50 sweeps set each node to the direction of its neighbours' sum, so where veins meet at a steep angle the field turns gradually instead of cancelling out along a line. It turns right round only at vein corners and in small loops, so its stretch fades over a 1.5-spacing patch. Before 1.11.0 each place took the nearest vein's direction, which jumps where two veins are equally near. New points are placed evenly in each place's own ellipse. With a field, Auto-relax counts the points as settled when 99 % of them move less than 1/100 of the spacing in a step. A few points keep trading a little area where two triangles are close to swapping diagonals.
- **Veins.** Wing veins are streamlines of a harmonic field: 1 in a small disc at the start, relaxed to Laplace's equation (SOR on a 200-cell grid). The edge nearest the start (30 % of the way out) is a wall the flow runs along, and the rest is where it leaves, so veins run beside the edge near their start and fan out to the far edges. Veins are traced from evenly spaced points on the far edges back toward the start; one that comes within a few grid steps of a vein already drawn joins it, a little nearer the start, so it branches at a shallow angle. Leaf veins use the method of Runions et al., *Modeling and visualization of leaf venation patterns*, 2005, known as space colonization since their 2007 paper on trees. It's set up at the proportions of Jason Webb's "bounds" experiment. Attractors fill the leaf densely, blue noise 1/75 of its size apart. Veins grow from the start in short steps of 1/140 of the size, each toward the attractors within 1/23 of the size that have no nearer vein, with a little jitter. An attractor goes once a vein comes within a step of it. That grows a dense, smooth tree, the same for every count, so changing Vein ends adds or removes branches of the same veins. The pattern adds the branches that feed the most tips one at a time, the longer first of two that feed as many, until there are exactly Vein ends of them. (Before 1.13.1 it kept every branch over a tips threshold, so the count moved in jumps, and once the threshold reached the twigs some 500 came in at once.) Each carries on along its own heaviest branch to where growth stopped, then curves the last few millimetres to the edge, so its regions close. If another vein is in its way, it stops where it meets it and joins it there, kept as a point in that vein once both are smoothed, so veins never cross. Widths follow Webb's canalization: each point is as thick as its longest run to a tip, so veins taper all along their length, from Vein width at the start to the narrowest Taper allows. Veins are smoothed (neighbour averaging, then Chaikin corner cutting) with their ends fixed, so joins stay joined. With loops, a third of the count (plus two) are main veins, and loops grow between them by closed venation. Sources scattered between the main veins pull on their relative neighbourhood of vein points: a point counts unless another point is nearer both it and the source. So veins from two main veins head for one source, and once all of them have arrived they join there, closing a loop. Loops never join a main vein to itself, ends left inside are trimmed back, and each join is kept as a point in the main vein it meets. Imported veins narrow the way Wing veins do. The lines are sampled every 1/400 of the sheet and joined wherever they meet: an end on another line, two lines crossing, or lines close enough that their strips touch. Each point's width comes from its shortest path over the lines (Dijkstra) to the point nearest Start from, and a group of lines that touches no other starts at its own point nearest the start, as far along as that point is from it. Veins become strips (Clipper2 offsets, simplified to 10 µm) taken out of the pattern; each piece left is filled, relaxed and clipped on its own.
- **Holes.** A convex cell is shrunk by half the web plus the corner radius, then grown back by the radius with arcs. That gives exact round corners with no self-intersections. Small cells get the largest radius that fits. Cells are convex except with a field stretch, where 3–4 % come out slightly concave, and where an imported outline clips them. Those go through Clipper2's offsets instead. A cell with a narrow waist becomes two holes there; the largest stays as it is, and the others are cut back until a full web is left between them.
- **Imported shapes.** [Clipper2](https://github.com/PolyClipping/Clipper2), through [clipper2-ts](https://github.com/countertype/clipper2-ts), merges the outlines (even-odd), shrinks them by the border with round corners, and clips the cells that cross the outline. A grid of the outline's edges makes "is this point inside?" fast enough for Poisson-disk sampling. Cells wholly inside keep the exact method above; clipped cells can be concave, so their holes come from Clipper's offsets, with rounded corners drawn as short segments within 5 µm.
- **Things on a table.** For Throw a handful, a smooth background colour (a quadratic surface for each of red, green and blue) is fitted to the picture from its edges inward, leaving out what differs from it. What stands out is a thing, cut off at half its own contrast, so soft shadows go. Each pixel's depth inside its blob is measured, and two peaks are two things when the neck between them is under 72 % of the smaller one's depth. A ring counts once.
- **Determinism.** A seeded random generator (mulberry32) makes every pattern repeatable from its seed and settings.
- **Background work.** Making and relaxing points runs in a Web Worker, so the page stays responsive.

**Limits of the method.** The ellipse is a polygon in cut files except for true circles, which DXF writes as CIRCLE. Imported outlines, and the rounded corners of holes clipped by them, are short straight segments rather than true arcs. For those clipped holes, the narrowest-hole reading is measured across the hole's convex outline, so it can read slightly wide for a concave hole; the smallest-hole limit itself is exact. Very short cell edges can remain between nearly square groups of four points; long relaxing leaves fewer of them, and Holes style rounds them away. Gradients don't apply to grid placements. A picture keeps at most 512 pixels a side, so detail finer than about a 500th of the sheet is lost.

## Known limits

Measured on an Apple-silicon Mac, in the app (Chrome, Code tab preview, 1280 × 800) and in Node 26 for the engine alone:

| Task | 300 cells | 1,500 cells | 10,000 cells |
| --- | --- | --- | --- |
| Make points, Even, in the worker (Node) | 4 ms | 26 ms | 180 ms |
| One relaxation step (Node) | under 1 ms | 3 ms | 12 ms |
| Rebuild holes and measurements (Node) | 2 ms | 11 ms | 55 ms |
| One update while dragging a point (production build, headless Chrome, Holes with a 0.5 mm web) | 5 ms | 10 ms | 121 ms |
| One update while dragging a point (production build, headless Chrome, Lines) | 4 ms | 5 ms | 16 ms |
| Auto-relax speed (app, Holes) | 55 steps/s | 32 steps/s | 3.5 steps/s |
| Auto-relax until settled (app) | 716 steps, 14 s (369 random points) | 1,130 steps, about 60 s (8× gradient) | not measured |
| Imported shape, holes: rebuild (Node, 296 × 160 mm pill with a hole) | 6–9 ms | 12–16 ms | 81–95 ms (5,000 cells) |
| Imported shape, holes: one update while dragging (app) | — | 28.5 ms median, 39 ms at the 90th percentile | — |

Picture gradient, measured on the production build in headless Chrome:

| Task | Result |
| --- | --- |
| Open a picture: JPG, PNG, WebP, AVIF, GIF, BMP, TIFF, SVG | 30–130 ms; a 48-megapixel PNG 0.2 s; an 11 MB BMP 0.1 s |
| Open an iPhone HEIC in Chrome (decoder loads the first time) | 12 megapixels 1.5 s, 24 megapixels 3.1 s; the page keeps responding (longest task 174 ms) |
| Auto-relax speed, Lines, 2,500 cells | no gradient 50.9, Radial 48.2, Picture 43.7 steps/s |
| Auto-relax speed, Lines, 10,000 cells | no gradient 37.1, Radial 32.2, Picture 29.5 steps/s |
| Portrait as a Holes panel, 3,000 holes at 16× | settled after 1,238 steps, 29 s; laser SVG 0.92 MB, DXF 2.34 MB |
| Ramp, white to black, 2,000 cells at 9×, relaxed | every tenth of the width within 3 % of the expected count |
| Two minutes of picture changes while Auto-relaxing | 44.0 → 42.9 steps/s, memory flat, the session copy at most 2 s old |

Stretch, measured the same way:

| Task | Result |
| --- | --- |
| Auto-relax speed, Lines, 2,500 cells | no stretch 50.9, 3× at 0° 50.2, 3× at 30° 46.6 steps/s |
| Auto-relax speed, Lines, 10,000 cells | no stretch 37.7, 3× at 0° 34.4, 3× at 30° 24.0 steps/s |
| Line Growth's 2.5 MB outline, 1,000 cells | a new pattern 1.0–3.3 s after a stretch change; 2.2 steps/s, as without a stretch |
| Relaxed cell shape, 3× at 30° | 3.03 times as long as wide, along 30.0° |

Directions off the axes are slower at high counts because the cells along the border are trimmed as if the sheet were an imported outline.

Stretch that follows a field, measured the same way (3×; Node for one step):

| Task | Result |
| --- | --- |
| Auto-relax speed, Lines, 2,500 cells | one direction 45.0, rings 24.2, swirling noise 20.3 steps/s |
| Auto-relax speed, Lines, 10,000 cells | one direction 23.1, rings 5.8, swirling noise 4.5 steps/s |
| Auto-relax until settled, 1,200 cells in rings | 98 steps, 3.0 s, cells as even as at the start (smallest 1/1.3 of the mean) |
| One relax step (Node), 1,200 cells | 13–16 ms with a field, 19–20 ms along the veins, 2.2 ms with one direction |
| Building the field along the veins, 1,200 cells | 62–64 ms for Wing or Leaf loops (1.10.1: 96–125 ms) |
| Cells that line up, 1,200 cells after 300 steps | within 1.1–1.8° of the field, 2.7–3.0 times as long as wide; 0 cells cross themselves, the sheet covered exactly |
| Share of the sheet that follows, default field settings | 300 cells: rings 83 %, waves 78 %, swirl grid 82 %, noise 69 %, swirling noise 100 %, along Wing veins 98 %, along Leaf loops 71 %; 1,200 cells: 81–100 % (Leaf loops 89 %, 1.10.1: 60 %) |
| Cut files, 1,200 holes in rings | laser SVG 346–382 kB, DXF 0.97–1.11 MB (one direction 268 kB, 714 kB) |

Leaf veins: in the app a new pattern 0.15–0.25 s after a Vein ends or Loops change (906 cells on a 1,080 px sheet), 0.5–0.6 s after a new start, and 0.95 s the first time Leaf is chosen. Asking for 8, 16 and 30 loops gave 8–12, 18–22 and 29–43 regions over a circle, a square and a wide sheet. Veins turn at most 23° from one point to the next (1.9.0's: 37°). Without loops, Vein ends gave exactly that many ends at every count from 2 to 60 on five sheets, and no vein crossed another, with or without loops. On a 363.8 × 630.1 mm leaf started from the bottom with 1,337 cells, 8, 20, 30, 40, 50 and 60 ends cut the pattern into 9, 21, 30, 35, 41 and 46 regions (1.13.0 and earlier: 9, 30, 49, then 688 from 40 up).

Veins, measured the same way (Node, one relax step / one rebuild of the drawing; and Auto-relax in the app):

| Task | Result |
| --- | --- |
| Make the veins and split the sheet | Wing 50–230 ms; Leaf 150–300 ms the first time for a sheet and start (growing the tree), then 60–130 ms a setting |
| 300 × 150 mm sheet, 12 wing veins, 1,800 cells | relax step 16 ms (5 ms without veins) |
| Same, 8,000 cells | relax step 39 ms (10 ms without veins); Auto-relax 3.8 steps/s in the app |
| Gil's traced wing, 18 imported veins, thickness picture, 1.5× stretch, 1,800 cells | relax step 28 ms, rebuild 29 ms (Lines) or 68 ms (Holes); Auto-relax about 8.6 steps/s in the app |

Most cells touch a vein and are clipped against it, so veins make relaxing several times slower. Up to a couple of thousand cells it stays usable; beyond that, set the relax steps and press Relax.

Ready to cut?, measured in Node (best of 5) and in the app (production build, headless Chrome, Auto-relax best of 3 runs of 8 s):

| Task | 300 cells | 2,000 cells | 10,000 cells |
| --- | --- | --- | --- |
| Check, Holes with every web under the smallest web (Node) | 1.7 ms | 10.9 ms | 54 ms |
| Check, Holes with Leaf loops (Node) | 2.8 ms | 11.1 ms | 50 ms |
| Check, Lines with Leaf loops (Node) | 0.9 ms | 1.7 ms | 7.5 ms |
| Auto-relax, Holes with a 0.6 mm web, File tab closed and open (app) | — | 52.8 and 51.4 steps/s | 6.2 and 5.6 steps/s |

While the design keeps changing, the check is redone at most every 250 ms, or every eight times its own time, and once more when the changes stop.

Patterns up to a few thousand cells stay smooth. With Auto-relax on while you drag the Cells slider, it kept relaxing at 45 steps/s with nearly 3,900 cells (production build, headless Chrome). At 10,000 holes, editing by hand and auto-relaxing are slow, as every change rebuilds all the holes in 0.06 to 0.16 s; set the relax steps and press Relax instead, or work in Lines and switch to Holes at the end.

- Up to 10,000 cells can be typed; spacing-driven placements stop at 20,000 points.
- PNG export is limited to 16,384 px a side and 120 megapixels. Use SVG for larger work.
- Cut files are not reordered to shorten laser travel. The sheet outline comes last in the file, orange in both cut files and on a layer of its own in a DXF, but laser software can choose its own order. Set both the red and the orange lines to cut, with orange last, and look at your software's preview: a sheet cut free first can shift. Orange comes after red where software runs colours in order, such as LightBurn's list of layers (blue 01, red 02, orange 05). A shop that only cuts red lines needs the outline recoloured, or left out.
- A DXF doesn't say its units in a way every program reads. Illustrator takes them as millimetres, so for an inch sheet choose inches when it asks, or use the Laser SVG, which opens at real size.
- Ready to cut? measures a concave hole's width across its convex outline, so it can miss a narrow neck in a hole clipped by an imported outline or a vein. A vein's width is the vein's own; where veins merge, the strip is wider than either.
- Ready to cut? can't see your laser software's settings: if it offsets cuts for the kerf, set Kerf to 0.
- Ready to cut? looks for webs as wide as the smallest web, so a smallest web far above the cell size (1 typed with the sheet in inches is 25.4 mm) makes it slow on big designs, about half a second at 10,000 holes, and its count then includes holes that aren't neighbours.
- The live design is kept in the browser's storage, about 5 MB shared by every app on the same address; clearing site data removes it. Save a project file to keep work. A density picture adds about 260 kB to it.
- Points are saved to 1 µm, so a cut file from a reopened design can differ from the first one by up to 0.04 mm, well under a laser's kerf.
- Leaf veins come from a fixed set of targets for each setting, so Shuffle changes the cells but not the veins.
- A field that turns within a few cells' length can't be followed by cells that size: they stay round there, and the hint says how much of the sheet follows. Relaxing with a field is two to five times slower than with one direction.
- Photoshop files, PDFs and camera raw files can't be used as pictures; export a JPG or PNG. JPEG XL opens only in newer browsers.

## Development

```bash
npm run dev         # start the app
npm run lint        # ESLint, zero warnings expected
npm test            # Vitest unit tests
npm run test:watch  # tests on change
npm run build       # typecheck and build to dist/
```

```
src/
  App.tsx              layout, files and keyboard shortcuts
  useDesign.ts         the design state: undo, unsaved changes, worker jobs, auto-relax
  usePreflight.ts      Ready to cut?'s report, kept up to date without slowing Auto-relax
  components/          panels, bars, stage (canvas and pointer input), tooltip, tabs, modal, icons
  lib/                 settings, units, presets, project files, history, rendering, SVG import and export, DXF, change rules, picture files, Ready to cut? checks
  voronoi/             the engine, free of React: geometry, regions, imported shapes, seeding, density, pictures, diagram, relaxation, holes
  worker/              the Web Worker and its client
  wild/                the experiment Throw a handful, loaded only when it's opened
  useBack.ts           the browser's Back closes what's open
  *.test.ts            tests sit next to the code they test
test-fixtures/         sample projects (one that leaves no hole, for the cut-file rule) and SVG shapes the tests open
local/                 QA probes and scratch files, not committed
.github/workflows/     ci.yml (lint, test, build) and pages.yml (lint, test, build, publish)
```

## License

MIT. See [LICENSE](LICENSE).

Voronoi Studio uses [d3-delaunay](https://github.com/d3/d3-delaunay) (ISC) and [clipper2-ts](https://github.com/countertype/clipper2-ts), a port of Angus Johnson's Clipper2 (Boost Software License 1.0). To open TIFF pictures it uses [UTIF.js](https://github.com/photopea/UTIF.js) (MIT) with [pako](https://github.com/nodeca/pako) (MIT and Zlib).

To open HEIC pictures in browsers that can't, it uses [heic-to](https://github.com/hoppergee/heic-to), which contains [libheif](https://github.com/strukturag/libheif) and [libde265](https://github.com/strukturag/libde265). All three are under the GNU Lesser General Public License 3.0. They are unmodified and ship as their own file (`assets/heic-to-*.js`), loaded only when a HEIC picture is opened, so you can replace that file with your own build. Their source is at the links above. Every third-party licence ships with the app as [`third-party-licenses.txt`](public/third-party-licenses.txt) (also on the [live site](https://gil336699.github.io/voronoi-studio/third-party-licenses.txt)). The rest of Voronoi Studio stays under MIT.
