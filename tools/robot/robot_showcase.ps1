# Robot driver for showcase and furniture frames (RobotOM COM). Builds the frame from a model JSON, solves it, saves the .rtd
# and writes results JSON: bar forces at 5 points, bar deflections (SLS), node displacements, support reactions.
# Model JSON (m, N): material {name,E,fy,fu,rho}; nodes [{id,x,y,z,sup}]; bars [{id,n1,n2,sec,grp}] (sec "SHS BxBxt");
# supports [ids] (pinned feet); loads {KEY: [[bar, px, py, pz] N/m global]}; moments {KEY: [[bar, mx, my] N m/m global]};
# nodal {KEY: [[node, fx, fy, fz(, mx, my, mz)] N, N m]}; cases [{no,key,name,nature: perm|live|seis|acc, dead: [cx,cy,cz]}];
# combos [{no,name,type: ULS|SLS,f: [[case,factor]]}]. Code: AISC 360-10 (SBC 306-18). Never closes a user's model:
# it refuses to run when Robot already has a project open.
param([Parameter(Mandatory)][string]$Model, [Parameter(Mandatory)][string]$Rtd, [Parameter(Mandatory)][string]$Results)
$ErrorActionPreference = "Stop"
Add-Type -Path "C:\Program Files\Autodesk\Robot Structural Analysis Professional 2026\Exe\Interop.RobotOM.dll"
$M = Get-Content $Model -Raw -Encoding UTF8 | ConvertFrom-Json
$LT = [RobotOM.IRobotLabelType]
$running = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match '^robot' }).Count -gt 0
$app = New-Object -ComObject Robot.Application
for ($w = 0; $w -lt 90; $w++) { try { $null = $app.Project; break } catch { Start-Sleep -Seconds 2 } }
if ($running -and $app.Project.IsActive -eq 1 -and $app.Project.FileName) { throw "Robot already has '$($app.Project.FileName)' open. Save and close it first." }
$app.Visible = 1
$app.Project.New([RobotOM.IRobotProjectType]::I_PT_FRAME_3D)
$app.Interactive = 0
$S = $app.Project.Structure
$log = @()
try { $app.Project.Preferences.SetActiveCode([RobotOM.IRobotCodeType]::I_CT_STEEL_STRUCTURES, "ANSI/AISC 360-10") | Out-Null; $log += "steel code AISC 360-10" } catch { $log += "steel code: " + $_.Exception.Message }

$mat = $M.material
$ml = $S.Labels.Create($LT::I_LT_MATERIAL, $mat.name); $md = $ml.Data
$md.Type = [RobotOM.IRobotMaterialType]::I_MT_STEEL; $md.E = [double]$mat.E; $md.NU = 0.3; $md.RO = [double]$mat.rho * 9.80665
$md.LX = 1.2e-5; $md.Kirchoff = [double]$mat.E / 2.6; $md.RE = [double]$mat.fy; $md.RT = [double]$mat.fu
$S.Labels.Store($ml)
foreach ($sn in ($M.bars.sec | Sort-Object -Unique)) {
  if ($sn -notmatch "^SHS (\d+)x\d+x([\d.]+)$") { throw "section $sn not handled" }
  $b = [double]$Matches[1] / 1000; $t = [double]$Matches[2] / 1000
  $l = $S.Labels.Create($LT::I_LT_BAR_SECTION, $sn); $d = $l.Data
  $d.Type = [RobotOM.IRobotBarSectionType]::I_BST_NS_BOX; $d.ShapeType = [RobotOM.IRobotBarSectionShapeType]::I_BSST_BOX
  $n = $d.CreateNonstd(0)
  foreach ($v in @(@('I_BSNDV_BOX_B', $b), @('I_BSNDV_BOX_H', $b), @('I_BSNDV_BOX_TW', $t), @('I_BSNDV_BOX_TF', $t))) { $n.SetValue([RobotOM.IRobotBarSectionNonstdDataValue]::($v[0]), $v[1]) }
  $d.CalcNonstdGeometry(); $d.MaterialName = $mat.name; $S.Labels.Store($l)
  $log += "$sn A=" + [math]::Round($d.GetValue([RobotOM.IRobotBarSectionDataValue]::I_BSDV_AX) * 1e6, 1) + " mm2"
}
$l = $S.Labels.Create($LT::I_LT_SUPPORT, "PINNED FOOT"); $d = $l.Data; $d.UX = 1; $d.UY = 1; $d.UZ = 1; $d.RX = 0; $d.RY = 0; $d.RZ = 0; $S.Labels.Store($l)
foreach ($n in $M.nodes) { $S.Nodes.Create([int]$n.id, [double]$n.x, [double]$n.y, [double]$n.z) }
foreach ($b in $M.bars) { $S.Bars.Create([int]$b.id, [int]$b.n1, [int]$b.n2); $S.Bars.Get([int]$b.id).SetLabel($LT::I_LT_BAR_SECTION, $b.sec) }
foreach ($sp in $M.supports) { $S.Nodes.Get([int]$sp).SetLabel($LT::I_LT_SUPPORT, "PINNED FOOT") }
$log += "model: " + $S.Nodes.GetAll().Count + " nodes, " + $S.Bars.GetAll().Count + " bars, " + @($M.supports).Count + " feet"

$nat = @{ perm = 'I_CN_PERMANENT'; live = 'I_CN_EXPLOATATION'; seis = 'I_CN_SEISMIC'; acc = 'I_CN_ACCIDENTAL' }
foreach ($c in $M.cases) {
  $S.Cases.CreateSimple([int]$c.no, [string]$c.name, [RobotOM.IRobotCaseNature]::($nat[$c.nature]), [RobotOM.IRobotCaseAnalizeType]::I_CAT_STATIC_LINEAR) | Out-Null
  $case = $S.Cases.Get([int]$c.no)
  if ($c.dead) {
    $i = $case.Records.New([RobotOM.IRobotLoadRecordType]::I_LRT_DEAD); $r = $case.Records.Get($i)
    $r.SetValue([RobotOM.IRobotDeadRecordValues]::I_DRV_X, [double]$c.dead[0]); $r.SetValue([RobotOM.IRobotDeadRecordValues]::I_DRV_Y, [double]$c.dead[1]); $r.SetValue([RobotOM.IRobotDeadRecordValues]::I_DRV_Z, [double]$c.dead[2])
    $r.SetValue([RobotOM.IRobotDeadRecordValues]::I_DRV_ENTIRE_STRUCTURE, 1)
  }
  foreach ($ld in $M.loads.($c.key)) {
    $i = $case.Records.New([RobotOM.IRobotLoadRecordType]::I_LRT_BAR_UNIFORM); $r = $case.Records.Get($i)
    $r.SetValue([RobotOM.IRobotBarUniformRecordValues]::I_BURV_PX, [double]$ld[1]); $r.SetValue([RobotOM.IRobotBarUniformRecordValues]::I_BURV_PY, [double]$ld[2]); $r.SetValue([RobotOM.IRobotBarUniformRecordValues]::I_BURV_PZ, [double]$ld[3])
    $r.Objects.FromText([string]$ld[0])
  }
  foreach ($ld in $M.moments.($c.key)) {
    $i = $case.Records.New([RobotOM.IRobotLoadRecordType]::I_LRT_BAR_MOMENT_DISTRIBUTED); $r = $case.Records.Get($i)
    $r.SetValue([RobotOM.IRobotBarMomentDistributedRecordValues]::I_BMDRV_MX, [double]$ld[1]); $r.SetValue([RobotOM.IRobotBarMomentDistributedRecordValues]::I_BMDRV_MY, [double]$ld[2])
    $r.Objects.FromText([string]$ld[0])
  }
  foreach ($ld in $M.nodal.($c.key)) {
    $i = $case.Records.New([RobotOM.IRobotLoadRecordType]::I_LRT_NODE_FORCE); $r = $case.Records.Get($i)
    $r.SetValue([RobotOM.IRobotNodeForceRecordValues]::I_NFRV_FX, [double]$ld[1]); $r.SetValue([RobotOM.IRobotNodeForceRecordValues]::I_NFRV_FY, [double]$ld[2]); $r.SetValue([RobotOM.IRobotNodeForceRecordValues]::I_NFRV_FZ, [double]$ld[3])
    # optional nodal moments [node, fx, fy, fz, mx, my, mz] (N m), e.g. a raised hood's push carried by its lifting units
    if ($ld.Count -ge 7) { $r.SetValue([RobotOM.IRobotNodeForceRecordValues]::I_NFRV_CX, [double]$ld[4]); $r.SetValue([RobotOM.IRobotNodeForceRecordValues]::I_NFRV_CY, [double]$ld[5]); $r.SetValue([RobotOM.IRobotNodeForceRecordValues]::I_NFRV_CZ, [double]$ld[6]) }
    $r.Objects.FromText([string]$ld[0])
  }
}
foreach ($cb in $M.combos) {
  $t = $(if ($cb.type -eq "ULS") { [RobotOM.IRobotCombinationType]::I_CBT_ULS } else { [RobotOM.IRobotCombinationType]::I_CBT_SLS })
  $S.Cases.CreateCombination([int]$cb.no, [string]$cb.name, $t, [RobotOM.IRobotCaseNature]::I_CN_PERMANENT, [RobotOM.IRobotCaseAnalizeType]::I_CAT_COMB) | Out-Null
  $comb = $S.Cases.Get([int]$cb.no); foreach ($f in $cb.f) { $comb.CaseFactors.New([int]$f[0], [double]$f[1]) | Out-Null }
}
$calc = $app.Project.CalcEngine
try { $calc.AnalysisParams.IgnoreWarnings = $true } catch {}
try { $calc.AnalysisParams.AutoVerification = [RobotOM.IRobotStructureAutoVerificationType]::I_SAVT_NONE } catch {}
$rc = $calc.Calculate(); $log += "calculate: $rc"
$app.Interactive = 1
$app.Project.SaveAs($Rtd); $log += "saved: $Rtd"

$res = @{ bars = @(); defl = @(); nodes = @(); reactions = @(); log = $log }
$all = @($M.cases.no) + @($M.combos.no)
$sls = @($M.combos | Where-Object { $_.type -eq 'SLS' } | ForEach-Object { $_.no })
foreach ($b in $M.bars) {
  foreach ($cn in $all) { foreach ($x in @(0, 0.25, 0.5, 0.75, 1)) {
    $v = $S.Results.Bars.Forces.Value([int]$b.id, [int]$cn, [double]$x)
    $res.bars += , @($b.id, $cn, $x, [math]::Round($v.FX, 1), [math]::Round($v.FY, 1), [math]::Round($v.FZ, 1), [math]::Round($v.MX, 2), [math]::Round($v.MY, 2), [math]::Round($v.MZ, 2))
  } }
  foreach ($cn in $sls) { foreach ($x in @(0.25, 0.5, 0.75)) {
    $v = $S.Results.Bars.Deflections.Value([int]$b.id, [int]$cn, [double]$x)
    $res.defl += , @($b.id, $cn, $x, [math]::Round($v.UX * 1000, 3), [math]::Round($v.UY * 1000, 3), [math]::Round($v.UZ * 1000, 3))
  } }
}
foreach ($n in $M.nodes) { foreach ($cn in $all) {
  $d = $S.Results.Nodes.Displacements.Value([int]$n.id, [int]$cn)
  $res.nodes += , @($n.id, $cn, [math]::Round($d.UX * 1000, 3), [math]::Round($d.UY * 1000, 3), [math]::Round($d.UZ * 1000, 3))
} }
foreach ($sp in $M.supports) { foreach ($cn in $all) {
  $r = $S.Results.Nodes.Reactions.Value([int]$sp, [int]$cn)
  $res.reactions += , @([int]$sp, $cn, [math]::Round($r.FX, 1), [math]::Round($r.FY, 1), [math]::Round($r.FZ, 1))
} }
$res | ConvertTo-Json -Depth 5 -Compress | Set-Content $Results -Encoding UTF8
$log
