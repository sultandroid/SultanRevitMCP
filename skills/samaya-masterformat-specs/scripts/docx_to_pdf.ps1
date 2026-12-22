# One Word file to PDF, to check it by eye. Run once per file (a loop in one Word instance can hang), on a local copy, not a OneDrive path.
param([Parameter(Mandatory)][string]$Docx,[Parameter(Mandatory)][string]$Pdf)
$w=New-Object -ComObject Word.Application;$w.DisplayAlerts=0;$w.AutomationSecurity=3
try{$d=$w.Documents.Open($Docx,$false,$true,$false);$d.ExportAsFixedFormat($Pdf,17);"pages $($d.ComputeStatistics(2))";$d.Close([ref]0)}finally{$w.Quit([ref]0)}
