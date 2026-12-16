Add-Type -AssemblyName System.Drawing
$dir = 'C:\Users\user\OneDrive - SAMAYA INVESTMENT\Samaya\Technical Office\Bim Unit\King Abdullah Center project\Design Files\Steel'
$cfg = Get-Content "$PSScriptRoot\labels.json" -Raw | ConvertFrom-Json
foreach ($c in $cfg) {
  $src = [System.Drawing.Image]::FromFile("$dir\$($c.img).png")
  $M = 560; $top = 110; $bot = 150
  $W = $src.Width + 2*$M; $H = $src.Height + $top + $bot
  $bmp = New-Object System.Drawing.Bitmap $W, $H
  $g = [System.Drawing.Graphics]::FromImage($bmp); $g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::White); $g.DrawImage($src, $M, $top, $src.Width, $src.Height); $src.Dispose()
  $f = New-Object System.Drawing.Font 'Arial', 26, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $ft = New-Object System.Drawing.Font 'Arial', 34, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $blue = [System.Drawing.Color]::FromArgb(70,130,200); $gray = [System.Drawing.Color]::FromArgb(165,165,165)
  $ink = [System.Drawing.Color]::FromArgb(30,30,30)
  $g.DrawString($c.title, $ft, (New-Object System.Drawing.SolidBrush $ink), 40, 35)
  $pen = New-Object System.Drawing.Pen $ink, 2.5
  foreach ($s in @('L','R')) {
    $ls = @($c.labels | Where-Object { $_.s -eq $s } | Sort-Object y)
    $prev = -1000
    foreach ($l in $ls) {
      $ax = $l.x + $M; $ay = $l.y + $top
      $ty = [Math]::Max($ay, $prev + 70); $prev = $ty
      $col = if ($l.t -like 'Showcase*') { $blue } elseif ($l.t -like '*gap*') { [System.Drawing.Color]::White } else { $gray }
      $sz = $g.MeasureString($l.t, $f)
      if ($s -eq 'R') { $ex = $W - $M + 30; $tx = $ex + 12 } else { $ex = $M - 30; $tx = $ex - 12 - $sz.Width - 34 }
      $g.DrawLine($pen, $ax, $ay, $ex, $ty)
      $g.FillEllipse((New-Object System.Drawing.SolidBrush $ink), $ax-6, $ay-6, 12, 12)
      $g.FillRectangle((New-Object System.Drawing.SolidBrush $col), $tx, $ty-12, 24, 24); $g.DrawRectangle((New-Object System.Drawing.Pen $ink,1), $tx, $ty-12, 24, 24)
      $g.DrawString($l.t, $f, (New-Object System.Drawing.SolidBrush $ink), $tx+32, $ty - $sz.Height/2)
    }
  }
  # legend
  $ly = $H - $bot + 50
  $g.FillRectangle((New-Object System.Drawing.SolidBrush $blue), 40, $ly, 40, 40); $g.DrawString('Showcase (glazed case: plinth, glass zone, head box)', $f, (New-Object System.Drawing.SolidBrush $ink), 95, $ly+5)
  $g.FillRectangle((New-Object System.Drawing.SolidBrush $gray), 40+ 900, $ly, 40, 40); $g.DrawString('Setwork (walls, end bays, bulkhead, column cladding)', $f, (New-Object System.Drawing.SolidBrush $ink), 995, $ly+5)
  $out = "$dir\$($c.img)_Labelled.png"; $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose(); $out
}
