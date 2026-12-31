# Voronoi Studio Changelog

## 1.17.0 2026-12-31

**An experiment: Throw a handful**

- **Make a pattern with real things.** Scatter rice, coins or buttons on a plain table, press **Throw a handful…** at the end of the Pattern tab, and point your camera at them. Each thing becomes a cell, drawn over your table with a dot on what was found, and when you move a thing the cells follow. **Use these cells** makes it your design, to relax, style and cut like any other. One Undo takes it back.
- No camera? Choose a photo instead. The camera starts only when you ask for it, and its picture stays on your device.

**Fixed**

- **Imported shapes keep their size.** A shape under 5 mm or over 5 m on one side changed size when its project was reopened or the page reloaded: a 60 × 4 mm bar came back 5 mm high, with its cells squashed. Projects saved from such shapes hold the right size and now open with it, unless they were reopened and saved again since.
- **Undo, Redo and reload always bring the right pattern.** Undoing, redoing or reloading while a new pattern was still being made left the new settings with the old points, such as 9,500 cells asked for and 300 shown.
- **A moved picture stays in its place on a pixel sheet** when you change the pixels per inch. It jumped, and its softness changed.
- **Back closes a dialog.** The browser's Back button left the page.
- **Phones.** The quick start covered up to six buttons. It's now below the sheet. Buttons, fields and sliders are 44 px tall on touch screens, up from 36.
- **Tab stays inside dialogs in Safari**, also after a click.
- An Illustrator file with its width in percent was read at 72 units per inch, but the Sheet tab said 96.
- Wording that wasn't right: relaxing leaves fewer very short edges, but doesn't lengthen each one; relaxing can bring points a little closer than the minimum spacing; **Waves** counts waves in the length of the sheet's longer side; a hole outline that crosses itself isn't cut twice; and only many, not all, of the cells are too small when the app lowers their number.
- Checked in Chrome and in WebKit, the engine Safari uses, by mouse and by touch. There are 228 tests, 9 of them new. The part that makes patterns is unchanged.

## 1.16.2 2026-12-28

- **The caption over the sheet fits touch screens.** On tablets, and on a phone held sideways, it said "Alt-click to add · Shift-click to erase · Space+drag to pan · Scroll to zoom", which needs a mouse and keys. By touch it now says what fingers do with each tool, such as "Tap inside the border to add a cell · Two fingers pan and zoom". With a mouse it says what it did before. Phones held upright still show no caption.
- Checked with all five tools, with a mouse and on six simulated touch screens in Chrome and in WebKit, the engine Safari uses, and in Safari on a simulated iPad. Everything the touch captions say was tried by touch on a simulated tablet, and works. Nothing else changed. There are 219 tests, 2 of them new.

## 1.16.1 2026-12-27

- **The sheet outline is orange in the DXF too.** It was blue, and laser software that runs colours in a fixed order can cut blue before the red holes. Now a DXF and a Laser SVG have the same colours: red for the holes or cell edges, orange for the outline, green for sites and magenta for Delaunay lines.
- The layers keep their names, so CAM set up by layer name works as before. If you set up your laser software for a **blue** outline, set it up for orange instead.
- The File tab now says the colours once, for both files.
- Nothing else in the files changed: 128 test designs give the same DXF apart from that one colour, and the same Laser SVG and artwork SVG to the last byte. The DXF passes a checker with no errors, and in Illustrator the outline comes in orange on its own layer. LightBurn wasn't at hand to try, so look at its preview before the first cut. There are 217 tests, 1 of them new.

## 1.16.0 2026-12-27

- **Cut the sheet outline last.** In a Laser SVG the sheet outline is now orange, and the holes or cell edges stay red. Before, everything was red, so laser software saw one job; if it cut the outline first, the loose sheet could shift and spoil the rest. Now you can put orange last.
- **Your laser software now shows two colours to set up.** Set both red and orange to cut, with orange last. If your shop cuts only red lines, recolour the outline or turn off **Include the sheet outline**.
- Why orange: some programs run colours in a fixed order, and blue, the usual second colour, can come before red. LightBurn's list, for example, has blue as 01, red as 02 and orange as 05. An imported shape's own holes stay red, since they're cut before the edge.
- The File tab says which colour is which, and the tip on **Include the sheet outline** says why it matters.
- Nothing else in the files changed: 128 test designs give the same Laser SVG apart from that one colour, and the same DXF and artwork SVG to the last byte. In Illustrator the outline comes in as one orange path. LightBurn itself wasn't at hand to try, so look at its preview before the first cut. There are 216 tests, 2 of them new.

## 1.15.1 2026-12-27

A round of checks on the whole app: what came before a setting, every pair of settings, covered buttons, the browser itself, Safari's engine and a simulated iPhone, long sessions, and the files opened in Illustrator.

- **No more slivers of web inside a cell.** A cell with a narrow waist becomes two holes, and nothing kept those two apart: where 1 or 2 mm of web was asked for, as little as 0.005 mm could be left. It happened with veins and with a stretch that follows a field, in about one hole in 2,000. The smaller hole is now cut back until a full web is left. Every other hole stays exactly as it was.
- **Every region between veins gets a cell.** In about one design in five with many veins, a region big enough for a cell was left empty, which showed as a solid patch in Holes. The number of cells stays the same.
- **Cut length is what the files hold.** With veins and no border it was up to 30 % too low; with the outline or the edges switched off it was too high. It's now added up from the same lines the cut files get.
- **Veins that run out to the sheet edge aren't cut twice there.** With no border, a laser went over the ends of the veins again along the edge.
- **Your own border and cells come back with a preset.** A 200 mm tile chosen after a small imported shape kept the shape's 1.5 mm border and 40 cells, with nothing to say so.
- The **Use 300 cells** button is still there after a reload, and in a saved project.
- **PNGs open at real size.** The file now says its pixels per inch. Before, a 200 mm sheet at 300 pixels per inch could open more than four times too big in other programs.
- An iPhone or TIFF picture opened in a tab left open since before an update, or without a connection, was called damaged. The message now says to reload the page.
- Wording: **Evenness** is now **Size variation**, since 0 % means every cell is the same size. The quick start no longer tells you to hover on a touch screen. The tips for the smallest web, the corner radius and the sheet outline say more exactly what shops, end mills and laser software need, and the DXF tip says which units to choose (Illustrator reads an inch DXF as millimetres unless you tell it).
- Designs without these problems come out exactly as before, and as fast: 123 of 128 test designs are the same to the last byte, and the other 5 are ones these fixes are about. All 40 older project files tried give the same cut files. There are 214 tests, 17 of them new.

## 1.15.0 2026-12-25

- **Small shapes get cells you can cut.** Importing a small SVG shape now lowers the number of cells when they'd be too small for your material. Before, a 30 × 8.6 mm wing got 300 cells, every one under 1 mm wide. Now it gets 40, a 20 mm ring gets 50, and the File tab says "Ready to cut" for both. It works from your smallest web, or in Holes style from the web and the smallest hole, and picks a round number.
- **Want more cells? One click.** The Sheet and Pattern tabs say what changed and have a **Use 300 cells** button that gives you your own number back; the button then takes you back to the fewer cells. The Cells slider goes anywhere you like, and once you've asked for more, the shapes you import next keep your number.
- Shapes with enough room, such as a 100 mm coaster or a 200 mm leaf, keep your number of cells. So does a design with Auto spacing off, where the spacing sets the count.
- **A big shape after a small one gets your border back.** In 1.14.0, a leaf imported after a small wing kept the wing's 1.5 mm border. Now each shape starts from your own border and number of cells.
- **One Undo takes back an import over hand edits.** Importing a shape after moving, adding or erasing points took two Undos to get back, and after the first one the border was still the lowered one.
- Tested in Chrome and in WebKit, the engine Safari uses, with a wing, a ring, a coaster, a leaf and a wing with thousands of veins. There are 197 tests, 10 of them new. Imports take as long as before.

## 1.14.0 2026-12-25

- **Small shapes get their cells.** Importing a small or thin SVG shape now lowers the border when it's too wide for it. Before, the 5 mm border of a new design left a 30 × 8.6 mm wing empty, with 0 cells, and left just 1 % of a 44 × 18 mm one. Now they get 1.5 mm and 2 mm. It happens when less than a third of the shape would be left for cells, and the new border is the widest round number, in your units, that leaves at least half.
- The status line and the Sheet tab say what changed, such as "Lowered from 5 mm". One Undo takes back the shape and the border together, and you can type any border you like. Shapes with enough room, such as a 40 mm coaster or a 200 mm leaf, keep your border, and so does a border you've already made narrow.
- **Undo and Redo stay on the screen.** A long message, such as one with a long file name, stretched the bottom bar past the window at most window sizes and took Undo and Redo with it. The bar now stays in its place, and long messages use two lines.
- Tested in Chrome and in WebKit, the engine Safari uses, with real and made-up outlines: a wing, a leaf, a ring, a coaster and a map of thin strips. There are 187 tests, 5 of them new. The check adds at most about 0.2 s to an import, on an outline with thousands of points; ordinary shapes take a few milliseconds.

## 1.13.5 2026-12-25

- **Space + drag pans right after you click a tool.** In Chrome and Edge, picking a tool with the mouse and then panning with Space edited the design instead: Erase removed cells along the way, Add added one, and Move could shift a point. Now it always pans. A button reached with Tab still takes Space, and so does **More**, which didn't before. Switching to another app while holding Space no longer leaves panning stuck on.
- **Pinching to zoom doesn't edit.** On a phone or tablet, the first finger of a pinch added or erased a cell when Add or Erase was chosen. If a second finger lands within 0.4 s, that edit is now taken back, with no Undo step left behind.
- **Save waits for the pattern.** Pressing ⌘S while a new pattern was still being made saved the old points under the new settings: a design set to 6,000 cells was saved with 300. Now it saves as soon as the pattern is ready. A number still being typed is entered first, so the file holds the value you see.
- **Two tabs keep two designs.** Reloading a tab used to bring back whichever design was changed last in any tab, so one tab's work could replace the other's. Each tab now keeps its own.
- **A full browser says so.** When the browser had no room for its copy of the design, the work was gone after a reload, without a word. Now the app tells you to save a file, the File tab shows it, and closing the tab asks first. If only an older copy could be kept, it says that's what it restored.
- **Warnings are easy to read.** Orange and red messages were too pale in light mode, 1.8:1 and 3.1:1 against their background. They're now at least 4.5:1, the accessibility minimum, in light and dark.
- **Holding a key does it once.** Holding P switched Auto-relax on and off, holding G made pattern after pattern, and holding ⌘S saved several files. Zoom and Undo still repeat.
- **Reading… shows while a file loads.** A project, sheet shape or veins file that's slow to arrive, such as one still in OneDrive or iCloud, now says it's being read, as pictures already did.
- Sliders are 36 px tall on touch screens, up from 22 px. The message from a file that couldn't be opened goes away after New or Save. ⌘S and ⌘O no longer open the browser's own dialogs while one of the app's is open.
- Patterns are unchanged: the part that makes them is the same, byte for byte.
- The README's speeds for dragging a point are measured again, with real holes: 121 ms an update at 10,000 holes. It also says now that open lines in a shape file become veins.
- Found in three QA rounds on 1.13.4 (user, developer and UI/UX), in Chrome and in WebKit, the engine Safari uses. Each fix was seen to fail on 1.13.4 and pass here. There are 182 tests, 6 of them new. The development tools are updated too, which clears all 12 of their security advisories; the app itself had none.

## 1.13.4 2026-11-15

- **A new design reads Ready to cut.** In Lines style, cuts shorter than the smallest feature are now a note, with a grey dot, instead of a problem. The laser cuts such a wall as little more than a dot, so the cells around it seem to meet at one corner, but every piece is still cut out. Every new design has some (10 to 17 under 0.5 mm in 40 seeds), so the File tab of a first visit said "1 thing to check before cutting", and it took about 300 relax steps to clear. Now it says "Ready to cut: no piece is narrower than 1 mm." The short cuts are listed after any problems, and pointing at the row still shows them on the sheet.

## 1.13.3 2026-11-15

- **A web drawn exactly at the smallest web passes.** On an imported outline, with veins or with stretch, the geometry library leaves webs a fraction of a micrometre off what you set, so a 1 mm web with a 1 mm Smallest web was listed: "117 webs under the smallest web · Thinnest 1 mm, under 1 mm" on the pill with a hole, 255 with Leaf loops. Now anything within 1 µm of a limit passes, the precision the cut files are written to. When a value is really just under its limit, the row shows more decimals, "Thinnest 0.997 mm, under 1 mm", so it never reads "1 mm, under 1 mm".
- **Bent walls are measured whole.** With a stretch that follows a field, each wall between two cells is drawn as several straight pieces, and Ready to cut? counted each short piece as a short cut. With Waves at a stretch of 3 it listed 30 cuts shorter than the smallest feature where 1 wall is that short; with Noise, 11 where there are none. Joining the pieces adds about 1.5 ms to the check at 10,000 cells (Lines with Leaf loops: 7.5 ms, against 6.6 ms in 1.13.2 on the same run).
- **The border round an ellipse is measured where it's narrowest.** The pattern fills the ellipse with both semi-axes shortened by the border, so the frame narrows toward the ends of a long ellipse: a 600 × 60 mm sheet with a 2 mm border is 1.14 mm wide there. In Lines style that's now listed, "1.14 mm wide at its narrowest", with rings where; before, the frame was taken to be the border, and a 1.5 mm smallest web passed.
- **Each piece of a cell an outline cuts apart is checked.** Lines style cuts every piece out on its own, so a cell is now as narrow as its narrowest piece: on a comb-shaped outline with 150 cells, 24 cells are narrower than a 1.5 mm smallest web, where 1 was listed. In Holes style a piece too narrow for a hole is listed as left solid even when another piece of its cell has one: 30 there, where 3 were.
- **Esc that closes a dialog keeps a pinned row.** Closing the shortcut list or a question with Esc also cleared a pinned Ready to cut? highlight. Now a second Esc clears it, and the shortcut list says what Esc does: close, leave a number box, clear a pinned row, or go back to Move.
- **Opening an older project keeps your machine values.** A project saved before 1.13 has no kerf, smallest web or smallest feature, and opening one reset yours to 0.15, 1 and 0.5 mm. Now it keeps the ones in use, as New does. A project saved with its own values still opens with those.
- Wording: "and 1 reaches the kerf" (it said "1 reach"), "The only cell is left solid" (it said "All 1 cell is left solid"), and with Holes or Edges hidden and the sheet outline off, the summary says the cut files hold only the marks (it said the sheet outline too).
- Found in a QA round on 1.13.2. It ran the production build through 54 functionality checks and 60 UI/UX checks: four window sizes, light and dark. It also ran three real jobs: a plywood coaster with a hole, a 300 mm lacewing panel, and a minute of Auto-relax with the File tab open. About 40 earlier QA scripts ran again with no regressions, and an independent code review found the problems fixed above. There are 173 tests, 6 of them new, each seen to fail without its fix.

## 1.13.2 2026-11-14

- **A click on a point doesn't count as an edit.** A press now becomes a drag only once the pointer has moved 4 px, or 8 px with a finger, so clicking a point, or the small wobble of a hand or mouse while clicking, moves nothing. Before, a click on a point that moved it by nothing at all still marked the design as edited and unsaved and added an Undo step. This was Codex's retest finding R1: right after opening its project, the File tab showed unsaved changes and the status said "edited". Opening itself was always clean; the click was what counted. The Move picture tool works the same way.
- **Choosing what's already chosen changes nothing.** Clicking the option already selected, or setting a value a setting already has, no longer marks the design as unsaved or adds an Undo step.
- A fixed test project, `test-fixtures/zero-holes.voronoi.json` (200 × 200 mm, 300 cells, Holes with a 20 mm web, points saved), always leaves no hole, so Laser SVG and DXF are off with the reason. Codex's retest found that a 20 mm web on its own pattern left one hole. Tests now also check the DXF header's extents: they're the sheet's, even when the lines stop short of it.

## 1.13.1 2026-11-14

- **Leaf veins follow Vein ends all the way to 60.** With **Join into loops** off, Leaf veins now have exactly as many ends as **Vein ends** says, and turning it up adds veins a few at a time. Before, the count moved in jumps. On a tall leaf-shaped sheet (363.8 × 630.1 mm, started from the bottom), 25 to 34 all gave 34 ends, and every setting from 35 up gave over 500, a mesh of tiny twigs that cut the pattern into 688 regions. Now 60 ends cut it into 46.
- **Veins no longer cross.** A vein's last stretch to the edge used to steer straight for the nearest point of the edge, so it could cut across its neighbours: 3 crossings at 20 ends on that leaf, and more at higher counts. Now it ends on the first vein in its way, as veins join in a real leaf. Across five sheets and every count from 2 to 60, open or with loops, no vein crosses another.
- Designs saved with open Leaf veins get the new veins where the old ones had more ends than asked for, or crossed. The rest are unchanged: of 295 open Leaf setups tested (five sheets, 2 to 60 ends), the 87 whose count was already right and had no crossings are identical. With loops, 205 of 295 are identical, including every count up to 22 and the default design.

## 1.13.0 2026-11-14

- **Ready to cut?** A new section on the File tab, above Laser SVG and DXF, checks the design against your machine before you cut: your laser's **Kerf** (0.15 mm to start) and your material's **Smallest web** (1 mm) and **Smallest feature** (0.5 mm). They're saved with the project, shown in the sheet's unit, and kept when you press New. Before, the only check was for Holes with no hole left at all.
- **In Holes style** it counts cells left solid, webs the laser burns away (no wider than the kerf), webs under the smallest web, and holes under the smallest feature. Webs are measured between the hole outlines themselves, so rounded corners, walls that follow cell size, veins and imported outlines all count exactly, and so does the frame along the sheet outline when the outline is cut.
- **In Lines style,** where every cell is cut out as a piece, it counts cuts shorter than the smallest feature, and cells, a border and veins narrower than the smallest web.
- **In both,** it lists hole outlines that cross themselves or are too small to write, if there are any, and notes when sites or Delaunay lines are in the cut files, so you can set their layers to score or off.
- **See where each problem is.** Point at a row and its problems light up in orange on the sheet, each with a ring round it, so even a 0.1 mm web shows at full view. Click the row to keep them shown while you change settings on other tabs, and press Esc to clear it. Each row's tooltip says why it would fail and what to change.
- **It only warns.** Every export stays available, except that Laser SVG and DXF are still off when Holes leaves no hole, as in 1.12.1.
- On 7 real designs (Holes with thick, thin and walls-follow webs, Leaf loops in both styles, an imported pill with a hole, and an imported outline) every count matched measuring each pair of outlines one by one, 27 of 27. Checking takes about 2 ms at 300 cells, 11 ms at 2,000 and 50 ms at 10,000 holes. While Auto-relax runs it's redone at most every 250 ms, or every eight times its own time, so Auto-relax with the File tab open ran 3 % slower at 2,000 cells and 9 % slower at 10,000 (best of three runs).
- Projects stay version 6. Older versions of the app open 1.13 projects as the same design and leave out the three machine values; older projects open with the defaults.
- The app now loads as three files, the app, React and the geometry libraries, instead of one, so the build no longer warns about a 506 kB file. Nothing else changes: the cut and artwork files are the same as 1.12.2's for every design checked.

## 1.12.2 2026-11-14

- **The README shows every variation side by side.** The Features section opens with a table of 31 patterns in six families, each the same round 200 mm panel made in the app with one setting changed. Its vector PDF and full-size PNG are on this release.

## 1.12.1 2026-11-14

- **Exports always end in a file or a message.** Where a browser has the save dialog's API but can't show the dialog, as some embedded and in-app browsers do, Laser SVG, DXF, SVG, PNG and Save now download instead. Before, the dialog's instant refusal looked like a cancel, so those exports made no file and said nothing.
- **A cancelled save says so:** "Cancelled: … wasn't saved." Before, the status kept its old message, so a cancelled PNG looked as if it was still being made.
- **"Saved" stays up during Auto-relax.** A save's or export's message now stays for its few seconds while Auto-relax runs. Before, the next relax step replaced it at once, so it was never seen.
- **No cut files with nothing to cut.** With Holes and no cell big enough for a hole, Laser SVG and DXF are off, and the File tab says why and what to change. Before, they made a file with only the outline in it.
- **A number past a field's limit says what happened.** It's still set to the nearest value allowed, and the field now says so for a few seconds, such as "Width can't be under 0.197 in, so it's 0.197 in." Before, the value changed without a word.
- **Esc leaves a number box,** so the keyboard shortcuts work again without the mouse.
- **Cleaner files for cutting and artwork.** Hole outlines have no pieces shorter than 10 µm (a Leaf loops design had 174 of them in its laser file, 6 of zero length), and every stroke in Laser SVG and SVG has round caps and joins, so ends and corners look the same in every program. Before, the laser file's lines used SVG's defaults, flat ends and pointed corners.
- **Imported drawings keep their exact size and their curves.** An imported outline now keeps its points to 0.1 µm. Before, it was rounded to 0.01 mm: a 39.711 × 10.246 mm drawing came in at 39.71 × 10.24, so at 300 mm wide it was 77.36 mm tall instead of 77.40. Curves are also flattened to within 1/20,000 of the drawing's size when that's finer than 0.02 mm, and keep their leftmost, rightmost, top and bottom points, so a small drawing stays smooth when it's made bigger. A 40 mm lacewing wing enlarged to 300 mm now follows its curves to within 0.015 mm, where 1.12.0 strayed by 0.12 mm, and all 228 of its veins come in (1.12.0 dropped one under 0.08 mm long).
- Saved designs open as before, with the shape they were saved with. Patterns are unchanged: the fixes are in saving, exporting, messages and importing.

## 1.12.0 2026-11-14

- **Imported veins taper along the veins.** With **Taper** on, imported veins now narrow with distance along the veins from **Start from**, as Wing veins do. A branch begins as wide as the vein it leaves, and the finest veins out at the margin are the thinnest, so a traced insect wing looks like one. Before, each line narrowed on its own from its first point: a branch started as wide as the veins at the base, wider than the vein it left, and a line drawn from the margin inward was widest at the margin.
- **Start from works for imported veins.** It sets where they're widest. With Taper at 0 it's unavailable, and says why.
- Designs with imported veins and a taper open with the new widths. Everything else is unchanged: 288 of 288 whole-pipeline setups, 270 of 270 seeding setups and 288 of 288 field setups match 1.11.0, and so do all 12 imported-vein setups at Taper 0.

## 1.11.0 2026-11-14

- **Along the veins reaches the whole sheet.** Cells now run along every vein and turn smoothly from one vein to the next, the way wood grain bends between knots, so they follow the veins right across each region, not just beside them. Only patches where veins meet at a steep angle stay round, since a cell there can't line up with both. Before, each place took the direction of the nearest vein, which jumped where two veins were equally near, so between veins and inside Leaf loops cells stayed round. With eight Leaf loops and 1,200 cells, 60 % of the sheet followed the veins; now 89 %, and 89 % of the relaxed cells are at least twice as long as wide (was 64 %). With Wing or open Leaf veins it's 99–100 % (was 91–98 %).
- Designs saved with **Along the veins** open with the new field and keep their points. Every other pattern is unchanged: 264 of 264 whole-pipeline setups that don't follow veins, 288 of 288 without a field and 270 of 270 seeding setups match 1.10.1.
- The repository no longer holds the stray `node_modules` link that 1.10.1 added by mistake.

## 1.10.1 2026-11-14

- **Centre X and Centre Y share their row evenly.** When Stretch follows **Around a centre** or **Saddle**, the two centre sliders now take half the row each, with each label on one line. Before, Centre X was squeezed into a narrow column and its label wrapped onto two lines.
- **The Follows label stays dark while the list can be used.** It used to turn grey whenever one of its choices was unavailable, such as **Along the veins** before there are veins, so the whole list looked switched off.

## 1.10.0 2026-11-14

- **Smoother, more leaf-like Leaf veins.** Leaf veins are rebuilt on the set-up of Jason Webb's space colonization experiments: a dense tree grown in short steps. Veins are now smooth curves that fan out from the start and branch, thickest at the start and tapering along their whole length. Each main vein runs on along its own branch to the edge. Before, tips were carried on in straight lines that crossed regions, and veins were made of long straight steps, which looked sketchy.
- **Loops like a leaf's finer veins.** With **Join into loops**, the main veins stay, and thinner veins grow between them and join where they meet. From the centre they make rings of loops round radiating ribs. Before, every vein was part of one even network of polygons.
- Changing **Vein ends** keeps the same tree and adds or removes its branches, instead of growing a new one.
- Leaf patterns saved by earlier versions open with the new veins, keeping their points. Patterns without Leaf veins are unchanged: 192 of 192 other whole-pipeline setups and 270 of 270 seeding setups match 1.9.0.

## 1.9.0 2026-11-13

- **Stretch that follows a field.** Stretch has a new **Follows** list. Cells can still all stretch one way, or now follow:
  - rays or rings round a centre, or a spiral in between;
  - a saddle;
  - waves;
  - a grid of swirls;
  - smooth noise, or swirling noise like smoke or marbling;
  - the veins;
  - the density picture's contours.

  Each field has its own controls: Centre X and Y, Turn, Waves and Swing, Swirls, Detail, and New flow for another noise field. Before, the stretch had one direction for the whole sheet.
- Cells tile the sheet exactly and never cross themselves, so holes, rounded corners and cut files work as before. Their walls are straight, bending slightly only where the field turns sharply. In testing, 1,200 relaxed cells at 3× lined up within 1.1–1.8° of the field.
- Where the field turns faster than cells that size can follow, such as a vortex's eye, a swirl's centre or busy noise with few cells, the cells stay round instead of bunching up. The hint says how much of the sheet follows the field, and suggests lowering the detail or adding cells when that's under 60 %.
- Auto-relax keeps field patterns even and settles: 1,200 cells in rings settled after 98 steps (3.0 s), as even in size as at the start.
- Erasing with a field picks the cell under the pointer, measured with the field's ellipse there.
- **Leaf veins join into loops.** Leaf veins now grow out from the start as the leaf's edge grows, and join where they meet (closed venation, Runions et al. 2005). They close off regions inside the leaf, as a leaf's finer veins do, and no vein stops in the middle of a region. **Loops** sets about how many regions there are: asking for 16, 30 and 60 gave 18, 28 and 55. Turn off **Join into loops** for the branching veins of 1.8.0.
- Projects are now version 6. Older projects open as before, with one direction and Leaf veins without loops. Patterns without a field or loops are unchanged: 270 of 270 seeding setups and 288 of 288 whole-pipeline setups give the same result as 1.8.0.

## 1.8.0 2026-11-13

- **Veins.** A new Veins section on the Pattern tab splits the sheet into regions, each filled with its own cells, like an insect wing's main veins (Hoffmann et al. 2018). No cell reaches across a vein. **Wing** veins fan out from the middle of a side, or from the centre, to the far edges, running side by side near the start and branching at shallow angles. They never cross. **Leaf** veins grow and branch toward the edges, thickest where they feed the most branches. **Imported** uses open lines from an SVG.
- Set how many veins reach the edge, where they start, how wide they are and how much they taper. In Holes style veins are solid web; in Lines style they're drawn solid and cut round.
- **Import veins…** reads the open lines in an SVG. Importing a sheet shape whose file also has open lines now makes them its veins. Before, those lines were left out with a warning.
- **Walls follow cell size** (Style tab): thinner web, or thinner lines in the artwork, between smaller cells, as a wing's veins thin out where its cells are small.
- Projects are now version 5. Older projects open as before, without veins. Patterns without veins are unchanged.

## 1.7.0 2026-11-13

- **Move picture tool.** With a Picture gradient on, a new tool (M) in the Tools bar shows the picture's outline with a handle at each corner. Drag the picture to move it, or drag a corner to resize it while the opposite corner stays put. Outside the picture, dragging pans as usual. Each drag is one Undo step, works by touch too, and Auto-relax keeps running through it. Before, the picture could only be placed with the Scale, Move right and Move down fields.
- The Stretch section's sliders now read **Amount** and **Direction**, under the Stretch heading. Screen readers still hear "Stretch amount" and "Stretch direction", so they don't clash with the Linear gradient's Direction.
- With a Picture gradient on, windows from about 1,300 to 1,500 px wide show the tool buttons as symbols, so the tool and view bars stay on one row and the sheet keeps its size.

## 1.6.0 2026-11-13

- **Stretch.** A new Stretch section on the Pattern tab makes cells longer in one direction, like wood grain or a dragonfly wing. Set how many times longer than wide (up to 5×) and the stretch direction. Each point measures distance with the same ellipse instead of a circle, so edges stay straight, and holes, rounded corners and cut files work as before. In testing, 3× along 30° gave relaxed cells 3.03 times as long as wide, along 30.0°.
- Stretch works with every placement (Hex makes a stretched honeycomb), every gradient including Picture, Auto-relax and imported shapes. Erasing picks the cell under the pointer, measured with the same ellipse.
- **Picture size and position.** The Picture gradient's picture can now be scaled from 10 to 400 % of its Fit or Fill size and moved anywhere on the sheet with **Move right** and **Move down**, in the sheet's units. **Reset size and position** puts it back. Before, it could only fit or fill the sheet, centred.
- Fixed: ⌘Z, ⌘S and the other shortcuts did nothing straight after moving a slider or a switch, until you clicked somewhere else. Sliders and switches no longer count as typing.
- Fixed: after scrolling a panel, the control under the pointer showed no tooltip until you moved to another control. Now its tooltip appears once scrolling stops.
- Projects are now version 4; older projects open as before, without a stretch. Patterns without a stretch are unchanged: 270 of 270 test configurations give the same points as 1.5.0.

## 1.5.0 2026-11-13

- **Picture gradient.** Choose **Picture** under Density gradient, or drop a picture on the window, and the cells follow it: small where it's dark, large where it's white, or the other way round. JPG, PNG, HEIC and HEIF from iPhones, TIFF (8 or 16 bit, LZW or Deflate), WebP, AVIF, GIF, BMP, ICO and SVG all open. Chrome, Edge and Firefox can't read HEIC or TIFF, so the app loads a decoder the first time you open one: a 12-megapixel iPhone photo takes about 1.5 s. Phone photos are turned upright. Photoshop files and PDFs get a message saying to export a JPG or PNG.
- **Contrast**, **Softness** and **Fit** or **Fill** tune how the picture is read. Softness also turns a line drawing into cells that shrink near its lines.
- **Exact centres.** Relaxing weighs each cell exactly over the picture's pixels, as in Secord's weighted Voronoi stippling, so sharp edges stay sharp and the points settle. On a white-to-black ramp at 9×, 2,000 relaxed cells were within 3 % of the expected count across the whole width.
- **Picture guide.** A faint copy of the picture shows behind the cells. The new **Picture** button above the sheet, or key 4, hides it. It goes into the PNG and the artwork SVG, never into Laser SVG or DXF.
- **Saved with the design.** Projects keep the picture, in grey at up to 512 pixels a side (about 260 kB), so they reopen with the same pattern. They're now version 3; older projects open as before.
- Dropping an SVG now asks whether it's the sheet shape or the density picture. Before, it always became the sheet shape.
- Other patterns are unchanged: 270 of 270 test configurations give the same points as 1.4.1.

## 1.4.1 2026-11-10

- Fixed: while Auto-relax ran, the copy of the design kept in the browser wasn't updated, so a reload or a crash brought back the design from before Auto-relax started. In testing, a reload lost a new cell count and an added cell. The copy is now updated at least every 2 seconds while the points move, and when the tab closes or is hidden.
- Fixed: screen readers were sent every Auto-relax step, about 50 updates a second at 1,500 cells. They now hear "Relaxing…" once and then "Settled after N steps". The step count still shows on screen.
- Fixed: Even placement could hang and fail with "Maximum call stack size exceeded" on an imported shape whose parts, after the border, were thinner than about a millimetre. An example is Line Growth's output with a 1 mm border, or lettering strokes 2.1 mm wide with a 1 mm border. The spacing estimate missed such thin strips and came out as zero. These shapes now get the full count. Every other pattern is unchanged: 270 of 270 test configurations give the same points.
- When the border leaves no room at all, the status says "No cells fit inside the border." and the Sheet tab explains why. Before, the sheet just showed 0 cells. This happens, for example, with Line Growth's output and the default 5 mm border. Lowering the border then makes a pattern, even with Keep points on. Before, it stayed at 0 cells until you pressed Generate.
- Windows contrast themes: pressed buttons, the chosen tab and option, switches and slider tracks used to vanish. They're now drawn in the theme's colours.

## 1.4.0 2026-11-10

- **Auto-relax keeps running while you edit points by hand.** Drag a point and the cells around it relax as it moves. The point stays under the pointer until you let go, then it relaxes too. Adding or erasing cells keeps it running as well, and a settled pattern starts relaxing again when you edit it. Only Stop, Undo, Redo, New and Open turn it off now.
- The status under the sheet is shorter so it fits at 1280 px wide: "1,500 cells · seed 634238 · edited", or "1,500 cells · Auto-relax on" while Auto-relax runs. With a six-digit seed and hand edits it used to be cut off.

## 1.3.0 2026-11-10

- **Auto-relax stays on until you stop it.** Change the cell count, placement, gradient, seed or sheet while it runs, or press Generate, and the new pattern keeps relaxing, so you can watch each change settle. Once the points settle it waits, still on, for your next change, and the status ends "· Auto-relax on". Stop, Undo, Redo, New, Open or editing points by hand turns it off.
- **Every piece of an imported shape fills.** Even placement grows outwards from one point, so it couldn't reach separate pieces: Gil's JHU ICE logo got cells in 1 of its 46 pieces. Now each piece gets its share, including strokes thinner than the spacing. Patterns made with few tries per point or with a gradient sometimes left gaps more than twice the spacing wide; those now fill too, so the same seed can give a slightly different pattern than in 1.2. Saved projects keep their points and open unchanged.
- Fixed: with Tries per point at 1, Even placement made a few dozen cells instead of the count.
- Fixed: a setting changed while a Relax press was still running was lost. The panel showed the new value while the sheet kept the old pattern.
- Fixed: changing the sheet while a new pattern was being made could keep the old pattern, or leave points outside the new border. The same could happen to a Relax press.
- Fixed: Undo, Redo, New or Open straight after a setting change could bring back the pattern for the setting you had just undone or left.
- Fixed: after Undo or a hand edit stopped Auto-relax, the status kept saying "Relaxing · step …" for a few seconds. Warnings, such as the 20,000-point limit or an imported picture, now stay while Auto-relax runs.
- Fixed: cut files could hold cuts a few microns long or shorter, where points lie almost on one circle or a cell is clipped right at an imported outline. A laser could fire a dot there. Cut files now leave out anything under 5 µm.
- Dark mode: panels are denser and secondary text is brighter, so text keeps 4.5:1 contrast when you zoom in and the white sheet slides under a panel.
- On touch screens, the dock and tool buttons, Shuffle, Swap and the switch rows are at least 36 px.

## 1.2.1 2026-11-08

- **Pictures trimmed by a clipping mask import.** When Illustrator can't write a shape's look as SVG, it saves a picture of the shape clipped to its outline, so the file has no paths, and Voronoi Studio said "This SVG has no closed outlines to use as a shape." Files with no closed outlines of their own now use the clipping mask's outline as the sheet, placed where the mask is used, whether a style, a class in the style sheet or an attribute applies it. The status says the file is a picture.
- A file that is only a picture now says so and how to fix it in Illustrator.

## 1.2.0 2026-11-08

- **Exports follow the view.** Laser SVG and DXF now hold what the Sites, Edges or Holes, and Delaunay buttons show, as the artwork SVG and PNG already did. Sites are green circles (layer `SITES` in DXF) and Delaunay lines are magenta (layer `DELAUNAY`), ahead of the red cuts, so laser software can score, engrave or skip them. Hiding Holes or Edges leaves the cells out of the cut file. Sites are shown by default, so turn them off for a file with only cuts.
- The File tab lists what a cut file will hold, and Laser SVG and DXF say why they're unavailable when nothing is shown.
- Delaunay lines in an imported shape are clipped to it, so none crosses a notch or one of its holes.

## 1.1.0 2026-11-07

- **Your own sheet shape.** Press **Import SVG shape…** on the Sheet tab, or drop an SVG on the window, and the pattern fills that outline. Outlines inside it become holes, with the border kept round them too. It works with Lines and Holes, gradients, relaxation, hand edits and every export.
- Sizes come from the file. When a file doesn't say how big it is, it's read at 96 units per inch, or 72 for Illustrator files, and the Sheet tab says so. Width and height keep the shape's proportions.
- Cut files put an imported shape's own holes with the inner cuts, ahead of its outside edge.
- Where a cell wraps right round a hole in the shape, a bridge of web keeps the frame round that hole attached.
- Project files are now version 2, to hold the shape. Version 1 files still open; Voronoi Studio 1.0 can't open version 2 files.
- Fixed: a number field could keep showing what you'd typed after the value changed some other way, such as Undo or the linked height, and write it back when you left the field. Tabbing through a field no longer rounds its value.
- Fixed: a message could vanish the moment a new pattern finished.

## 1.0.0 2026-11-07

First release of Voronoi Studio, rebuilt from Gil's Voronoi Lab. Everything the old app did is still here, and:

- **Real sizes.** Sheets are sized in mm, inches, pixels or picas, and switching units converts the numbers instead of resizing the sheet. SVG and DXF files open at the right physical size.
- **Cut files.** Laser SVG (red hairlines, holes first) and AutoCAD R12 DXF, with every edge once, so a laser never cuts a line twice. The old SVG drew 43 % of edges twice.
- **Holes style.** Cut each cell out with a set web width, rounded corners as true arcs, a smallest-hole limit and a solid frame.
- **Placements.** Random, Even (Poisson-disk), Hex and Square grids with jitter, Auto spacing or a spacing you type, and a seed so a pattern can be made again.
- **Density gradients.** Linear or radial, up to 20× smaller cells, kept through relaxation.
- **Ellipse sheets** for coasters and round panels, and presets for laser sheets, A4, A3, US Letter and social images.
- **Relaxation.** Relax runs the set number of Lloyd steps; Auto-relax stops by itself when the points settle.
- **Hand edits are protected.** After you move, add or erase points, pattern settings wait for Apply settings. Undo and Redo cover every change.
- **Projects.** Save and open `.voronoi.json` files with every point. The current design also comes back after a reload.
- **Measurements.** Cell count, average size, evenness, narrowest hole or shortest edge, and total cut length.
- **Help in the app.** Every control describes itself on hover or keyboard focus, unavailable controls say why, a quick start greets first visits, and **?** lists every shortcut.
- **Touch.** One finger edits, two fingers pan and zoom.
- New look in the style of Apple's Liquid Glass, following light and dark mode, Reduce transparency and Increase contrast. Works at desktop, tablet and phone sizes.
- Exports always show the whole sheet, whatever the zoom; the PNG is exactly the sheet's pixel size.
