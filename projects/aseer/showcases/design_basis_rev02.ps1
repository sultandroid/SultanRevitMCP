# Rev 02 of the showcase structural design basis, built on Rev 01 after the design basis review meeting (MoM).
# Short, plain text throughout; everything added or changed from the review comments is highlighted yellow:
# two load categories, Ip 1.5, L/480 and L/500, glass offset, plinth load path, backboards and Corian,
# all showcases anchored with FX..MZ at every support, existing slab data.
# Usage: powershell -File design_basis_rev02.ps1 -Src <Rev01.docx> -Dst <Rev02.docx>
param([string]$Src, [string]$Dst, [string]$Snaps)  # Snaps: folder with the code page images 01.png .. 12.png (Appendix A)
$ErrorActionPreference = 'Stop'
Copy-Item $Src $Dst -Force
# Word runs visibly: hidden Word has hung on Open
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
# a cell or paragraph text starting with "!" is highlighted (added from the review comments)
$HLC = 7 # wdYellow
function SetCell($t, $r, $c, [string]$txt) {
  $hl = $txt.StartsWith('!'); if ($hl) { $txt = $txt.Substring(1) }
  $rg = $t.Cell($r,$c).Range; $rg.MoveEnd(1,-1) | Out-Null; $rg.Text = $txt; $rg.HighlightColorIndex = $(if ($hl) { $HLC } else { 0 })
}
function Fill($t, $rows) {
  while ($t.Rows.Count -lt $rows.Count) { $t.Rows.Add() | Out-Null }
  while ($t.Rows.Count -gt $rows.Count) { $t.Rows.Item($t.Rows.Count).Delete() }
  for ($i=0; $i -lt $rows.Count; $i++) { for ($j=0; $j -lt $rows[$i].Count; $j++) { SetCell $t ($i+1) ($j+1) $rows[$i][$j] } }
}
function Say($p, [string]$t) {
  $hl = $t.StartsWith('!'); if ($hl) { $t = $t.Substring(1) }
  SetText $p $t; $r = $p.Range; $r.MoveEnd(1,-1) | Out-Null; $r.HighlightColorIndex = $(if ($hl) { $HLC } else { 0 })
}
# highlight part of a paragraph
function HLPart($p, [string]$sub) { $r = $p.Range; $i = $r.Text.IndexOf($sub); if ($i -lt 0) { throw "text not found: $sub" }; $d.Range($r.Start + $i, $r.Start + $i + $sub.Length).HighlightColorIndex = $HLC }
function Drop($p) { $p.Range.Delete() | Out-Null }
# copy a 2-column table (codes table formatting) after paragraph $p; $p must not be followed directly by a table
function CopyTable($p, $rows) {
  $tpl = FindTable 'REFERENCE'
  $p.Range.InsertParagraphAfter(); $holder = $p.Next()
  $holder.Range.FormattedText = $tpl.Range.FormattedText
  # the new table is the first one after $p (the holder range is replaced, so its own start is not reliable)
  $t = $null; foreach ($x in $d.Tables) { if ($x.Range.Start -gt $p.Range.Start) { $t = $x; break } }
  if (-not $t -or $t.Cell(1,1).Range.Text -notmatch '^REFERENCE') { throw "copied table not found" }
  Fill $t $rows; return $t
}

# ---- header, status, intro
foreach ($s in $d.Sections) { foreach ($h in @($s.Headers) + @($s.Footers)) {
  $h.Range.Find.Execute('Rev 01  /  29 Nov 2026', $false,$false,$false,$false,$false,$true,1,$false,'Rev 02  /  29 Nov 2026',2) | Out-Null
  $h.Range.Find.Execute('For Basis Approval', $false,$false,$false,$false,$false,$true,1,$false,'Informal review draft',2) | Out-Null } }
Say (P 'For approval of the design basis only') 'Rev 02 draft for informal review. Not for fabrication or installation.'
Say (P 'This basis covers all Aseer') 'This basis sets the rules for the structural calculations of every Aseer showcase type. It does not change scope or responsibilities.'
$p = P 'Rev 01 (29 Nov 2026)'
Say $p 'Rev 02 (29 Nov 2026) follows the design basis review meeting. Text added from the review comments is highlighted.'
HLPart $p 'highlighted'

# ---- 1 codes
Say (P 'The contract basis is Saudi Building Code 2018') 'Saudi Building Code 2018 (Employer''s Requirements R02, 1.5), with the editions it adopts: AISC 360-10 for steel and ACI 318-14 for anchors. Code pages referred to as [A1] to [A12] are in Appendix A.'
Fill (FindTable 'REFERENCE') @(
 @('REFERENCE','USED FOR'),
 @('SBC 201-18','Occupancy and risk category'),
 @('SBC 301-18','Loads, combinations and seismic (Chapters 2 to 4, 11, 13 and 20)'),
 @('SBC 306-18','Steel members, welds, bolts and base plates (AISC 360-10)'),
 @('SBC 304-18, Chapter 17','Anchors in concrete (ACI 318-14)'),
 @('NRS A2742-N17, 10 12 00','Display cases: 25-year life, calculations, mock-ups, fixings, glazing, airtightness'))

# ---- 2 reports
Say (P 'Submit the detailed showcase calculations') 'One calculation report per showcase type. A ratio above 1.00 is a FAIL, and the design changes before the report is issued. Each report gives:'
Say (P '1. The drawings used') '1. The drawings used, with revisions, and the spans taken from them.'
Say (P '2. The weight and point of application') '!2. The weight and position of every component, with the densities used.'
Say (P '3. The support and anchorage arrangement') '!3. One support arrangement and one anchor size and number, the same in the model, every table and the drawings.'
Say (P '4. Member, weld, bolt') '4. Ratios for members, welds, bolts, levellers and anchors, including torsion.'
Say (P '5. The glass design') '5. The glass checks: stress, deflection, edge support and fixings.'
Say (P '6. Serviceability, stability') '6. Deflection, stability, vibration, and the reactions on the slab.'
Say (P '7. A point-by-point response') '7. A reply to each reviewer comment.'

# ---- 3 sizes and load categories
$h3 = P '3  SHOWCASE SIZES'
SetText $h3 '3  SHOWCASE SIZES AND LOAD CATEGORIES'
$sz = P 'Dimensions are width x depth x height'
Say $sz 'Sizes are outer width x depth x height in mm. Spans come from the drawings, not from these sizes.'
# new paragraphs go after the heading, never after a paragraph that a table follows (Next() would land inside the table)
$h3.Range.InsertParagraphAfter(); $c1 = $h3.Next(); Fmt $c1 $sz; Say $c1 '!Each showcase type is designed for one of two load categories:'
CopyTable $c1 @(
 @('CATEGORY','DESIGN PAYLOAD'),
 @('!S  Small','!250 kg (2.45 kN). Cases holding up to 250 kg of objects and mounts.'),
 @('!L  Large','!500 kg (4.90 kN). Cases holding more than 250 kg. Covers the heaviest object, the 413.5 kg stone in 12.04_SC_03.')) | Out-Null
Fill (FindTable 'TYPE') @(
 @('TYPE','SIZE (MM)','CATEGORY','MAIN CHECKS'),
 @('1. Long wall','8,390 x 1,071; 8,390 x 920; 7,780 x 920','!S, each bay','Bay loads, door rails, deck bearing'),
 @('2. G8 wall','2,600 x 1,000 x 2,450','!S','Panel and mount loads. Only if kept: CG asked for a solid wall'),
 @('3. G3 table','5,200 x 900 x 1,090','!S, each bay','Deck loads, hood lift. Basement 1 ribbed slab'),
 @('4-A. G12 large','1,400 x 800 x 2,000','!L','Off-centre loads, welds, hood lift'),
 @('4-B. G12 compact','800 x 800 x 2,000','!L','Stone case 12.04_SC_03; narrow base'),
 @('4-C. Lobby 3 compact','550 x 550','!S','Local bearing on the small base'),
 @('5a. Stele','760 x 760 x 2,000','!S','Mount offset, base stability'),
 @('6a. Compact','1,000 x 1,000 x 2,250','!S','Off-centre load, doors, uplift'),
 @('6a. Wide','2,600 x 1,000 x 2,250','!S, each bay','Long spans, glass and door movement'),
 @('6b. G11 wide','2,600 x 1,000 x 2,760','!S, each bay','Plinth load path, base fixings'),
 @('G12 enclosed','2,000 x 800 x 2,450; 3,000 x 1,400 x 2,250','!S, each bay','Each variant checked'),
 @('Additional G12 variant','Per drawing register','!S','Own check'))
Say (P 'Use the higher of the stated target') '!Place the payload as one block at the worst position on the deck: centre, quarter points and edges. Where the table says each bay, load every bay, and one bay alone. Also check the empty case.'
Say (P 'Check bearing area, height and eccentricity') '!If a later schedule puts more than 250 kg in a Small type, that type becomes Large. GBH to confirm whether one set of steel sections can serve each category.'
$srcP = P 'Sources: D16'
Say $srcP 'Sources: GBH Submittals 16 and 18 and weights schedule; MoC object schedule Rev V3 (weights exclude mounts). The rock stone foundation is outside this basis.'
HLPart $srcP 'The rock stone foundation is outside this basis.'

# ---- 4 loads
Say (P 'Use SI units and 9.80665') 'Convert mass with g = 9.80665 m/s2. Apply each load where it acts.'
$t = FindTable 'LOAD'
$t.Rows.Add($t.Rows.Item(5)) | Out-Null
Fill $t @(
 @('LOAD','DESIGN INPUT'),
 @('Permanent (D)','Actual weight of every part, each listed once, no percentage allowances. Steel 7,850 and glass 2,500 kg/m3.'),
 @('!Backboards and Corian','!Fabric-clad backboards and Corian plinths from their data-sheet densities, stated in the report.'),
 @('!Glass offset','!The glass sits 80 to 85 mm outside the 50 x 50 frame. Model the offset, or apply its moment and torque.'),
 @('!Exhibits','!Small 250 kg, Large 500 kg (Section 3).'),
 @('!Plinths','!A plinth inside the case loads the bottom deck, then the frame and the supports.'),
 @('Visitors','Visitor loads from the specification at the accessible positions.'),
 @('Operation','Access and opening loads, with the case open and closed.'),
 @('!Lifting hoods','!Cases without sliding doors open by lifting the hood about its own height. On display the hood is closed and locked; visitor loads are checked with it closed. It is opened only by trained staff, with the area closed to visitors. Check the hood, its supports and lifting units under self-weight and uneven sharing, during travel and fully open (half the hood on one unit for the unit rating). A 0.5 kN push in any direction at the open hood bottom edge stays in the check unless the responsible structural engineer records its omission or replacement before this basis is approved.'),
 @('Temperature, earthquake, other','Thermal movement; seismic as Section 6 in both directions. No wind, snow or rain indoors.'))

# ---- 5 combinations
Say (P 'For service checks, use unfactored') 'Service: unfactored loads that can act together.'
Say (P 'For strength, use SBC 301-18') 'Strength: SBC 301-18 Section 2.3, including 1.4D and 1.2D + 1.6L [A1].'
Say (P 'For seismic checks, use') 'Seismic: 1.2D + Ev + Eh + L and 0.9D - Ev + Eh. Anchors take the seismic forces times 2.5 (overstrength) [A4, A12]. Exhibits never count as ballast.'

# ---- 6 seismic
Say (P 'Site data are from geotechnical report') 'Site data from geotechnical report SE/MK/GEO/RPT-002, Table 4.'
Fill (FindTable 'PARAMETER') @(
 @('PARAMETER','VALUE'),
 @('Site class','C'),
 @('Ss, S1','0.105 g, 0.032 g'),
 @('Fa, Fv','1.2, 1.7'),
 @('SMS, SM1','0.126 g, 0.054 g'),
 @('SDS, SD1','0.084 g, 0.036 g'),
 @('Risk category','III (building only; its Ie = 1.25 is not used for showcases)'),
 @('Seismic design category','A (SBC 301 Sections 11.6 and 11.7) [A2, A3]'),
 @('!Importance factor Ip','!1.5, as the reviewer asked (SBC 301 Section 13.1.3 would allow 1.0) [A5]'),
 @('ap, Rp, overstrength','1.0, 2.5, 2.5'),
 @('!Horizontal force Fp','!0.038 Wp at or below grade (code minimum governs); not more than 0.202 Wp (SBC 301 Section 13.3.1) [A6, A7]'),
 @('Vertical effect Ev','0.2 SDS D = 0.017 D, up and down (SBC 301 Sections 12.4 and 13.3.1.5) [A4, A7]'))
Say (P 'In Seismic Design Category A the code') 'In Category A, SBC 301 Section 11.7 [A3] requires only Section 1.5 and exempts nonstructural components from seismic design. As a project rule, every showcase is still checked to Chapter 13. Wp includes the payload.'

# ---- 7 limits
Fill (FindTable 'CHECK') @(
 @('CHECK','LIMIT'),
 @('Steel','AISC 360-10, LRFD. Ratio not more than 1.00 for members, welds, bolts, levellers and anchors. Fillet welds: minimum size SBC 306 Table 10-4, strength Table 10-5 [A9, A10].'),
 @('Torsion','Where glass, doors or loads are offset, check torsion with bending (SBC 306 Section 8.3.2) and report the torque [A8].'),
 @('!Deflection','!Frame and deck: L/480. Members holding glass, doors or the hood: L/500. Cantilevers: 2L. A 2.4 m span may deflect 5 mm.'),
 @('!Glazing','!11.52 mm low-iron laminated glass (2 x 5 mm + 1.52 PVB), fixed for the project. Report stress, deflection and fixings.'),
 @('!Stability','!Overturning safety factor 1.5 on permanent weight; anchors take any shortfall and all sliding (no friction).'),
 @('Vibration','First natural frequency above 2.9 Hz.'),
 @('Thermal','Allow for movement between steel, glass and finishes (steel 0.000012 per K).'),
 @('Sealed cases','Not more than 0.1 air changes per day where specified.'))

# ---- 8 supports and anchorage
$a1 = P 'Each report states one support arrangement'
Say $a1 '!All showcases are anchored to the floor. Model each support as its detail works:'
Say (P 'Levelling feet: pinned supports') '!Pinned: a levelling foot, a single anchor, or a bolted-only base.'
Say (P 'Anchored base plates') '!Fixed: a welded base plate with at least four anchors, checked for the moment.'
$a4 = P 'The summary table, the model and the drawings must show'
Say $a4 '!Levelling feet only set the level; the anchors take uplift and horizontal loads.'
$a5 = After $a4 'x'; Say $a5 '!Most showcases sit in Basement 2 on the slab on grade. The G3 table sits in Basement 1 on the ribbed slab, anchored into the ribs. Anchor length follows the floor build-up at each location.'
$a6 = After $a5 'x'; Say $a6 '!Slab tests: ACES cores to ASTM C42 (reports AA.MMR26000302 and AA.MMR26000303 Rev.1, March 2026) gave 30.6 MPa (basement top layer), 29.0 and 40.1 MPa (basement slab on grade) and 30.5 MPa (lower ground floor). Their equivalent strength is 25.7 MPa (ACI 562-16 Section 6.4.3: 4 cores, mean 32.6 MPa, variation 0.16), so f''c = 25 MPa is used. The assessment report R01 (35 MPa design strength) agrees. The 20.7 MPa in the sample reports is not used.'
$a7 = After $a6 'x'; Say $a7 '!Anchors: Hilti HIT-HY 200-A V3 injected anchors with HAS-U rods, one per foot (the GBH system). Rod size, grade, embedment, edge distance and spacing are set by each showcase calculation to SBC 304 Chapter 17 [A11, A12] and are binding on the drawings and on site; drilling and setting follow the Hilti instructions (ETA-18/0972).'

# ---- 9 loads on the building
Say (P 'Each report gives the loaded case weight') 'Each report gives the case weight and the reactions at every support:'
Fill (FindTable 'COLUMN') @(
 @('ITEM','CONTENT'),
 @('Support','Showcase, support mark and grid position'),
 @('FZ','Service maximum; ULS maximum and minimum (kN)'),
 @('FX, FY','ULS maximum (kN)'),
 @('!MX, MY, MZ','!ULS maximum and minimum at every support (kN m)'),
 @('Bearing','Plate size and bearing pressure (kPa)'),
 @('Total','Case weight (kN) and footprint'))
$last = P 'Samaya coordinates the support and fixing locations'
Say $last 'Samaya collects all tables in one schedule. The slab has been tested (Section 8); any strengthening is outside the showcase scope.'
HLPart $last 'The slab has been tested (Section 8); any strengthening is outside the showcase scope.'

# appended at the end of the document (Next() of the last paragraph is null)
function Append([string]$t, $ref) { $d.Content.InsertParagraphAfter(); $n = $d.Paragraphs.Last; SetText $n $t; Fmt $n $ref; $n.Range.HighlightColorIndex = 0; return $n }
# ---- Appendix A: code extracts, one page each (licensed SBC copies; for the review only)
$caps = @(
 'SBC 301-AR-18, Section 2.3.2, p. 10: strength load combinations',
 'SBC 301-AR-18, Section 11.6, p. 41: seismic design category',
 'SBC 301-AR-18, Section 11.7, p. 42: Seismic Design Category A',
 'SBC 301-AR-18, Section 12.4, p. 48: seismic load effects and overstrength',
 'SBC 301-AR-18, Section 13.1.3, p. 64: component importance factor Ip',
 'SBC 301-AR-18, Section 13.3.1, p. 67: seismic design force Fp',
 'SBC 301-AR-18, Sections 13.3.1.4 and 13.3.1.5, p. 68: Fp directions and vertical force 0.2 SDS Wp',
 'SBC 306-CR-18, Section 8.3.2, p. 82: HSS under combined torsion, shear, flexure and axial force',
 'SBC 306-CR-18, Table 10-4, p. 116: minimum size of fillet welds',
 'SBC 306-CR-18, Table 10-5, p. 118: design strength of welded joints',
 'SBC 304-CR-18, Sections 17.1 and 17.2, p. 118: anchoring to concrete',
 'SBC 304-CR-18, Section 17.2.3.4, p. 119: anchors under earthquake load')
if ($Snaps) {
  $body = P 'Samaya collects all tables'; $hd = P '9  LOADS ON THE BUILDING'
  $ha = Append 'APPENDIX A  CODE EXTRACTS' $hd; $ha.PageBreakBefore = -1
  $ia = Append 'Pages from the codes this basis refers to, marked [A1] to [A12] in the text; the clauses used are boxed in yellow. The Arabic SBC 301-AR-18 refers to the English SBC 301-CR-18 for its equations and tables (Eq. 13.3-1, Tables 11.4-1, 11.6-1 and 13.5-1); those pages will be added when the CR edition is available.' $body
  for ($k = 0; $k -lt $caps.Count; $k++) {
    $img = Join-Path $Snaps ('{0:00}.png' -f ($k + 1))
    $c = Append ('[A' + ($k + 1) + ']  ' + $caps[$k]) $body; $c.Range.Font.Bold = 1; $c.KeepWithNext = -1; if ($k -gt 0) { $c.PageBreakBefore = -1 }
    $pp = Append '' $body; $pp.Alignment = 1
    $pic = $d.InlineShapes.AddPicture($img, $false, $true, $pp.Range)
    $pic.LockAspectRatio = -1; $q = [math]::Min(470 / $pic.Width, ($(if ($k -eq 0) { 540 } else { 600 })) / $pic.Height); $pic.Width = $pic.Width * $q
    $pic.Line.Visible = -1; $pic.Line.ForeColor.RGB = 0xBBBBBB
  }
}
# ---- project parties: a row of logos under the status line (Museums Commission: name only until its logo is on file)
$LG = 'C:\Users\user\OneDrive - SAMAYA INVESTMENT\Samaya\Technical Office\Bim Unit\Aseer-Museum\22_Revit_Files\Rfa\Title Block\logos'
$parties = @(@('Client','Ministry of Culture','logo-client-moc.png'), @('Museums authority','Museums Commission',''), @('Project consultant','Consultancy Group','logo-consultant-cg.png'),
  @('PMC','ACE','logo-pmc-ace.png'), @('Designer','Nissen Richards Studio','logo-designer-nrs.png'), @('Main contractor','Samaya Investment','logo-contractor-samaya.png'))
$stp = P 'Rev 02 draft for informal review'
$stp.Range.InsertParagraphAfter(); $lp = $stp.Next(); Fmt $lp (P 'This basis sets the rules'); $lp.Range.HighlightColorIndex = 0
$lt = $d.Tables.Add($lp.Range, 2, $parties.Count); $lt.Borders.Enable = 0; $lt.Range.ParagraphFormat.Alignment = 1; $lt.Range.ParagraphFormat.SpaceAfter = 0; $lt.Range.ParagraphFormat.SpaceBefore = 0
for ($k = 0; $k -lt $parties.Count; $k++) {
  $c1 = $lt.Cell(1, $k + 1); $c1.VerticalAlignment = 3
  if ($parties[$k][2]) { $pc = $c1.Range.InlineShapes.AddPicture((Join-Path $LG $parties[$k][2])); $pc.LockAspectRatio = -1; $q = [math]::Min(26 / $pc.Height, 64 / $pc.Width); $pc.Width = $pc.Width * $q }
  else { $c1.Range.Text = $parties[$k][1]; $c1.Range.Font.Size = 8; $c1.Range.Font.Bold = 1 }
  $c2 = $lt.Cell(2, $k + 1).Range; $c2.Text = ($parties[$k][0].ToUpper() + [char]11 + $parties[$k][1]); $c2.Font.Size = 6.5; $c2.HighlightColorIndex = 0 }
$lt.Range.ParagraphFormat.LineSpacingRule = 0
$aft = $lt.Range; $aft.Collapse(0); $aft.Paragraphs.Item(1).SpaceBefore = 10
# ---- layout: sections flow on, tables kept whole, every row line drawn
foreach ($q in $d.Paragraphs) { if (-not $q.Range.Information(12) -and $q.Range.Text -match '^\d{1,2}  [A-Z]') { $q.PageBreakBefore = 0 } }
$d.Content.Find.Execute('^m', $false,$false,$false,$false,$false,$true,0,$false,'',2) | Out-Null
$ref = (FindTable 'REFERENCE').Rows.Item(3).Borders.Item(-3)
foreach ($t in $d.Tables) {
  if ($t.Range.InlineShapes.Count -gt 0) { continue }   # the logo row keeps no borders
  for ($i = 1; $i -lt $t.Rows.Count; $i++) { $b = $t.Rows.Item($i).Borders.Item(-3); $b.LineStyle = $ref.LineStyle; $b.LineWidth = $ref.LineWidth; $b.Color = $ref.Color }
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
