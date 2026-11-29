# Rev 02 of the showcase structural design basis, built on Rev 01 after the design basis review meeting (MoM):
# two load categories, Ip 1.5, span/480 and span/500, glass offset, plinth load path, backboards and solid surface,
# all showcases anchored with FX..MZ at every support, existing slab data, and a comment table (Section 10).
# Usage: powershell -File design_basis_rev02.ps1 -Src <Rev01.docx> -Dst <Rev02.docx>
param([string]$Src, [string]$Dst, [string]$Pdf)
$ErrorActionPreference = 'Stop'
Copy-Item $Src $Dst -Force
$w = New-Object -ComObject Word.Application; $w.Visible = $true; $w.DisplayAlerts = 0
$d = $w.Documents.Open($Dst)
try {
function P([string]$start) {
  foreach ($p in $d.Paragraphs) { if ($p.Range.Information(12)) { continue }; if ($p.Range.Text.TrimStart().StartsWith($start)) { return $p } }
  throw "paragraph not found: $start"
}
function SetText($p, [string]$t) { $r = $p.Range; $r.MoveEnd(1, -1) | Out-Null; $r.Text = $t }
function Fmt($n, $ref) { $n.Style = $ref.Style; $n.Format = $ref.Format; $n.Range.Font = $ref.Range.Font.Duplicate }
function After($p, [string]$t) { $p.Range.InsertParagraphAfter(); $n = $p.Next(); SetText $n $t; Fmt $n $p; return $n }
function FindTable([string]$first) { foreach ($t in $d.Tables) { if ($t.Cell(1,1).Range.Text.Trim([char]13,[char]7,' ') -eq $first) { return $t } }; throw "table $first" }
function SetCell($t, $r, $c, [string]$txt) { $rg = $t.Cell($r,$c).Range; $rg.MoveEnd(1,-1) | Out-Null; $rg.Text = $txt }
function RowOf($t, [string]$first) { for ($i=1; $i -le $t.Rows.Count; $i++) { if ($t.Cell($i,1).Range.Text.Trim([char]13,[char]7,' ').StartsWith($first)) { return $i } }; throw "row $first" }
# copy a 2-column table (T1 formatting) after paragraph $p and fill it with $rows (array of 2-item arrays, first = header)
function CopyTable($p, $rows) {
  $tpl = FindTable 'REFERENCE'
  $p.Range.InsertParagraphAfter(); $holder = $p.Next()
  $holder.Range.FormattedText = $tpl.Range.FormattedText
  $t = $null; foreach ($x in $d.Tables) { if ($x.Range.Start -ge $holder.Range.Start -and $x.Range.Start -lt $holder.Range.Start + 5) { $t = $x } }
  if (-not $t) { foreach ($x in $d.Tables) { if ($x.Range.Start -gt $p.Range.Start) { $t = $x; break } } }
  while ($t.Rows.Count -lt $rows.Count) { $t.Rows.Add() | Out-Null }
  while ($t.Rows.Count -gt $rows.Count) { $t.Rows.Item($t.Rows.Count).Delete() }
  for ($i=0; $i -lt $rows.Count; $i++) { SetCell $t ($i+1) 1 $rows[$i][0]; SetCell $t ($i+1) 2 $rows[$i][1] }
  return $t
}

# ---- header and status
foreach ($s in $d.Sections) { foreach ($h in @($s.Headers) + @($s.Footers)) {
  $h.Range.Find.Execute('Rev 01  /  29 Nov 2026', $false,$false,$false,$false,$false,$true,1,$false,'Rev 02  /  29 Nov 2026',2) | Out-Null
  $h.Range.Find.Execute('For Basis Approval', $false,$false,$false,$false,$false,$true,1,$false,'Informal review draft',2) | Out-Null } }
$p = P 'For approval of the design basis only'
SetText $p 'Rev 02 draft, shared informally for review before the formal submission. For agreement of the design basis only. Not for fabrication or installation.'
$p = P 'Rev 01 (29 Nov 2026)'
$n = After $p 'Rev 02 (29 Nov 2026) follows the design basis review meeting. It replaces the payload table with two load categories (Section 3), adopts Ip = 1.5 (Section 6), tightens the deflection limits (Section 7), states the glass offset, the plinth load path and the weights of backboards and solid surface (Section 4), anchors every showcase to the floor with all six reactions at every support (Sections 8 and 9), and gives the existing slab data (Section 8). Section 10 lists each review comment and where it is answered.'

# ---- 2 detailed reports
$p = P 'Submit the detailed showcase calculations'
SetText $p 'Submit the detailed showcase calculations separately under Section 10 12 00, one report per showcase type or variant. The summary table must agree with the detailed checks; a ratio above 1.00 is reported as FAILS and the design is changed before the report is issued. Each value, such as an anchor size or count, is the same in every table of the report. Each report states:'
SetText (P '2. The weight and point of application') '2. The weight and point of application of every component, with the densities used, and the load path of every plinth or pedestal (Section 4).'
SetText (P '3. The support and anchorage arrangement') '3. The support and anchorage arrangement (Section 8): one fixity for each support, the same in the summary, the model, the anchor tables and the drawings.'

# ---- 3 sizes and load categories
$h3 = P '3  SHOWCASE SIZES'
SetText $h3 '3  SHOWCASE SIZES AND LOAD CATEGORIES'
$p = P 'Dimensions are width x depth x height'
SetText $p 'The table below gives the size and the load category of each type. Sizes are outer width x depth x height in mm. Use the coordinated drawings for clear deck, spans, bearing points, restraints and mechanism travel. The outer dimensions are not structural spans.'
# new paragraphs go after the heading, never after a paragraph that a table follows (Next() would land inside the table)
$h3.Range.InsertParagraphAfter(); $c1 = $h3.Next(); SetText $c1 'Every showcase type is designed for one of two load categories:'; Fmt $c1 $p
$cat = @(
 @('CATEGORY','DESIGN PAYLOAD AND SCOPE'),
 @('S  Small','250 kg = 2.452 kN. Types in which no case holds more than 250 kg of exhibits and mounts. The heaviest case in the current schedule holds 190 kg (12.07_SC_01, rock inscription, weight to be confirmed).'),
 @('L  Large','500 kg = 4.903 kN. Types in which any case holds more than 250 kg of exhibits and mounts. It covers the heaviest object, the 413.5 kg stone OB237 in 12.04_SC_03, rounded up to 500 kg; its mount may weigh up to 86 kg.'))
CopyTable $c1 $cat | Out-Null
$t = FindTable 'TYPE'
$rows = @(
 @('TYPE','SIZE W x D x H (MM)','CATEGORY','CHECKS SPECIFIC TO THE TYPE'),
 @('1. Long wall','8,390 x 1,071; 8,390 x 920; 7,780 x 920; height per D16','S, each bay','Local and adjacent bay loads, door rails, deck bearing and restraints as detailed.'),
 @('2. G8 wall','2,600 x 1,000 x 2,450 (W)','S','Panel and mount loads; case and restraint load paths. CG has asked to replace this case with a solid wall; check it only if it is kept.'),
 @('3. G3 table','5,200 x 900 x 1,090 (D18)','S, each bay','Deck point and distributed loads, hood lift, rails and setwork. In Basement 1 on the ribbed slab (Section 8).'),
 @('4-A. G12 large','1,400 x 800 x 2,000 (D16)','L','Off-centre deck loads, welds, hood lift, levellers and restraint.'),
 @('4-B. G12 compact','800 x 800 x 2,000 (D16)','L','Local deck and hood loads, stability on the narrow base. 12.04_SC_03 holds the 413.5 kg stone.'),
 @('4-C. Lobby 3 compact','550 x 550; height per D16','S','Lift reactions, local bearing and restraint on the compact base.'),
 @('5a. Stele','760 x 760 x 2,000 (D16)','S','Mount bearing, eccentricity, glazing and base stability.'),
 @('6a. Compact','1,000 x 1,000 x 2,250 (D16)','S','Off-centre load, door operation, racking and uplift.'),
 @('6a. Wide','2,600 x 1,000 x 2,250 (D16)','S, each bay','Long spans, relative movement at glazing and door supports.'),
 @('6b. G11 wide','2,600 x 1,000 x 2,760 (W)','S, each bay','Plinth and frame load paths, glazing and base fixings.'),
 @('G12 enclosed','2,000 x 800 x 2,450; 3,000 x 1,400 x 2,250 (W)','S, each bay','Check each variant independently, including restraint and access.'),
 @('Additional G12 variant','Per drawing register','S','Separate check for the case geometry, payload and mounts.'))
for ($i=0; $i -lt $rows.Count; $i++) { for ($j=0; $j -lt 4; $j++) { SetCell $t ($i+1) ($j+1) $rows[$i][$j] } }
SetText (P 'Use the higher of the stated target') 'Apply the category payload, with removable mounts, as one block at the most adverse permitted position on the deck: centre, quarter points and edges. Use a footprint no larger than the base of the heaviest scheduled object of the type, with its centre of mass at the mid-height of that object. Where the table says each bay, apply the payload in every bay at once, and in one bay alone where that governs. Design for the category, not for a named exhibit.'
SetText (P 'Check bearing area, height and eccentricity') 'Check empty and partly loaded cases where they govern, including uplift and overturning with no payload. One set of steel sections may be used for all types of a category where the governing type of that category is checked; GBH to confirm. If a later schedule puts more than 250 kg in a case of a Small type, that type moves to Large. A payload above 500 kg needs a revision of this basis.'
SetText (P 'Sources: D16') 'Sources: D16, GBH Submittal 16 (10 Oct 2026); D18, GBH Submittal 18 (5 Nov 2026); W, GBH weights schedule (1 Apr 2026). Payloads: MoC object schedule Rev V3 (CG, 10 Jun 2026) and RFI-0001 Rev-00 (11 Aug 2026); schedule weights exclude mounts. Replacement walls, open plinths and the rock stone foundation (accepted in concept only) are outside this showcase basis.'

# ---- 4 loads
$t = FindTable 'LOAD'
$r = RowOf $t 'Permanent'
SetCell $t $r 2 'Use the actual weight and point of application of every component: frame, plates, levellers, fixings, deck, finishes, fabric-clad internal backboards, solid-surface (Corian) plinths and covers and their supports, glazing, doors, fittings, mounts and equipment. Take backboard, fabric and solid-surface weights from the product data sheet densities and the drawn sizes, and state the densities in the report. List each item. Count each item once. Do not use percentage allowances for unlisted items. Use 7,850 kg/m3 for steel and 2,500 kg/m3 for glass plies.'
$r = RowOf $t 'Glass eccentricity'
SetCell $t $r 2 'Apply the glass weight and the horizontal actions on the glass at the glass centre line. On the GBH details the glass sits about 80 to 85 mm outside the 50 x 50 hollow frame members. Model this offset with rigid links, or apply the resulting moments and torques to the members and their connections. State the offset used at each edge.'
$r = RowOf $t 'Exhibits and removable mounts'
SetCell $t $r 2 'Category S: 250 kg = 2.452 kN. Category L: 500 kg = 4.903 kN. Apply the payload of the category of the type as Section 3.'
$t.Rows.Add($t.Rows.Item($r + 1)) | Out-Null
SetCell $t ($r+1) 1 'Plinths and pedestals'
SetCell $t ($r+1) 2 'A plinth or pedestal inside the case stands on the bottom deck. Its weight and the exhibit on it go through the deck and the frame to the showcase supports, then to the slab; model this path. A plinth may bear directly on the slab only where the drawings show it passing through the deck with no contact, and the report says so.'

# ---- 6 seismic
SetText (P 'Site data are from geotechnical report') 'Site data are from geotechnical report SE/MK/GEO/RPT-002, Table 4 (ZD-0123 Rev.01). The values below replace SDS = 0.50 g used in the sample report 11.03_SC_01 Rev 0.'
$t = FindTable 'PARAMETER'
SetCell $t (RowOf $t 'Component importance') 2 'Ip = 1.5, adopted for this project at the reviewer''s request. SBC 301-18 Section 13.1.3 would give 1.0 for showcases that are not life-safety components, hold no hazardous contents and are not needed for the operation of a Risk Category IV structure.'
SetCell $t (RowOf $t 'Horizontal force') 2 'Fp = 0.4 ap SDS Wp (1 + 2 z/h) / (Rp / Ip) (Eq. 13.3-1), not less than 0.3 SDS Ip Wp = 0.038 Wp and not more than 1.6 SDS Ip Wp = 0.202 Wp. z is the height of the case floor above the base of the building (z = 0 at or below grade), h the roof height. For cases at or below grade the minimum governs: Fp = 0.038 Wp.'

# ---- 7 limits
$t = FindTable 'CHECK'
SetCell $t (RowOf $t 'Deflection') 2 'Service loads: unfactored D with the exhibit, visitor and maintenance loads that can act together. All frame and deck members: span/480. Members that support glass, doors or the hood (head, top perimeter, glass edge members, door rails): span/500. Cantilevers: twice their length over the same ratio. Example: a 2,400 mm member may deflect 5.0 mm at span/480. Frame movement must not impair the glazing, seals or access.'
SetCell $t (RowOf $t 'Glazing') 2 'Low-iron laminated glass 11.52 mm (2 x 5 mm with 1.52 mm PVB), fixed for the project. Report the glass stress, deflection, edge support and fixings for each case, with the criteria used. Glass-to-frame connections are as the workshop drawings, with their checks in the report.'
SetCell $t (RowOf $t 'Stability') 2 'Overturning about the leeward bearing line: factor of safety at least 1.5 from permanent weight only (reduced by Ev in the seismic case); where it is lower, the anchors take the overturning tension and the report shows it. Sliding: friction is not counted; the anchors take all horizontal forces. Include flexible service connections as required by 2.02 C.'

# ---- 8 supports and anchorage
$a1 = P 'Each report states one support arrangement'
SetText $a1 'All showcases are anchored to the floor. Each report states the support arrangement and models each support as its detail acts:'
$a2 = P 'Levelling feet: pinned supports'
SetText $a2 'Pinned: a levelling foot, a base with one anchor, or a base whose anchors or frame connection cannot develop a moment (thin plate, anchors close together, bolted-only connection). Translations fixed, rotations free.'
$a3 = P 'Anchored base plates'
SetText $a3 'Fixed: a base plate welded to the frame with at least four anchors, where the plate, the weld and the anchors are checked for the moments from the model. A bolted-only connection is pinned unless its moment capacity is shown.'
$a4 = P 'The summary table, the model and the drawings must show'
SetText $a4 'Report FX, FY, FZ, MX, MY and MZ at every support (Section 9). The summary, the model, the anchor tables and the drawings show the same supports and the same number and size of anchors. Levelling feet set the level only; the anchors take uplift and horizontal forces.'
$a5 = After $a4 'Floor: most showcases stand in Basement 2 on the slab on grade. The G3 table (Type 3) stands in Basement 1 on the two-way ribbed slab, with its anchors on the ribs, found by scan. Anchor size and length are set from the finished-floor build-up at each location; embedment counts in structural concrete only, below screed and finishes.'
$a6 = After $a5 'Existing concrete: the Structural and Architectural Assessment Report R01 (Building Rank, ref. BR007142) gives a design strength of 35 MPa from the structural drawings and rebound-hammer values of 25.9 to 62.1 MPa. Cores to ASTM C42 (ACES, reports AA.MMR26000302 and AA.MMR26000303 Rev.1, March 2026) gave corrected strengths of 29.0 to 40.1 MPa in the basement floor and 30.5 MPa in the lower ground floor. The 20.7 MPa in the sample reports has no source and is not used.'
$a7 = After $a6 'Anchors in concrete are designed to SBC 304-18 Chapter 17 (ACI 318-14) for cracked concrete with f''c = 25 MPa, below the lowest core and rebound values, until the stage 2 cores at the showcase locations are reported.'

# ---- 9 loads on the building
$t = FindTable 'COLUMN'
SetCell $t (RowOf $t 'Moment') 2 'MX, MY, MZ ULS maximum and minimum at every support (kN m); zero only where the support is modelled as pinned'
$last = P 'Samaya coordinates the support and fixing locations'
SetText $last 'Samaya coordinates the support and fixing locations on the building grid and collects the tables for all types in one schedule. The building structural engineer checks the existing slab at those locations separately; any strengthening is outside the showcase contractor''s scope.'

# ---- 10 review comments and responses
$hd = P '9  LOADS ON THE BUILDING'
# appended at the end of the document (Next() of the last paragraph is null)
function Append([string]$t, $ref) { $d.Content.InsertParagraphAfter(); $n = $d.Paragraphs.Last; SetText $n $t; Fmt $n $ref; return $n }
$h10 = Append '10  REVIEW COMMENTS AND RESPONSES' $hd
$i10 = Append 'Comments from the design basis review meeting and where this basis answers them:' $last
$chg = @(
 @('COMMENT','RESPONSE'),
 @('Payloads: mixed targets and sizes; meaning of from schedule','Two categories, S 250 kg and L 500 kg, and one size format; each type has one category (Section 3).'),
 @('Slab strength 20.7 MPa from an unknown source','Assessment and core values stated; anchors use f''c 25 MPa until the stage 2 cores (Section 8).'),
 @('Importance factor 1.25 or 1.5','Ip = 1.5 adopted (Section 6).'),
 @('Seismic parameters to follow the geotechnical report','Site class, Ss and S1 from the geotechnical report, Table 4 (Section 6).'),
 @('Deflection of 31 to 32 mm too high','Span/480 for frame and deck members, span/500 for glass, door and hood supports (Section 7).'),
 @('Fabric backboard and Corian loads missing','Weights from data sheet densities, stated in the report (Section 4).'),
 @('Pedestal load path','Through the bottom deck and frame to the supports, unless detailed clear of the deck (Section 4).'),
 @('Supports mixed pinned and fixed; reactions','All showcases anchored; fixity by detail; FX to MZ at every support (Sections 8 and 9).'),
 @('Glass 80 to 85 mm outside the frame','Offset modelled or applied as moments and torques (Section 4).'),
 @('Anchors on ribs; slab on grade','Basement 2 slab on grade; Basement 1 ribs; anchor length from the floor build-up (Section 8).'),
 @('Glass thickness','11.52 mm laminated, fixed for the project (Section 7).'),
 @('Anchor data in conflict; ratios above 1 marked as passing','One value in every table; a ratio above 1.00 is FAILS (Sections 2 and 8).'),
 @('Slab check and strengthening','By the building structural engineer, outside the showcase contractor''s scope (Section 9).'),
 @('Rock stone','Outside this showcase basis; concept accepted in principle only (Section 3).'))
$hold = Append 'x' $last; $hold.Range.FormattedText = (FindTable 'REFERENCE').Range.FormattedText
$tc = $d.Tables.Item($d.Tables.Count)
while ($tc.Rows.Count -lt $chg.Count) { $tc.Rows.Add() | Out-Null }
while ($tc.Rows.Count -gt $chg.Count) { $tc.Rows.Item($tc.Rows.Count).Delete() }
for ($i=0; $i -lt $chg.Count; $i++) { SetCell $tc ($i+1) 1 $chg[$i][0]; SetCell $tc ($i+1) 2 $chg[$i][1] }
$e10 = Append 'The submitted sample calculations are not final; they are revised to this basis once it is agreed.' $last
foreach ($x in @($a1,$a2,$a3,$a4,$a5,$a6,$a7)) { $x.Alignment = 3 }

# drop the empty holder paragraph left after the comment table
$np = $tc.Range; $np.Collapse(0); $pp = $np.Paragraphs.Item(1); if ($pp.Range.Text.Trim([char]13,[char]7,' ') -eq '') { $pp.Range.Delete() | Out-Null }
# sections flow on (no forced page breaks); tables are kept whole by the rules below
foreach ($q in $d.Paragraphs) { if (-not $q.Range.Information(12) -and $q.Range.Text -match '^\d{1,2}  [A-Z]') { $q.PageBreakBefore = 0 } }
$d.Content.Find.Execute('^m', $false,$false,$false,$false,$false,$true,0,$false,'',2) | Out-Null
# every table row has its divider line, as in the codes table
$ref = (FindTable 'REFERENCE').Borders.Item(-6)
$ref = (FindTable 'REFERENCE').Rows.Item(3).Borders.Item(-3)  # a drawn row line (bottom border of a body row)
foreach ($t in $d.Tables) { for ($i = 1; $i -lt $t.Rows.Count; $i++) { $b = $t.Rows.Item($i).Borders.Item(-3); $b.LineStyle = $ref.LineStyle; $b.LineWidth = $ref.LineWidth; $b.Color = $ref.Color } }
# tables never split, never parted from the line above; space after each table
foreach ($t in $d.Tables) {
  $before = $t.Range; $before.Collapse(1); $before.Move(4, -1) | Out-Null; $before.Paragraphs.Item(1).KeepWithNext = -1
  $t.Rows.AllowBreakAcrossPages = 0
  $t.Range.ParagraphFormat.KeepWithNext = -1
  $t.Rows.Item($t.Rows.Count).Range.ParagraphFormat.KeepWithNext = 0
  $after = $t.Range; $after.Collapse(0); $np = $after.Paragraphs.Item(1)
  if ($np.SpaceBefore -lt 6) { $np.SpaceBefore = 6 }
}
$d.Repaginate()
$d.Save()
} finally { $d.Close(0); $w.Quit() }
"done"
