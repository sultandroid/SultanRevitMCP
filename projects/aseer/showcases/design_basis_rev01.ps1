param([string]$Src, [string]$Dst, [string]$Pdf)
$ErrorActionPreference = 'Stop'
Copy-Item $Src $Dst -Force
$w = New-Object -ComObject Word.Application; $w.Visible = $false; $w.DisplayAlerts = 0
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

# ---- header: date and revision
foreach ($s in $d.Sections) { foreach ($h in $s.Headers) { $f = $h.Range.Find; $f.Execute('28 Nov 2026', $false,$false,$false,$false,$false,$true,1,$false,'Rev 01  /  29 Nov 2026',2) | Out-Null } }
foreach ($s in $d.Sections) { foreach ($h in $s.Footers) { $f = $h.Range.Find; $f.Execute('28 Nov 2026', $false,$false,$false,$false,$false,$true,1,$false,'Rev 01  /  29 Nov 2026',2) | Out-Null } }

# ---- intro
$p = P 'This basis covers all Aseer'
$n = After $p 'Rev 01 (29 Nov 2026) answers the CG review of 25 and 28 Nov 2026. It states the seismic values, the deflection, stability and vibration limits, the checks for glass eccentricity and torsion, the support and anchorage rules, and the table of loads on the building. It supersedes the input values in the sample report 11.03_SC_01 Rev 0.'

# ---- 1 codes
$p = P 'The contract basis is Saudi Building Code 2018'
SetText $p ($p.Range.Text.Trim() + ' Steel and anchor checks use the editions adopted by SBC 2018: ANSI/AISC 360-10 and ACI 318-14. Later editions are not used in their place.')

# ---- 2 detailed reports
$p = P 'Submit the detailed showcase calculations'
SetText $p 'Submit the detailed showcase calculations separately under Section 10 12 00, one report per showcase type or variant. The summary table must agree with the detailed checks; a ratio above 1.00 is reported as FAILS and the design is changed before the report is issued. Each report states:'
$items = @(
 '1. The drawings used, with numbers and revisions. The overall case size and the frame centreline dimensions, and which one sets each span.',
 '2. The weight and point of application of every component (Section 4), and the load path of every plinth or pedestal: on the deck, or independent of the case with no contact.',
 '3. The support and anchorage arrangement (Section 8), the same in the summary, the model and the drawings.',
 '4. Member, weld, bolt, leveller and anchor checks with the demand-to-capacity ratio of each, including torsion and eccentricity (Section 7).',
 '5. The glass design: thickness, strength, deflection, edge support, fixings and glass-to-frame connections, with the criteria used.',
 '6. Serviceability, stability, vibration and thermal movement (Section 7), and the loads on the building (Section 9).',
 '7. A point-by-point response to the reviewer comments, giving the report section where each one is answered.')
$last = $p; foreach ($it in $items) { $last = After $last $it }

# ---- 4 loads table
$t = FindTable 'LOAD'
$r = RowOf $t 'Permanent'
SetCell $t $r 2 'Use the actual weight and point of application of every component: frame, plates, levellers, fixings, deck, finishes, internal backboards and their fabric, solid-surface or permanent plinths and their supports, glazing, doors, fittings, mounts and equipment. List each item in the report. Count each item once. Do not use percentage allowances for unlisted items. Use 7,850 kg/m3 for steel and 2,500 kg/m3 for glass plies.'
$t.Rows.Add($t.Rows.Item($r + 1)) | Out-Null
SetCell $t ($r+1) 1 'Glass eccentricity'
SetCell $t ($r+1) 2 'Apply the glass weight and the horizontal actions on the glass at the glass centre line. Where the glass is offset from the shear centre of the supporting member, apply the resulting torque and moment to the member and to its connections.'
$r = RowOf $t 'Temperature'
SetCell $t $r 2 'Check thermal movement and restraint. Check seismic actions to Section 6 in both directions along each axis, with the vertical effect.'

# ---- 5 combinations
$p = P 'For seismic checks, use the 1.2D'
SetText $p 'For seismic checks, use 1.2D + Ev + Eh + L and 0.9D - Ev + Eh to SBC 301-18 Section 2.3, with Eh and Ev from Section 6. Check overturning, sliding, loss of bearing and uplift. Do not rely on exhibits to stabilise the case. Anchors in concrete take the seismic forces multiplied by the overstrength factor in Section 6.'

# ---- 6 seismic
$p = P 'Use Site Class C and mapped'
SetText $p 'Site data are from geotechnical report SE/MK/GEO/RPT-002, Table 4 (ZD-0123 Rev.01). The values below replace SDS = 0.50 g and Ip = 1.25 used in the sample report 11.03_SC_01 Rev 0.'
$seis = @(
 @('PARAMETER','VALUE AND REFERENCE'),
 @('Site class','C (geotechnical report, Table 4)'),
 @('Mapped accelerations','Ss = 0.105 g, S1 = 0.032 g (geotechnical report, Table 4)'),
 @('Site coefficients','Fa = 1.2, Fv = 1.7 (SBC 301-18 Tables 11.4-1 and 11.4-2)'),
 @('MCE spectral values','SMS = Fa Ss = 0.126 g; SM1 = Fv S1 = 0.054 g (Eq. 11.4-1, 11.4-2)'),
 @('Design spectral values','SDS = 2/3 SMS = 0.084 g; SD1 = 2/3 SM1 = 0.036 g (Eq. 11.4-3, 11.4-4)'),
 @('Building risk category','III, museum with public assembly (SBC 201-18; SBC 301-18 Table 1.5-1). Building Ie = 1.25 applies to the building only, not to the showcases.'),
 @('Seismic design category','A: SDS below 0.167 g and SD1 below 0.067 g for Risk Category I to IV (Tables 11.6-1 and 11.6-2)'),
 @('Component importance','Ip = 1.0 (Section 13.1.3). Showcases are not life-safety components, hold no hazardous contents and are not needed for the continued operation of a Risk Category IV structure.'),
 @('Component factors','Floor-supported cabinets over 1.8 m: ap = 1.0, Rp = 2.5, overstrength 2.5 (Table 13.5-1)'),
 @('Horizontal force Eh','Fp = 0.4 ap SDS Wp (1 + 2 z/h) / (Rp / Ip) (Eq. 13.3-1), not less than 0.3 SDS Ip Wp = 0.025 Wp and not more than 1.6 SDS Ip Wp = 0.134 Wp. z is the height of the case floor in the building, h the roof height.'),
 @('Vertical effect Ev','0.2 SDS D = 0.017 D, up and down (Section 12.4.2.2)'))
$st = CopyTable $p $seis
$p2 = P 'Use Chapter 13 for component importance'
SetText $p2 'In Seismic Design Category A the code requires only Section 1.4 (Section 11.7). As a project rule, each showcase is still checked to Chapter 13 with the values above, at its centre of mass, in both directions along each axis. Wp includes the permanent weight and the payload on the case. Visitor and maintenance loads will normally govern the frame; the seismic case governs anchors and overturning only where it gives the larger effect.'

# ---- 7 limits table
$t = FindTable 'CHECK'
$r = RowOf $t 'Steel and connections'
SetCell $t $r 2 'SBC 306-18 (AISC 360-10), LRFD. Elastic modulus 200 GPa. Use the material grades, member sizes and connection details on the drawings. Fillet welds not smaller than AISC 360-10 Table J2.4. The demand-to-capacity ratio must not exceed 1.00 for members, welds, bolts, levellers and anchors.'
$t.Rows.Add($t.Rows.Item($r + 1)) | Out-Null
SetCell $t ($r+1) 1 'Torsion and eccentricity'
SetCell $t ($r+1) 2 'Where glass, doors, hoods or loads are offset from a member, check the member for combined torsion, flexure, shear and axial force (AISC 360-10 Section H3) and the connections for the eccentric forces. Report the torque used.'
$r = RowOf $t 'Deflection'
SetCell $t $r 2 'Service loads: unfactored D with the exhibit, visitor and maintenance loads that can act together. Deck members: span/360. Head and top perimeter: span/500. Cantilevers: twice their length over the same ratio. Frame movement must not impair the glazing, seals or access.'
$r = RowOf $t 'Glazing'
SetCell $t $r 2 'At least 11.5 mm low-iron laminated security glass, unless specified otherwise. Report the glass thickness, stress, deflection, edge support, fixings and glass-to-frame connections for each case, with the criteria used.'
$r = RowOf $t 'Stability'
SetCell $t $r 2 'Overturning about the leeward bearing line: factor of safety at least 1.5, restoring moment from permanent weight only (reduced by Ev in the seismic case). Sliding: factor of safety at least 1.5; friction 0.3 only where the support detail justifies it; seismic sliding and any uplift are taken by anchors. Include flexible service connections as required by 2.02 C.'
$r = RowOf $t 'Vibration'
SetCell $t $r 2 'First natural frequency above 2.9 Hz (walking fundamental of 2.4 Hz with a 20 % margin). Apply Section 10 12 00; the project mock-up schedule governs the required mock-ups.'

# ---- 8 supports and anchorage (new) before loads on building
$h = P '8  LOADS ON THE BUILDING'
SetText $h '9  LOADS ON THE BUILDING'
$prev = $h.Previous()
$h.Range.InsertParagraphBefore()
$nh = $h.Previous(); SetText $nh '8  SUPPORTS AND ANCHORAGE'; Fmt $nh $h
$body = P 'Samaya coordinates the support and fixing locations'
$nh.Range.InsertParagraphAfter(); $a1 = $nh.Next(); SetText $a1 'Each report states one support arrangement and models it as built:'; Fmt $a1 $body
$a2 = After $a1 'Levelling feet: pinned supports, translations fixed and rotations free, checked as compression only. No foot may lift in any combination; where one would, anchors are provided and modelled.'
$a3 = After $a2 'Anchored base plates: anchors at their detailed positions, with the base fixity shown on the details (pinned or fixed), and the anchor forces taken from that model.'
$a4 = After $a3 'The summary table, the model and the drawings must show the same arrangement. Anchors in concrete are designed to SBC 304-18 Chapter 17 (ACI 318-14) with the concrete strength from the slab core tests. Until the core results are issued, the reports give the anchor demands and the steel checks, and no concrete strength is assumed.'

# ---- 9 loads on building + reaction table
$p = P 'The showcase calculations give the loaded case weight'
SetText $p 'Each report gives the loaded case weight and a table of the governing reactions at every support or fixing, with the columns below. GBH uses the building substrate data to design showcase fixings and restraints as required by the specification.'
$rt = @(
 @('COLUMN','CONTENT'),
 @('Showcase and support','Showcase number and type; support mark (foot or anchor) and its position on the building grid'),
 @('Vertical','FZ service maximum; FZ ULS maximum and minimum (kN, + = on the slab), with the combination'),
 @('Horizontal','FX and FY ULS maximum (kN), with the combination'),
 @('Moment','MX, MY, MZ ULS maximum at fixed or anchored bases (kN m); zero at pinned feet'),
 @('Bearing','Foot or plate size (mm) and the service bearing pressure (kPa)'),
 @('Total','Loaded case weight (kN) and its footprint on the building grid'))
CopyTable $p $rt | Out-Null
$p = P 'Samaya coordinates the support and fixing locations'
SetText $p 'Samaya coordinates the support and fixing locations on the building grid and collects the tables for all types in one schedule. The building structural engineer checks the existing slab and other building supports at those locations against the core test results. This basis assumes no concrete strength.'

foreach ($x in @($a1,$a2,$a3,$a4)) { $x.Alignment = 3 }
# section 3 flows on from section 2 (no forced page break)
$h3 = P '3  SHOWCASE SIZES'
$h3.PageBreakBefore = 0
$pv = $h3.Previous(); if ($pv.Range.Text -match [char]12) { $pv.Range.Find.Execute([string][char]12,$false,$false,$false,$false,$false,$true,0,$false,'',2) | Out-Null }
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
if ($Pdf) { $d.ExportAsFixedFormat($Pdf, 17) }
} finally { $d.Close(0); $w.Quit() }
"done"
