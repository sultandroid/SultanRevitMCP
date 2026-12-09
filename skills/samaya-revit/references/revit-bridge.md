# SultanRevitMCP bridge

SultanRevitMCP is the Samaya Factory name for our own Revit bridge. Its code, DLL, add-in folder and log path still read `RevitMcp`; they are renamed together with the hot-reload loader rework, which needs one Revit restart anyway. Until then, use the `RevitMcp` paths below.

Source is in `revit-mcp/`. Client helper: `tools/rvt.mjs`. Raw socket on 127.0.0.1:48884, JSON `{command, params}` plus a newline.

## Rules

- It works only on the **active document**. Check `get_project_info` title before every write.
- The active document does not stay put. After open_document or activate_document, Revit can flip back to another open document between calls or between script runs. A long script on a second document must call activate_document and assert the title before each step. Make scripts resumable, skipping steps already logged, so a flip costs only a resume. On Madina 1 an ELEC rebuild flipped to ARCH halfway and saved with half its circuits gone.
- To work in a linked discipline file, close the host and open that file alone. Confirm from the title before any write, and reload the link in the host afterwards.
- Use the bridge's `open_document`, `save_document` and `close_document` commands for document control. Never ask the user to save with a click or keyboard shortcut. Verify saves with file time and `is_modified`.
- Use `export_view_image` to see results. Otherwise check with `probe_ray`, bounding boxes and counts.

## Installing the add-in

Close Revit fully, then:

```
powershell -NoProfile -ExecutionPolicy Bypass -File install.ps1 -Dotnet "$env:LOCALAPPDATA\RevitMcp\dotnet-sdk\dotnet.exe"
```

Compile check while Revit is open: build with `-p:OutDir="$TEMP/revitmcp_check/"`.

- If the Robot 2026.1 integration reports an external-tool load failure in Revit 2026, check the installed Revit build first. The extension requires Revit 2026.5 or later in the 2026 series. Update an older Revit build, restart, and confirm that the Robot link loads before retrying the bridge. If pyRevit also fails, check its `.addin` manifest separately for a missing loader path and verify the compatible loader after repair. [Autodesk 2026.1 integration release notes](https://up1.autodesk.com/prd/2026/RVT/B0C86336-07D8-5096-BC36-5CD1D0B1CCF8/Structural_Analysis_Extension_for_Revit_2026_1_ReleaseNotes.html)

## Known failures

| Symptom | Cause and action |
|---|---|
| Bridge stalls after renaming a level or plan view | Only when a plan view has the same name as its level: Revit asks whether to rename the other one too. Check with `list_views` first. A level with no same-named view renames cleanly (Jalal wal Jamal, Nov 2026). Otherwise rename the view first to something else, or ask the user to answer the dialog. |
| Family conversions vanish | Revit reverted 14 `make_unit_family` conversions with no journaled Undo, cause unknown. Check families are present after each batch. On Makkah a rebuild by name ran right after `edit_family_solids` on the same family: the edit stayed, but the new family and instance vanished, and the old instance was back. Split such jobs into two steps (edit, then check, then rebuild), check the instance id after every rebuild, and rerun only the missing step. |
| Deleting "the old sheet" deleted the new sheets too | `query_elements` with `parameter_name: "Sheet Number"` matches by **prefix**: `JW-4050` also returns JW-4050A to D (Aseer setwork, 29 Nov 2026: 47 new A-D sets deleted with the old sheets; saved state reopened, nothing lost). Before any delete or replace by sheet number, read each hit back with `get_element` and keep only the exact number; never delete an id that a build log lists as a live sheet. Test a delete script on one item and check the survivors before the full run. If a bad delete was not saved yet: open a helper file, `close_document` with `save: false`, reopen the model. |
| A build log still shows an error for a sheet that later built fine | Clear `<k>_error` when the retry succeeds, or a gate that reads the log keeps the old sheet (retire, export). |
| "Curve length is too small" | Geometry under Revit's short curve tolerance, about 0.8 mm. |
| "Sketch plane creation is not allowed in this family" | Old add-in build in the `lines` branch of `build_title_block`. Source is fixed, reinstall. |
| A linked model loads but draws nothing, in every view | The link was made with a forward-slash path (`C:/...`). Revit loads the file but cannot tie the link to it: the journal says "Where is the document?" and `inspect_link` shows `link_doc` null. Delete the link and link again with a backslash path. The add-in now turns paths to backslashes itself (Makkah, 4 Nov 2026). Hand-made links are fine. |
| "One or more of the elementIds cannot be deleted" | Often the active view. Have the user switch view, or update in place. |
| `list_element_types` returns no dimension types | Dimension types have no category. In a model from the default metric template the linear type "Diagonal - 2.5mm Arial" is id 261 and "Arrow Filled 30 Degree" is 237 (scan low ids with `get_element` to confirm). Duplicate 261 as the factory type, set it from `standards/sultan-standards.json`, then set "Type" on every dimension. New dimensions from `create_dimension_string` take the default type again (DAS, 5 Nov 2026). |
| A multi-line note lost all but one line | `set_text_note` replaces the whole text. Read the note first and send every line back, not only the one that changed. |
| Timeout on the first rename in a new model | Template `Level 1` plan and level share a name, so renaming either one opens the rename dialog (DAS, 5 Nov 2026: the level got renamed too, and Revit was then closed). In a new model never rename `Level 1` / `Level 2`: create the named levels, make and open a new plan, then delete the template levels (their views and the Site plan go with them). |
| Comments on a grid: "no such parameter" | Grids have no Comments parameter. Put a grid's source and ASSUMED status in a note on the plan sheet instead. |
| New wall came out "Generic - 200mm" | `get_element` returns the type **name** in `type`, not a `type_id`. Passing `wall_type_id: undefined` silently uses the default wall type. Look the id up with `list_element_types` by name and family, and read the new element's `type` back before saving. |
| A saved batch is missing when the model is reopened | Another writer opened the same released file and saved after you (RCRC EXT, 7 Nov 2026: 13 s apart). Write your claim in the shared ledger before opening, check the file SHA256 and the claim again **right before** `save_document`, and abort without saving if either changed. After a save, prove it by opening a copy of the saved file. On RCRC the claim lives at `writers.<MODEL>` (`state: ACTIVE`, `claim_id`, `baseline_sha256`); a single shared claim slot gets overwritten by other writers. |
| A new wall moved someone else's wall | Auto-join: a wall whose end sits within a wall thickness of the new wall is extended to its centreline (RCRC EXT 355826, 88 mm). `set_wall_axis` cannot undo it, because the join re-applies on regenerate. Snapshot neighbouring walls before creating walls, compare before saving, and abort the save if a baseline wall moved, unless the join is the drawn condition and you record it as a review item. |

## Scripting

Bash heredocs with backslash paths are unreliable. Use forward slashes or write the file directly.
- **Combining selected parts under one mark.** Read back the selected IDs and part names before grouping. Create Parts does not make a Revit assembly and can clear the selection. If the user approves a single replacement family, `make_unit_family` replaces the source elements. Verify that the new instance has the intended Mark, the intended parts and the correct opening size. Check that nearby components outside the selection are still present.
- query_elements returns at most 1000 per call: page with offset, or later elements are silently missed.
- A rebuild script that fails midway leaves its views behind, and the next run cannot reuse their names. Clear views by name prefix at the start of the script.
- Rotating a viewport on a sheet (Rotation on Sheet) also throws it far from its place and turns its title and text. Rotate the crop with rotate_view_crop instead.
- `create_3d_view` makes a 3D view from an eye point to a target, with a section box and a display style. Use it for check views and photos to send the user.
- `query_elements` takes `view_id`: clear a view's own detail lines, text notes and dimensions with it before redrawing, instead of recreating the view and sheet.
- Every new add-in build brings back Revit's "Security - Unsigned Add-In" prompt, which only the user can clear. Batch changes into as few builds as possible.
- `set_view_overrides` takes `color` (and `transparency`) to colour whole categories in a view: the discipline colours for coordination views.
- `set_element_overrides` takes `halftone`, `line_pattern` (a line pattern name, for projection and cut lines), `line_weight`, `hide_patterns` (hides surface and cut fill) and `surface_transparency` (0 to 100). Use 100 for an outline only in shaded views.
- **Direct shapes do not draw material cut hatches in sections.** Anything that must hatch, existing structure included, is made into a family with `make_unit_family` (Generic Model is cuttable), then its phase is set again.
- To rearrange a sheet the generator cannot rebuild (for example a unit merged into another), move its viewports and notes with `move_elements` (dx, dy in sheet mm, read positions off the render). Find a note's id with `replace_text` in `dry_run` mode, with the replacement set to "" so the note is listed. For a 3D view of part of a merged unit, use `create_3d_view` with a section box around that part.
- `replace_text` replaces text in every text note, or in one view with `view_id`: `pairs` [{find, replace}] applied in order, with `dry_run` to list the notes it would change. Use it after renumbering sheets, longest numbers first.
- `inspect_link` lists each link: load status, whether the link is tied to its document, element count and the phase map. `list_phases` lists the phases. Run `inspect_link` after every `link_revit_model`.
- `hide_elements` hides elements in one view (`unhide: true` shows them again). It is per element, so new elements are not covered.
- Link chains block opening: ARCH links MECH and EXT, and ELEC links ARCH. A model cannot be opened while any open model links it, and the last open model cannot be closed through the bridge. When a chain blocks the swap, save and restart Revit on the model needed.
- **Project Browser organization is read-only in the Revit API.** `BrowserOrganization` only exposes getters, such as GetCurrentBrowserOrganizationForSheets, GetFolderItems and SortingParameterId. There is no create, set-folders or set-current, so the bridge cannot group sheets into browser folders. The user sets it once per model: Sheets (all) > Browser Organization > New > Folders by "Sheet Group", sorted by Sheet Number. Grouping still holds through the ISO number order and the drawing index.
- `install.ps1` needs `-Dotnet "$env:LOCALAPPDATA\RevitMcp\dotnet-sdk\dotnet.exe"`. There is no `dotnet` on the PATH.
- Detail lines are the way to draw indicative items in a section view: create_swatch only works in drafting views and sheets. Grey shade is close horizontal lines until a filled region tool exists.

## Compiling and document control

- **Never ask the user to close Revit to compile.** Revit locks the live DLL, so compile-check into a throwaway folder, which works with Revit open: `dotnet build addin/RevitMcp.csproj -c Release -p:OutDir="$TEMP/revitmcp_check/"`. Only a real install needs Revit closed: do it once, at the end, when the user agrees.
- **Native MEP ducts and fittings.** `create_duct_run` makes one straight rectangular duct (system type, duct type, level, width, height, two points at the centreline). `connect_ducts` joins two of them with the duct type's routing-preference fitting:
  - `elbow`: centrelines crossing at the same height;
  - `transition`: in line, with `max_offset_mm` for off-centre reducers;
  - `tap`: a takeoff from a branch end into a main.

  Both need the model's full path. A failure rolls back. Elbow mode refuses a height difference: model the rise or confirm the levels first. RCRC east wing, 7 Nov 2026: 8 reducers and 1 takeoff placed first time.
- **Handlers install without a restart.** With Revit open, `install-sultan.ps1` builds the handlers and calls `reload_handlers`. Check the result with `handlers_info`.
- **Build for Revit's own .NET.** Revit 2026 update 26.5 (5 Nov 2026) runs on .NET 10. A .NET 8 build then fails with CS1705 (RevitAPI needs System.Runtime 10). `install-sultan.ps1` reads the framework from Revit's runtimeconfig and uses the .NET 10 SDK in `%LOCALAPPDATA%\RevitMcp\dotnet-sdk10`. Install that SDK once with Microsoft's `dotnet-install.ps1 -Channel 10.0 -InstallDir <that folder> -NoPath`.
- **If `reload_handlers` keeps loading an old folder** (seen on the Samaya PC, 7 Nov 2026: always `handlers\20261104-075232`), copy the new build's DLL and PDB into that folder, keep the old DLL as `.bak-<date>`, then call `reload_handlers` again. Confirm with a new command name, not only with `handlers_info`.
- **Never send keystrokes to Revit** (SendKeys, PostMessage, Ctrl+S). Revit hung on one. Use list_documents, open_document, activate_document, save_document and close_document.
- A model linked into an open host cannot be opened until the host closes. Linked models appear in list_documents with is_linked true.
- **Close every task-owned Revit document when the task is finished to free memory for other users and work.** Run `list_documents` at the start and note which files were already open. Close only files opened or created for this task (plus files the user explicitly names for closeout); leave pre-existing documents untouched. For each task-owned file with changes, confirm its identity, save with `save_document`, verify the file timestamp and `is_modified`, then close with `close_document` (linked/helper/structure files before the host). For an unchanged task-owned file, confirm identity and close without saving. Never close a document with someone else's unsaved changes. Revit cannot close its last open document through the bridge: leave it saved and report that it remains open; do not force-close Revit or use keystrokes.
- Revit will not close the active document through the API, so close_document brings another open saved document forward first. To close and reopen the last open model (for example to prove a link reloads), first `open_document` a saved helper project (make one with `create_project` in the scratchpad), close the model, reopen it, then close the helper with `save: false` and delete the helper file.
- `close_document` picks the document by **`title`**, not `path`. Without a title it closes the **active** document: on the Hilton job a call with only `path` closed the helper instead of the model.
- The source is `revit-mcp/` in this repository. Edit and install from here. `revit-mcp-project` is an old copy.
- Verify a save from the file's LastWriteTime, not from the return value. `tools/doc_control_check.mjs` runs the check.

## Electrical circuits and panels

- **Voltage types hold plain volts, not internal units.** `AddVoltageType` with a converted value makes a 220 V system about 2370 V, and every panel then refuses it: "The Distribution System can not be assigned" and "The panel and circuit do not match". The add-in now passes plain volts. Systems already made with the old code stay wrong and must be replaced.
- **The panel connector must match the system.** Connector voltage equals the system's line-to-line voltage, or line-to-ground on a two-wire system, and the poles must fit. Single phase 220 V: two-wire system, connector 220 V, 1 pole, part type PanelBoard. Check with `diagnose_panel`.
- **Circuits go in a separate ELEC model** started from `Electrical-Default_Metric.rte`. Build devices with `make_unit_family` and its `connector` option, then `create_circuit` and `create_panel_schedule`.
- **Panel schedule views cannot be exported on their own,** but they can go on a sheet: `place_view_on_sheet` takes a panel schedule view, and the sheet exports.
- **A panel schedule has no view scale.** Its size comes from the template's text, row heights and column widths, about 2 mm text by default, which is tiny on A1. Use `scale_panel_schedule` with a factor (2.4 fills A1) and `slots_from_panel: true` so the slot count follows the panel's Max Number of Single Pole Breakers. An existing view keeps the old look: delete it, `create_panel_schedule` again, and place it again.
- **Ceiling plan view range cannot be raised** with `set_view_range` ("Plan view range is not valid"). Lights recessed above the top of the range do not draw in hidden line, so draw their symbols with detail lines and check every light against the legend.
- **Adding coordination placeholders to an existing electrical model.** Compare the architectural placeholders against the native ELEC devices and circuits before adding anything. When asked to keep existing circuits, add only missing devices in the agreed scope. Verify category, Mark, location and extents, then recheck the circuit inventory. Geometry-only placeholders have no connectors or circuit membership.
- **Device connectors must be Power - Balanced to carry load.** A Power - Circuit connector has no load field, so its circuit reads 0 VA. Pass `system: "PowerBalanced"` in the `connector` option. The field is named "Apparent Power" on the family connector, not "Apparent Load".
- **Read a panel schedule with `read_panel_schedule`,** since the view cannot be exported. Check breaker ratings, because new circuits default to 20 A and the panel's MCB rating to 1 A. Set "Rating" on each circuit and "Mains" and "MCB Rating" on the panel.
- **Restarting Revit for an install:** save every open model through the bridge, close with `taskkill` without `/F`, install, start `Revit.exe` with the model path, then wait for port 48884. It can take over four minutes. Clean test types with `clean_electrical_types` and link models with `link_revit_model`.

- **A model linked into the open host cannot be opened through the bridge.** `open_document` fails with "Object reference not set". Close the host first.

- **Rebuild a placed unit family in place by its own name.** `make_unit_family` with the existing family name loads over it (OverwriteFamily): every placed instance keeps its position, mark and tags and takes the new shape, as long as the parts' lowest corner sits at the same spot of the unit. Delete the one extra instance it places. Build from `Metric Furniture.rft` and set the category after with `set_family_category`: `Metric Casework.rft` carries a 3D view whose camera inflates every instance's bounding box, and the camera cannot be deleted through the bridge.
- **`create_direct_shape` loop errors.**
  - "Curve loops do not satisfy the input requirements" means the outline crosses itself or repeats a corner. The usual cause is one side of a symmetric outline listed in reverse.
  - "Non-planar CurveLoop" on a slanted vertical plane comes from rounding x and y to whole millimetres. Pass the unrounded values.
- **`export_model_mesh`** (read only) returns the triangulated solids of every model element, or of chosen `element_ids` or `categories`, in mm. Use it to measure a scan against the model (`tools/scan_audit.mjs`) or any model geometry in Node.
- **`move_elements` on a wall moves the walls joined to it as well.** Jamb pieces follow the head, and side walls re-trim. Query all wall locations before and after, and treat the changed ones as moved.
- **`sample_point_cloud` returns at most 200,000 points per call.** Sample a long wall in tiles of about 2.5 m, and in two height bands, or the depth images come out sparse.
- **Place copies from `origin_mm`, never from the expected extent.** The family origin is the lowest corner of *all* the solids, so a part that overhangs the unit (a capital wider than its pier) moves it. On Makkah the pier copies landed 10 mm off until they were placed from `origin_mm`. `make_unit_family` also deletes its source shapes, so do not delete them again.
- **Factory-made parts are fixed.** When a part is already made in the factory (Makkah column CAD 03), never change its size in the model; move the parts around it instead. `edit_family_solids` takes `move: [{ids, dz_mm}]` to shift forms inside a family (ids from `inspect_family`).
- **One family for a composed pier or unit, made from one measured instance.** Group the designer pieces per instance in a local frame (wall to room, along the wall), compare the groups, and build from one when they match (mirror copies count as matching). Then delete the other groups and place copies (`tools`: Makkah `pier_groups.mjs`, `pier_family.mjs`).
- **A duplicate of "3D all" keeps its section box.** Units placed outside the shop (exploded copies) vanish in it, and `place_view_on_sheet` then fails with "Object reference not set" because the view is empty. Make those views with `create_3d_view` aimed at the copy, and hide `OST_RvtLinks` in every 3D view on a sheet, since isolation does not hide links (lights from the linked model show otherwise).

- `set_element_overrides` takes `line_color` {r,g,b} (5 Nov 2026) as well as halftone, line_weight, line_pattern, hide_patterns and surface_transparency. White hides the edges of chosen elements while their surfaces still hide what is behind.
- **"Can't keep elements joined" with many walls.** `create_floor` whose edge lies on 100+ wall faces reported a rollback but still left the floor in the model; check with `query_elements` before retrying, or a duplicate floor is made. Put the floor edge 5 mm inside the wall faces. `create_opening` in a wall joined at both ends failed the same way: delete the wall and rebuild it as jamb pieces plus a head piece with `base_offset_mm` at the door head.
- `create_detail_lines` with many connected segments can roll back with "Can't keep elements joined". Send one segment per call and keep the ids in a file, so a rerun deletes the old outline first. Never delete every `OST_Lines` element in a view: that also fails with the same error.

- **Analytical model commands** (5 Nov 2026, `Handlers.Analytical.cs`): `load_family_types` (chosen types from a type-catalog family, for example IPE220 from IPE-Beams.rfa), `create_analytical_members` (start, end, section_type_id, material_id, role column|beam|member, release_start / release_end fixed|pinned|bending, rotation_deg, comments), `create_point_supports` (member_id, end start|end, fixity fixed|pinned; reports skipped ones), `create_load_cases`, `create_line_loads` (kN/m, global axes, hosted on analytical members), `create_load_combinations`.
  - The column role needs a Structural Columns type (IPE-Column.rfa); a framing type gives "sectionTypeId ... not of the category".
  - Point supports need a model from a structural template. In an architectural model `NewPointBoundaryConditions` returns null. The reference is `member.GetReference(new AnalyticalModelSelector(AnalyticalCurveSelector.StartPoint|EndPoint))`; a `new Reference(node)` is refused.
  - `create_project` makes the new model active. Note the active document first and give it back with `activate_document`, so another session on the same Revit keeps its model.

## Robot Structural Analysis (RobotOM COM, 5 Nov 2026)

`tools/robot/robot_build.ps1 -Model m.json -Rtd out.rtd -Results r.json` builds a 3D frame in Robot 2026, runs it, saves the .rtd and writes forces, displacements and reactions. `tools/robot/aisc_check_hoarding.mjs` is the DAS example of the AISC 360 member, deflection and base checks on those results. Lessons:
- Run all Robot calls in ONE PowerShell process. When it ends, Robot closes; a new process gets a fresh Robot that throws RPC_E_SERVERFAULT until it has started. Wait for `$app.Project` before the first call.
- PowerShell variable names ignore case: a loop `$s` overwrites the structure `$S`. Use distinct names.
- PowerShell 5 `ConvertFrom-Json` gives decimals; cast every value to `[double]` / `[int]` before passing it to Robot.
- `Nodes.Get(id)` returns null from PowerShell; label nodes through a selection (`Selections.Create(I_OT_NODE)` + `Nodes.SetLabel`) or `Nodes.GetAll().Get(i)`.
- A US install has only AISC/AISI/... section databases: add `EURO` to `Preferences.SectionsActive` before `LoadFromDBase("IPE 220")`. Material S275 is not in the US base: define it (E 210 GPa, RO 77 kN/m³, RE 275 MPa).
- Releases: `I_BERV_NONE` = no release (rigid), `I_BERV_FIXED` = released. Swapping them makes every brace carry nothing and the model a mechanism (huge displacements).
- `FX > 0` is compression. Set `CalcEngine.AnalysisParams.IgnoreWarnings` so a warning cannot stop the run.
- Check the post orientation from the results: if wind gives Mz (weak axis), set `Gamma = 90` and run again.
- Always check equilibrium (sum of reactions = applied load) before reading forces.
- **Structural report = Robot's own calculation note** (user, DAS, 5 Nov 2026: "the report should be extracted from Robot"). `tools/robot/robot_report.ps1 -Rtd x.rtd -Rtf note.rtf`: opens the model, sets metric units, adds a 3D view, the My diagram and the standard tables (sections, nodes, bars, supports, loads, combinations, reaction envelope and totals, displacements, forces, stresses) and saves with `PrintEngine.SaveReportToFile(..., I_OFF_RTF_JPEG)`. Word only converts it to PDF; nothing is added. Add tables with `PrintEngine.AddToReport($table.Printable)` (passing the table itself fails). Units: a US install prints ft/kip; set `Units.UseMetricAsDefault`, force "kN", and for moment and stress the complex unit `Name` + `Name2` ("kN" + "m", "MN" + "m" = MPa).

## SultanRevitMCP: loader and hot reload (installed 4 Nov 2026)

The add-in is split in two:
- `revit-mcp/loader/` → `SultanRevitMCP.Loader.dll`: socket server on 48884, command queue, handlers host. Revit loads it at start. It changes rarely, and a change needs one restart.
- `revit-mcp/handlers/` → `SultanRevitMCP.Handlers.dll`: every command. It compiles the same `addin/Handlers*.cs` sources, plus `Entry.cs`.

**New or changed commands:** run `revit-mcp/install-sultan.ps1` with Revit open. It builds the handlers into `%LOCALAPPDATA%\SultanRevitMCP\handlers\<yyyyMMdd-HHmmss>\` and sends `reload_handlers`.
- The loader reads the DLL from bytes into a collectible load context: nothing is locked, the old build is unloaded, and Revit stays open.
- Revit never loads the handlers DLL itself, so there is no "Always Load" prompt for command changes.
- `handlers_info` reports the loaded version.
- To roll back, delete the newest version folder and call `reload_handlers`.
- **Check the version after every install.** If `handlers_info` still names an older folder and a new command says "Unknown command", the running Revit is not picking up new folders (seen 4 Nov 2026: it stayed on 20261104-075232 through several installs, sandboxed or not). Work-around: copy the new `SultanRevitMCP.Handlers.dll` and `.pdb` into the folder it names (keep a backup of the old DLL), then call `reload_handlers`. The loader reads the DLL as bytes, so the copy is not locked. The cause is not found yet. Seen again 5 Nov 2026: `reload_handlers` returned `version 20261104-075232` after a new build; the copy work-around fixed it.

**One-time switch:** with Revit closed, run `install-sultan.ps1 -Loader`. It retires `RevitMcp.addin` to `.bak`.

**Signing:** the user runs `sign-loader.ps1 -Setup` once, then `sign-loader.ps1` after each loader install. It is the user's action because it changes which certificates Windows trusts.

**Still needs a restart:** changes to the loader, a Revit update, or an add-in crash.

## Several Revits at once, one per session (SultanRevitMCP)

The cause: one Revit, one port and one active model. Two sessions on the same Revit switch each other's active model, and commands land on the wrong file.

**One Revit per session or model.** Revit runs several copies on one machine under one licence (about 2 to 4 GB RAM each with a shop model).
- The loader takes the first free port from 48884 to 48899 (`REVIT_MCP_PORT` pins one).
- It writes `%LOCALAPPDATA%\SultanRevitMCP\instances\<pid>.json` with its port and open models, kept current on open, create, save-as and close.
- `handlers_info` reports the port and pid.

**`tools/rvt.mjs` routes each call by model name:**
1. `REVIT_MCP_PORT`
2. else the Revit that has `params.document` (or `useDocument(title)`, or `REVIT_DOC`) open
3. else 48884

Stale registry files of closed Revits are removed.

**`document` parameter on every command:** the command works on that open model (title or full path) without activating it, so no session switches another's active model. Commands that need the UI still act on the active model: active view, selection, `open_view`, view image export of the active view. Pass `view_id` where a command takes one.

**How to work:**
- Start one Revit per project: `Revit.exe "<model.rvt>"`.
- In each session's scripts, call `useDocument("<title>")` once, or set `REVIT_DOC`.
- For the MCP server, set `REVIT_MCP_PORT` to that Revit's port. Read it from the registry file or `handlers_info`.

Each Revit still runs its commands one at a time.

## Makkah lessons (4 Nov 2026)

- `reload_link` (optional `name`) reloads linked models from disk after they were edited in another Revit. Run it in the host, then `inspect_link`, before any coordination check.
- **Reading a linked model leaves its link unloaded.** To read the existing shell (EXT), close the host, open EXT, read it, reopen the host, then close EXT. The host then shows the EXT link unloaded (the existing slab and walls vanish from renders) until `reload_link` runs. Always reload after this swap.
- **Fit joinery to the existing structure from EXT, not from the designer's file.** On Makkah, the designer's niche pegboards and the gate lunette sat 30 to 400 mm inside the existing rear column. Read the column from EXT and wrap it: a front board just in front of the face, sides tight to it, and the wall boards trimmed to meet the sides.
- **Linked models draw their own levels in host sections, so every level shows two or three times.** The API cannot hide a category inside one link. Fix: set "Building Story" = No on the host's own levels, then `hide_linked_levels` (view_ids) adds a filter "Building Story = Yes" hidden to each view; host filters also act on linked elements. Run it on every new section or elevation.
- `create_detail_lines` draws a true arc when a line has a `mid` point (start, mid, end). Use it for arch set-outs instead of short segments.
- `load_family` takes `overwrite: true` to load an edited .rfa over the loaded one; placed instances stay put.
- `api_members` (type) lists a Revit API type's members, to check what the API allows before writing a command.
- `sheet_browser_info` reports the Project Browser sheet grouping (organisation name, folder parameters). See "Sheet groups" in views-and-sheets.md.
- **Pin the port when a model is open in one Revit and linked in another.** The client routes by title and can pick the Revit where the model is only a link (Makkah: ELEC in the second Revit links ARCH, and calls for ARCH went there). Set REVIT_MCP_PORT.
- `remap_shapes` (element_ids, axis, from[], to[], optional source_document) refits direct shapes in place by a piecewise-linear map along one axis: the way to stretch a joinery run to new bay sizes. Flat faces are rebuilt whole (no triangle edges). Read the geometry from an untouched backup with source_document when a first pass went wrong. Makkah 880 arch refit, 190 pieces.
- **A model opened while another Revit still holds it opens read-only;** save_document then fails with "The file is read-only". Close it and open it again, writable, in one Revit only.
- `create_project` works now: it closes the hidden in-memory copy before opening the saved file. Use it with the metric MEP templates (`Mechanical-Default_Metric.rte`, `Electrical-Default_Metric.rte`).
- `create_floor_plan` takes `ceiling: true` for a reflected ceiling plan.
- `set_view_overrides` takes `categories` (an array), not `category`. A wrong key fails silently inside a `.catch`.
- Views made in an MEP model get the template's view template, which locks View Scale and Detail Level. Set "View Template" to `-1` first.
- A fresh RCP made in ARCH after the MEP links were added showed none of the host ceilings (cause not found). `duplicate_view` of a working RCP was fine: build coordination views as duplicates.
- There is no way to list revisions. Each script run that calls `create_revision` adds another one (Makkah got four). Keep the revision id in a file per model and reuse it.
- A new model has no "Sheet Group" parameter: add it with `ensure_project_parameters` (category OST_Sheets) before making sheets.
- In `add_titleblock_revision_schedule` the field "Description" was not found; check the field names before placing, as the schedule cannot be removed through the bridge.
- Write scripts with paths and line breaks through a file editor, not bash heredocs: backslashes and 
 were lost several times.

**Installed and proven (4 Nov 2026):**
- Revit started with the new loader and the bridge answered in about a minute, with no "Always Load" prompt.
- `install-sultan.ps1` built a new handlers version and loaded it into the same running Revit (same pid), with every command working after the reload.
- The old `RevitMcp.addin` is retired to `.bak`; do not run the old `install.ps1`, which would bring it back.
- From now on, add or change commands with `install-sultan.ps1` and never restart Revit for it.

## Text commands (4 Nov 2026)

- `list_text_notes` (optional `view_id`, optional `contains` list) returns each note's id, full text, view and sheet. `get_element` does not return note text.
- `set_text_note` (element_id, text) replaces a note's whole text. Use `\r` for line breaks, as the notes on our sheets do.
- `add_family_text` puts fixed text into a loaded family and reloads it (see `title-blocks.md`).
- After a level change, notes, level ticks and dimension reference lines in sections stay at the old height. List them with `list_text_notes` and `query_elements` (OST_Lines in the view), then move them with `move_elements` dz_mm. Dimensions tied to the lines follow.

## Title block commands (4 Nov 2026)

`list_family_images`, `replace_family_image`, `list_family_parameters` and `bind_shared_parameters` are in `addin/Handlers.FamilyImages.cs`. See "Labels that show blank" in `title-blocks.md`.
- **The Home screen runs no commands.** A Revit with no model open takes the socket call but never runs it ("did not pick up the command within 30 seconds"), with no dialog to clear. Open any model first.
- **Sessions share one Revit.** The same error also comes when another session's long command holds Revit. That command was never run, so `revit-mcp/client/rvt.mjs` now sends it again every 5 s, for up to `REVIT_MCP_WAIT_S` seconds (600 by default). A long script is no longer left half-built (it broke a fabrication sheet on Makkah, 5 Nov 2026). Scratch scripts should import the repo client, not a copy of it.
- **Revit 2026.5 broke the handler build (6 Nov 2026).** After the update, RevitAPI 26.5 references System.Runtime 10, and `install-sultan.ps1` fails with CS1705 because the handlers target net8.0 and only the .NET 8 SDK is installed. The running bridge still works; only new commands cannot be built. Fix: install the .NET 10 SDK into `%LOCALAPPDATA%\RevitMcp\dotnet-sdk` and retarget the handlers project. Until then, do the job with existing commands (Makkah colours: `set_family_material` per family instead of a new rename command; `rename_materials` is written in Handlers.cs but not built yet). Also on 5 Nov the update made Revit hang at start-up on skyscraper.autodesk.com several times; it ran again after the update finished.
- **A model open in another Revit opens read-only, with no warning.** On Makkah (5 Nov 2026) Revit was restarted with the model while another session's Revit took port 48884. A pinned `REVIT_MCP_PORT=48884` then opened a second, read-only copy there, and 16 sheets built on it could not be saved. Before pinning a port, read `instances()` (or `%LOCALAPPDATA%\SultanRevitMCP\instances`) to see which Revit holds the model. The client now refuses `open_document` when another Revit already has that file. A save that answers "The file is read-only" means you are in the wrong Revit.
- **`remove_z_band` keeps a cut solid as one part:** the piece below and the dropped piece above are joined again. For a family cut before this fix, `join_family_solids` (element_id, form_ids) joins touching forms of one material. Pass only the forms on the cut line, so separate boards that just touch stay apart.
- **Shadow gap.** Joinery stops at least 20 mm under the ceiling. To lower a family that is too tall, take a band out with `remove_z_band` at a height where no part has an edge (read edges from `inspect_family`), so profiled cut-outs below are not touched. `tools/fab_sheet.mjs` refuses a unit closer than 20 mm when `config.ceiling` is set.
- **A cloud model cannot be linked through the bridge yet:** `link_revit_model` takes disk paths only. A `CLD:\` path from a journal fails. Link ACC models by hand (Insert > Link Revit > Autodesk Docs) until a cloud option is added.
- The loader still loads only the old version folder (see above). Copying the new DLL and PDB into that folder and calling `reload_handlers` worked three times in a row today.

## Aseer Type 4 lessons (4 Nov 2026)

- **Pass `document` on every call when another session shares the Revit.** The active model flipped to another session's file twice in one hour. The MCP tools do not take it yet, so script through the socket with `"document": "<title>"` (export_view_image works this way too and returns the PNG as base64).
- **A ready socket client for this:** a 20-line Node `call(command, params)` that writes `{command, params}` + newline to 127.0.0.1:48884 and parses the reply (KAC: `Revit Files_workscripts
v.mjs`). Pass JSON through stdin or a file; Windows paths in an inline heredoc lost their backslashes, so use forward slashes. An MCP call made while another session has its model active fails with "No element with id": that is the active-document flip, not a bad id.
- **`make_unit_family` puts the family origin at the bounding-box minimum of the elements, not at 0,0.** Read `origin_mm` from the result and offset every placement by it (KAC frame: origin at local -250, 58).
- **Never send bridge writes in parallel** (`Promise.all` over `create_text_note`): the add-in answered "Object reference not set" and left about 90 duplicate notes behind (KAC, 5 Nov 2026). Send writes one at a time; before re-running a sheet script, delete the sheet’s text notes (`query_elements` view_id = sheet, category OST_TextNotes).
- **Dimensions from `create_dimension_string` hang on detail ticks (OST_Lines).** Deleting a view’s detail lines to redraw swing lines also deletes its dimensions: redraw them after. **Edit a sheet note’s text with `replace_text`** (socket only): `pairs: [{find, replace}]`; text notes expose no Text parameter through `get_element`.
- **Imports show in `query_elements` with family `Import Symbol`** and a category named after the DWG file; filter on the family to halftone them. Hide the template’s default building elevation marks with the display name `Elevations` (`OST_Elevations` is refused).
- **A model from `Samaya Factory.rte` has no "Samaya ISO 129-1 Blue 5mm" dimension type** and the bridge cannot create one; `create_dimension_string` then uses a 2.5 mm default type. Add the type to the template, or a bridge command, before issue.
- **Glass hides what is behind it in hidden line.** A front view of a showcase must be a section that cuts just inside the front glass, not an elevation. Cut past any thin inner rings (the Aseer recess ring is 15 to 27 mm in), or the ring's front wall shows as a solid black band across the view.
- **Reading a DWG without opening AutoCAD:** run `accoreconsole.exe /i <copy.dwg> /s <script.scr> /readonly`. AutoCAD's secure load refuses LISP files from the temp folder; do not change SECURELOAD, put the LISP inline in the .scr instead. There is no ActiveX in accoreconsole (`vlax-ename->vla-object` returns nil): read DXF codes with `entget` and block contents with `tblsearch` and `entnext`.
- **Design-team layouts exported from Revit keep the Revit coordinates and family origins:** case positions can be taken from the block insertion points, corrected by each block's own extents (the Aseer 1400 x 800 case origin is 108 mm off centre).

## Sheet copying lessons (Aseer Type 4 lighting sheets, 4 Nov 2026)

New commands: `create_text_notes` (many notes in one step, each with type, wrap `width_mm`, align), `place_image` (2D view or sheet; `height_mm` stretches to an exact box, `foreground` draws it over model surfaces), `set_family_text_size` (gives one family text or label its own smaller type: fixes a title block label that runs out of its cell).
- **Revit does not cut casework in plan.** It draws the whole family from above, so a glass hood top hides everything inside the case, whatever the view range. In a showcase plan, hide the case and draw its outline and glass line with detail lines; objects and luminaires then show.
- **Raster images default to the Background draw layer** and hide behind model surfaces in hidden line. `Draw Layer` 0 is Foreground, 1 is Background (the reverse of what it looks like). Use `place_image` with `foreground: true`.
- **rotate_view_crop on Revit 2026 plans:** the crop region is an uncategorised Element named like the view, not a Viewers element; the command now finds it. Rotating keeps the crop's on-screen size, so crop to the final on-sheet shape first.
- **Reading CAD sheets:** AutoCAD MTEXT over 250 characters keeps its first parts in DXF group 3; join them with group 1, or the start of long notes is lost.
- **PowerShell scripts:** variable names ignore case (`$R` overwrites `$r`, `$T` overwrites `$t`), and `$pid` is reserved. Use distinct names for vectors and scalars.
- **Cloud (ACC) models link only into cloud hosts (4 Nov 2026).** `link_revit_model` now also takes `region`, `project_guid` and `model_guid` (from a journal's `CLD:\US\{project}...\{model}` path), but Revit refuses it into a local model: "This Document is a not cloud model". This replaces the older note above. For a local host, open the ACC model, Save As a detached copy into the project's `Rvt\Linked\` folder, link that, and write its date in the link's comments.
- **`save_cloud_copy` (region, project_guid, model_guid, save_path)** opens an ACC model and saves a standalone central copy on disk, then closes without synchronising (Revit will not detach a cloud model on open). Aseer: 510 MB cloud model, copy 424 MB in 55 s. Link that copy into a local host.
- **Read a linked model by name.** `document` may now name a linked model for read commands (levels, query, element boxes); writes to it fail, as Revit keeps linked documents read-only.
- **Check a link's levels before trusting origin to origin.** The Aseer ARCH model's basement floor sits at +4200 internal, so a host FFL +0.000 plan cut at 1200 showed nothing. Plan XY matched exactly (its grids lie on the host's, which came from the design team's DWG); moving the link -4200 put its floor on the host FFL. Write the shift in the link's Comments.
- A `RevitLinkInstance` reports no bounding box through `get_element`; take building extents from grids or from the link's walls.

## Subcontractor DWG sheets (GBH WD Submittal 16, 4 Nov 2026)

- **GBH draws sheets in model space at a scale (13 on Submittal 16), not on layouts.** Find each frame from the title block's fixed labels: their sheet positions are known from our title block family, so origin = label position - label sheet position x scale.
- **AutoCAD Mechanical objects are proxies in plain AutoCAD.** They block WBLOCK ("proxy object that does not allow copying"), cannot be scaled, moved or erased, and `-EXPORTTOAUTOCAD` in accoreconsole does not convert them. Cut a sheet by erasing everything else and saving a new DWG; the proxies left behind stay at their old positions.
- **Import such a cut into a plan view, not a drafting view.** `import_cad` (view_id, path, color?) imports in mm, origin to origin. A plan view's crop region clips the import, so stray proxies far away disappear; a drafting view cannot crop. Hide the model and links in that plan view.
- A title block shows "1 : 1" for a sheet whose only views are 1:1. To read "As indicated", give one other view (the key plan drafting view) a second scale, with its content scaled up to match.
- **`create_filled_regions` (view_id, regions [{points, color}])** makes solid fills in any 2D view, sections included (points are projected onto the view plane). Use it for finish shading on schematic views; keep fills off the object zone, since detail items draw over model elements.
- **PowerShell traps seen again:** `| Select-Object -First n` stops the script feeding it (a PDF page render stopped after page 1); and `$W` and `$w` are one variable.

## Shared models and sheet lists (Aseer, 5 Nov 2026)

- **`create_sheet_list` takes `filters`**: `[{ "field": "Sheet Name", "op": "begins_with", "value": "Type 4" }]` (ops: equals, not_equals, contains, not_contains, begins_with, not_begins_with; a filter field not in `fields` is added hidden). Use it whenever one model holds more than one submittal: an unfiltered live index picks up every sheet in the model (the Type 4 cover listed the Type 1 sheets).
- **`open_view` works only on the active model.** With another session's model active it fails with "Not a view of this document". Scripts that open a view only so they can delete the current sheet must wrap it in try/catch: a model that is not active has no open view to protect.
- **Revision fields are read-only to `set_parameter`** (Description, Date, Issued to/by). An unissued revision with the wrong text: delete it, `create_revision` again, then `set_revision_sequence` (`revision_id`, `sequence_id`) and `set_sheet_revisions`. Keep the description short (about 22 characters on the Aseer title block): longer text wraps and clips the row.
- **No like_revision_id on the live bridge (Madina 2, 11 Nov 2026):** when the loaded handlers build is older and `set_revision_sequence` wants a `sequence_id` you cannot read, check `list_revisions`: if every revision sits in one sequence with numbers 00..N and no gaps, `set_revision_numbering` (name, start 0, min_digits 2) moves all of them, the new one included, into a fresh sequence of the same style; every number stays and the new one gets N+1. Read `list_revisions` again to confirm. If `reload_handlers` keeps reporting an older build than the newest folder, say so to the user; do not delete other sessions' build folders.
- **After Revit restarts, check `handlers_info`.** The loader may pick a different version folder than the one last used; copy the newest build's DLL and PDB into the folder it names and call `reload_handlers`.
- **`make_unit_family` takes its category from the template.** Metric Furniture gives a family Revit never cuts in section or plan; use Metric Generic Model for anything that must show cut (decks, slopes, glass) in sections. Type 4 used Furniture and had to redraw its cases as outlines on the lighting sheets; Type 1 uses Generic Model and is cut with its material hatch (Aseer, 5 Nov 2026).
- **Startup add-in errors block the bridge.** An "External Tools - External Tool Failure" dialog in the Revit that owns the bridge port stops every command ("did not pick up the command within 30 seconds"). Find the port owner (`Get-NetTCPConnection -State Listen -LocalPort 48884`), then close that Revit's dialogs; there can be several in a row.

## Fabrication CAD for the factory (Madina 1, 5 Nov 2026)

The manufacturing department wants clean CAD with polylines, beside the PDF set. Put both in the order folder: `Samaya/Orders/<year>/<no. name>/Final Fabrications Drawings/PDF` and `/CAD`.

1. **PDF:** `export_sheets_pdf`. Make one combined set (cover, GA and fabrication sheets) and one with the fabrication sheets only.
2. **DWG:** `export_sheets_dwg` with `sheet_ids` and `folder`. It writes one DWG per sheet, named "<number> <name>". Views are merged (no xrefs), units are mm, the format is AutoCAD 2018.
3. **Clean:** run `tools/cad/fab_clean.scr` through AutoCAD core console on each DWG (`tools/cad/fab_clean_all.sh <folder>`). It does this:
   - explodes every model-space block, nested too;
   - JOINs all lines and arcs into polylines;
   - removes uncropped views. A viewport that runs outside the sheet limits (usually a 3D view with the crop off) is erased, with the model geometry it shows;
   - detaches images, purges three times plus regapps, runs AUDIT and saves in paper space.
4. **Check by plotting the layout to PNG**, then copy the files.
   - Leave out sheets that are only 3D (for example the exploded view); they stay in the PDF.

Core-console lessons:
- QAEFLAGS can't be set, so explode one entity at a time: `(command "_.EXPLODE" e "")`, with the empty string.
- PEDIT Multiple crashes the core console. JOIN with `_ALL` from a script line works.
- `entdel` doesn't delete a paper viewport while TILEMODE is 1. Collect the entities and ERASE them after TILEMODE 0.
- There is no VLA in the core console.

Bridge note: this Revit loads handlers only from the folder `handlers\20261104-075232`. To get a new build in, back up the DLL there and copy the new DLL and PDB over it, then call `reload_handlers`. Other sessions do the same.
- **`set_element_overrides` takes `surface_fill_color` and `cut_fill_color`** ({r,g,b}, solid fill). Use it to shade a showcase body in its finish colour on lighting sheets without drawing fills by hand (Aseer Type 1, 5 Nov 2026).
- **Rebuilding a sheet from an issued PDF** when the DWG is older than the issue: `work/tools/pdf_sheet_dump.py` (PyMuPDF; rotate text direction with the page) + `t1_sheet_prep.py` (fit PDF plot to sheet mm on texts common to both, keep text and table lines outside the view panels, grey header bands from the page render). Aseer fit: X = 1.0323 x - 19.2, Y = 1.0324 y - 20.26.
- **PowerShell traps hit again:** variable names are case-blind (`$w`/`$W`, `$s`/`$S`, `$h`/`$H`, `$d`/`$D` all clashed in one session and silently shortened a family); a bare `-150` passed to a script function arrives as a string (write `(-150)`); Windows PowerShell 5 has no `? :`.
- `export_view_dwg` (view_id, folder, file_name, solids "acis" | "mesh") exports one view to DWG (mm, 2018). Use "acis" for the carpentry 3D model: true 3D solids the workshop can edit (`tools/carpentry_3d.mjs`). `export_sheets_dwg` keeps polymesh for sheets (5 Nov 2026).

- **PDF only, no DWG (e.g. a subcontractor sheet sent as PDF):** AutoCAD's `-PDFIMPORT` runs in accoreconsole (`F`, file, page, `0,0`, scale `1`, rotation `0`, then SAVEAS). It keeps the PDF's own drawing scale (GBH's 1:13 model units came back exactly), and true-type text stays text; SHX captions come in as lines. Feed the DWG into the same cut/import tools as a native DWG, and name views from their text labels, not captions.
- **Revisions with Per Sheet numbering:** `create_revision` and `set_revision_sequence` fail while numbering is Per Sheet. Switch to Per Project (`set_revision_numbering_mode`), create the revision and set its sequence, then switch back. `set_sheet_revisions` works in either mode.
- **Plan overrides hidden by a link:** a linked model's own casework at the same spot draws over a host element's colour override. Hide that category in the view (the link follows the host's category visibility).

## CAD geometry and datum checks (6 Nov 2026)

Use `inspect_cad_geometry` on an ImportInstance to read source layer counts and vector endpoints without exploding the import. Filter by layer and page large results. Nested block transforms are accumulated; output coordinates are host-model millimetres. These are CAD reference vectors, not evidence that the design was built.

`inspect_datums` reports actual grid endpoints (optionally transformed from a Revit link) and source level elevations. `set_elements_pinned` pins specific elements and returns the resulting states; use it on datum links. Neither command establishes Copy/Monitor relationships or a verified survey transform.

### CAD filled regions and surfaces

`inspect_cad_geometry` also reports non-curve object kinds by layer. With `include_surfaces: true`, upward planar faces of CAD solids return closed tessellated loops in host mm; their areas are explicitly source-symbol areas. With `include_meshes: true`, hatch meshes return boundary edges with shared triangle edges removed. These flags default to false to keep ordinary curve responses small. CAD fills can be wall hatches or existing-context shading: do not treat every large fill as a floor plate. Match its layer, source label and plan context first.

## Builds from the Claude desktop app do not reach Revit (10 Nov 2026)

The Claude app is an MSIX package: files its shells write under %LOCALAPPDATA% go to its private copy (`%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Local\SultanRevitMCP\handlers`), so `install-sultan.ps1` builds there and Revit keeps loading the older build it can see. Copy the new version folder to the real `%LOCALAPPDATA%\SultanRevitMCP\handlers` with a process started outside the package (`Invoke-CimMethod Win32_Process Create` running robocopy), then call `reload_handlers` and check that `version` is the new folder.

**Federated model (Makkah, 10 Nov 2026):** `Rvt/FED/<Project>_FED.rvt`, made with `create_project` from `template/Samaya Factory.rte`, links EXT, ARCH, MECH and ELEC origin to origin with backslash paths (`scratchpad mak/fed_build.mjs` pattern). A model that is open in the same Revit cannot be linked ("Revit created no usable link type"): save and close it there first. ARCH also links the other models, so set those links to Overlay in ARCH if nested copies show twice in the federated model.

**Every CAD file we send is polylines (user, 11 Nov 2026: "when export CAD should be polyline").** Revit exports each family as a block of loose lines and arcs. Run `tools/clean_sheet_dwg.ps1 -Files <dwg> -Explode` on every DWG before it leaves: it explodes all model-space blocks, removes overlaps and joins lines and arcs into polylines (check the report: `lines=0 arcs=0`). Add `-ModelTab` for true-size view exports so the file opens on the model. Dimensions and text stay as they are. For a true-size (1:1 mm) DWG of one view, put the view alone on a sheet with no title block (`title_block_type_id: -1`) and export the sheet: model space comes out 1:1 (Makkah arch elevations, `scratchpad mak/arch_cad.mjs`).

**PDF export of wall elevations full of pegboard holes can crash Revit (Makkah A-2111, 11 Nov 2026):** three 1:15 wall sections with every pegboard hole drawn hung `export_sheets_pdf` past the 280 s client timeout and then took Revit down, twice. `export_view_image` of the same sheet works. Before exporting such a sheet, set those views to Detail Level Medium (or hide the pegboard holes), and never retry a PDF export that has already hung once.

**`rotate_elements`** (10 Nov 2026): turns elements about a vertical axis, each about its own point or about `center`. Use it to turn a placed device (a DB, a panel) instead of placing a new turned copy, which would lose its circuits.

**Measure existing structure by rays, not by bounding box (Makkah FS-1, 10 Nov 2026).** The EXT "Front Pier" box was 1310 wide because it took in the lintels; rays along its shop face (`probe_ray`, 25 mm steps, then halving to the edge) gave the real column, 721. Size joinery to the measured face.

**Writing JS from PowerShell breaks** (`node -e` with quotes and `\n`, regex replace through `-replace`): use the Edit tool, or `[IO.File]::ReadAllText` / `.Replace()` / `WriteAllText` with literal strings. Check new names against the whole file first (`SIDE` already existed in `fab_sheet.mjs` as the figure outline). Never round-trip a script through Windows PowerShell `Get-Content` / `Set-Content`: it reads UTF-8 as ANSI and writes it back double-encoded, which breaks the Arabic order-folder paths (Makkah `pkg.mjs`, 10 Nov 2026). Use `[IO.File]::ReadAllText($f, [Text.Encoding]::UTF8)` and write with UTF-8 without BOM.

## Sheet sets for export

`save_sheet_set` saves a named sheet set (Print / Export PDF / DWG > Selected views/sheets). `tools/sheet_sets.mjs <model>` makes `<CODE> 00 ALL`, one set per Sheet Package and one per fabrication item group; run it after `sheet_groups.mjs`.

- **reload_handlers did not take a new build (11 Nov 2026).** In Revit pid 18940 the loader kept loading `handlers\20261111-073716` after newer builds (`074519`, `074648`, a fresh copied folder) were built, with or without the shell sandbox, although `NewestBuild()` in `loader/HandlerHost.cs` sorts folder names newest first. The installed loader DLL (4 Nov) may not match the repo source. Until this is found, a handler change (e.g. `edit_family_solids` `profile`) is only live after a Revit restart; agree it with any other session using that Revit first. Check with `handlers_info` after every install: the `version` must be the folder just built. After a Revit restart (user OK, 11 Nov 2026) `reload_handlers` took the newest folder at once, so a restart clears it.

## Moving sheets between models (Madina 1, 11 Nov 2026)

Revit cannot copy a sheet across models, so `tools/move_sheets.mjs` rebuilds it. These commands do the work and are general:

- `copy_view_contents`: a view's own annotation (text, detail lines, regions, symbols) into a view of another open model, origin to origin. Linear dimensions are left out on purpose: Revit silently deletes a copied dimension whose references are not in the target, while still counting it as copied.
- `match_view_settings`: scale, detail level, crop and annotation crop, view range, phase and per-category visibility and overrides from one view onto another across models.
- `create_view_like`: a section or 3D view in another model facing the same way. The frame comes from the view's own right, up and view directions; the crop box axes can be mirrored, which made sections look the other way and flipped every copied note. It refuses to finish unless view and right directions both match.
- `read_view_dimensions` / `create_dimensions`: dimensions saved to JSON with portable references (grid or level by name, detail line by end points, element by stable reference plus its model) and rebuilt in the target. Run the read with the source open and the create with the target alone, so its links are loaded.
- `read_type_parameters` / `apply_type_parameters`: make a same-named type match (dimension and text types). Template and older models carry types with the standard names but other settings (black 2.5 mm dimensions, wider text that ran off the sheet).
- `save_family_copy`: save a loaded family as .rfa. The repo `title-blocks/Samaya Factory A1.rfa` had no revision table; it is now the copy in use in ELEC.
- `update_revision`: change a revision's description or date (not a parameter in Revit). Keep the "moved" revision to one line; five two-line rows overrun the title block's revision panel.
- `list_revisions` with `sheet_id` returns the revisions on that sheet; `open_document` answers "Unresolved References" itself (Ignore and continue) and reports it.

Order that works: open the source, open the target, `move_sheets.mjs`; read dimensions and types from the source; close the source; open the target alone, reload its links, add grids (copied from the source by name), apply types, create dimensions, fill Project Information, render every sheet; back up, delete the old copies, run `sheet_groups.mjs` and `sheet_sets.mjs`.

Open-model rules met on the way: a model linked into an open model cannot be opened (open the linked one first); links of a model saved while their source was open stay Unloaded until `reload_link`; Revit will not close the last open model through the API (keep a small family open as a placeholder while switching); a new revision joins Revit's default Numeric sequence unless `set_revision_sequence` with `like_revision_id` moves it; the active view cannot be deleted (`open_view` another first); an empty view cannot be placed on a sheet.

## Editing family parts in place (Madina 2 E-C1, 11 Nov 2026)

- `edit_family_solids` deletes forms by id and adds boxes; `set_family_material` takes `form_ids`. Form ids change every time the family is reloaded, so run `inspect_family` again right before each call. With old ids the call reports changed 0 and does nothing.
- `trim_family_solids` cuts free forms only, sink bowls included. Keep the box off parts that must stay.
- `replace_text` without `view_id` changes every note in the model, shared detail views too (the hinge detail is on several cabinet sheets). Pass `view_id`, or set the one note with `set_text_note`.
- Check which build the bridge runs (`reload_handlers` returns its version). If it is older than the source, newer commands (`trim_family_solids`, `save_family_copy`, `like_revision_id`) are missing. Do not add a revision that lands on the wrong numbering; wait for the current build.
- The live Madina 2 model is `ARCH/Madina 2 (Lorich)/Madina2_ARCH_01.rvt` (the bridge instance file names it). Back up that file, not the old copy in ARCH.
- A unit family made from the Furniture template is not cut in sections or plans (outline only). Use the Generic Model template, or set_family_category OST_GenericModel, for anything that needs cut details. Each make_unit_family rebuild resets the category from the template.
- A detail section made with create_section drew no CF-1 at all while the fab_sheet Section A did (same template, phase and clip); duplicating the working section and cropping it in view coordinates (set_view_crop takes view-local mm on sections) worked. set_element_overrides hide_patterns shows the joint lines that a solid cut fill hides.
- Deleting a revision renumbers every later one in its sequence: never delete one that is on someone else's sheets.

## One model, one Revit

- Never open a model in a second Revit while a script works on it. The client routes calls by model title, so with two copies open the calls can land in the wrong copy: the second copy opens read-only (write lock failed), the work goes into it, and it is lost or saved under another name when someone closes it. This happened on the Aseer setwork model, 29 Nov 2026.
- `rvt.mjs` now refuses a call when the named model is open in more than one Revit. Close the extra copy, or pin the session with `REVIT_MCP_PORT`.
- After a crash or a stray copy: compare the main file and any recovery copy by reading the Revit journals first (which instance opened what, when each was saved). Then keep the last clean save by the single writer as the master, and keep the other copy until the user decides.
