Add-Type -AssemblyName System.Drawing
$d = Get-Content "$PSScriptRoot\plandata.json" -Raw | ConvertFrom-Json
$xs = @(); $ys = @(); foreach ($b in $d.boxes) { foreach ($p in $b.pts) { $xs += $p[0]; $ys += $p[1] } }
$m = 3000; $x0 = ($xs | Measure-Object -Minimum).Minimum - $m; $x1 = ($xs | Measure-Object -Maximum).Maximum + $m
$y0 = ($ys | Measure-Object -Minimum).Minimum - $m; $y1 = ($ys | Measure-Object -Maximum).Maximum + $m
$W = 4200; $k = $W / ($x1 - $x0); $top = 200; $H = [int](($y1 - $y0) * $k) + $top + 260
function P($x, $y) { New-Object System.Drawing.PointF ([float](($x - $x0) * $k)), ([float](($y1 - $y) * $k + $top)) }
$bmp = New-Object System.Drawing.Bitmap $W, $H; $g = [System.Drawing.Graphics]::FromImage($bmp); $g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAlias'; $g.Clear([System.Drawing.Color]::White)
$ink = [System.Drawing.Color]::FromArgb(30,30,30)
$clip = New-Object System.Drawing.RectangleF 0, $top, $W, ($H - $top - 260)
# grids
$gp = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(120,120,120)), 2; $gp.DashPattern = @(18, 6, 4, 6)
$fg = New-Object System.Drawing.Font 'Arial', 30, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
$g.SetClip($clip)
foreach ($gr in $d.grids) { $a = P $gr.a[0] $gr.a[1]; $b = P $gr.b[0] $gr.b[1]; $g.DrawLine($gp, $a, $b) }
# walls
foreach ($wl in $d.walls) { $pw = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(150,150,150)), ([float]([Math]::Max(2, $wl.w * $k))); $pw.StartCap = "Flat"; $pw.EndCap = "Flat"; $g.DrawLine($pw, (P $wl.a[0] $wl.a[1]), (P $wl.b[0] $wl.b[1])) }
# columns
foreach ($c in $d.cols) { $p1 = P $c.min.x $c.max.y; $g.FillEllipse((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(200,200,200))), $p1.X, $p1.Y, [float](($c.max.x - $c.min.x) * $k), [float](($c.max.y - $c.min.y) * $k)); $g.DrawEllipse((New-Object System.Drawing.Pen $ink, 2), $p1.X, $p1.Y, [float](($c.max.x - $c.min.x) * $k), [float](($c.max.y - $c.min.y) * $k)) }
# boxes
$col = @{ SW = [System.Drawing.Color]::FromArgb(150,150,150); SWH = [System.Drawing.Color]::FromArgb(150,150,150); SC = [System.Drawing.Color]::FromArgb(45,95,170) }
$edge = New-Object System.Drawing.Pen $ink, 2
foreach ($grp in @('SWH','SW','SC')) { foreach ($b in ($d.boxes | Where-Object { $_.g -eq $grp })) { $pts = [System.Drawing.PointF[]]($b.pts | ForEach-Object { P $_[0] $_[1] })
  if ($grp -eq 'SWH') { $hb = New-Object System.Drawing.Drawing2D.HatchBrush ([System.Drawing.Drawing2D.HatchStyle]::BackwardDiagonal), ([System.Drawing.Color]::FromArgb(150,150,150)), ([System.Drawing.Color]::White); $g.FillPolygon($hb, $pts); $dp = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(110,110,110)), 2; $dp.DashPattern = @(8,5); $g.DrawPolygon($dp, $pts) }
  else { $g.FillPolygon((New-Object System.Drawing.SolidBrush $col[$grp]), $pts); $g.DrawPolygon($edge, $pts) } } }
foreach ($gl in $d.glass) { $pts = [System.Drawing.PointF[]]($gl | ForEach-Object { P $_[0] $_[1] }); $g.FillPolygon((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(150,200,240))), $pts); $g.DrawPolygon((New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(20,60,130)), 2), $pts) }
# centrelines (set-out axes)
$cp = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(216,90,48)), 3; $cp.DashPattern = @(14, 4, 3, 4)
$fc = New-Object System.Drawing.Font 'Arial', 26, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
foreach ($ax in $d.axes) { $pa = P $ax.a[0] $ax.a[1]; $pb = P $ax.b[0] $ax.b[1]; $g.DrawLine($cp, $pa, $pb); $g.DrawString($ax.t, $fc, (New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(153,60,29))), [float]($pb.X + 6), [float]($pb.Y - 30)) }
# marks
$fl = New-Object System.Drawing.Font 'Arial', 24, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$seen = @{}; $ap = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(20,60,130)), 3; $ap.CustomStartCap = New-Object System.Drawing.Drawing2D.AdjustableArrowCap 5, 6
foreach ($l in $d.labels) { if ($seen[$l.t]) { continue }; $seen[$l.t] = 1; $p = P $l.x $l.y; if ($l.ax -ne $null) { $g.DrawLine($ap, (P $l.x $l.y), (P $l.ax $l.ay)) } $sz = $g.MeasureString($l.t, $fl); $r = New-Object System.Drawing.RectangleF ($p.X - $sz.Width/2 - 6), ($p.Y - $sz.Height/2 - 2), ($sz.Width + 12), ($sz.Height + 4)
  $g.FillRectangle((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(235,255,255,255))), $r); $g.DrawRectangle((New-Object System.Drawing.Pen $ink, 1.5), $r.X, $r.Y, $r.Width, $r.Height); $g.DrawString($l.t, $fl, (New-Object System.Drawing.SolidBrush $ink), $r.X + 6, $r.Y + 2) }
$g.ResetClip()
# grid bubbles: one per grid, at its end point (as in Revit), pulled inside the frame
$fr = @{ x0 = 40; x1 = $W - 40; y0 = $top + 40; y1 = $H - 300 }
foreach ($gr in $d.grids) { $a = P $gr.a[0] $gr.a[1]; $b = P $gr.b[0] $gr.b[1]; $px = $b.X; $py = $b.Y
  if ($px -lt $fr.x0 -or $px -gt $fr.x1 -or $py -lt $fr.y0 -or $py -gt $fr.y1) { for ($tt = 1.0; $tt -ge 0; $tt -= 0.001) { $mx = $a.X + ($b.X - $a.X) * $tt; $my = $a.Y + ($b.Y - $a.Y) * $tt; if ($mx -ge $fr.x0 -and $mx -le $fr.x1 -and $my -ge $fr.y0 -and $my -le $fr.y1) { $px = $mx; $py = $my; break } } }
  if ($px -lt $fr.x0 -or $px -gt $fr.x1 -or $py -lt $fr.y0 -or $py -gt $fr.y1) { continue }
  $g.FillEllipse([System.Drawing.Brushes]::White, [float]($px - 32), [float]($py - 32), 64, 64); $g.DrawEllipse((New-Object System.Drawing.Pen $ink, 2.5), [float]($px - 32), [float]($py - 32), 64, 64)
  $sz = $g.MeasureString($gr.n, $fg); $g.DrawString($gr.n, $fg, (New-Object System.Drawing.SolidBrush $ink), [float]($px - $sz.Width/2), [float]($py - $sz.Height/2)) }
# title and legend
$ft = New-Object System.Drawing.Font 'Arial', 46, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$g.DrawString('Ground floor - showcases by type and size, set out on centrelines (17 Dec 2026)', $ft, (New-Object System.Drawing.SolidBrush $ink), 40, 40)
$ly = $H - 200; $items = @(@('Showcase (plinth / head)', [System.Drawing.Color]::FromArgb(45,95,170), 'solid'), @('Glass zone (display)', [System.Drawing.Color]::FromArgb(150,200,240), 'solid'), @('Setwork on the floor (walls, end bays, piers)', [System.Drawing.Color]::FromArgb(150,150,150), 'solid'), @('Setwork above (bulkhead, column cladding)', [System.Drawing.Color]::FromArgb(150,150,150), 'hatch'))
$lx = 40; foreach ($it in $items) { if ($it[2] -eq 'hatch') { $g.FillRectangle((New-Object System.Drawing.Drawing2D.HatchBrush ([System.Drawing.Drawing2D.HatchStyle]::BackwardDiagonal), $it[1], ([System.Drawing.Color]::White)), $lx, $ly, 60, 40) } else { $g.FillRectangle((New-Object System.Drawing.SolidBrush $it[1]), $lx, $ly, 60, 40) }; $g.DrawRectangle($edge, $lx, $ly, 60, 40); $g.DrawString($it[0], $fl, (New-Object System.Drawing.SolidBrush $ink), $lx + 75, $ly + 3); $lx += 85 + $g.MeasureString($it[0], $fl).Width + 60 }
$g.DrawString('Walls grey, columns circles, grids dash-dot, set-out centrelines orange. Arrow from each mark points at the glass front. Hall fronts flush with partition faces.', $fl, (New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(90,90,90))), 40, $ly + 70)
$out = 'C:\Users\user\OneDrive - SAMAYA INVESTMENT\Samaya\Technical Office\Bim Unit\King Abdullah Center project\Design Files\Steel\GF_Showcase_Setwork_Plan.png'; $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png); $out
