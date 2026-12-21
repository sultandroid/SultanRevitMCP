param(
    [string]$Message = "Sync workspace skills to SultanRevitMCP",
    [string]$RepoPath = "C:\Users\user\projects\SultanRevitMCP",
    [string]$WorkspaceSkillsPath = "c:\Users\user\OneDrive - SAMAYA INVESTMENT\Samaya\.agents\skills"
)

$ErrorActionPreference = 'Stop'
$wt = Join-Path $env:TEMP ("SultanRevitMCP-skills-sync-" + [guid]::NewGuid().ToString('N').Substring(0,8))

try {
    git -C $RepoPath fetch origin main | Out-Null
    git -C $RepoPath worktree add $wt main | Out-Null
    git -C $wt merge --ff-only origin/main | Out-Null

    $skillDirs = Get-ChildItem -Path $WorkspaceSkillsPath -Directory
    foreach ($dir in $skillDirs) {
        $dest = Join-Path $wt ("skills\" + $dir.Name)
        if (-not (Test-Path $dest)) { New-Item -ItemType Directory -Path $dest -Force | Out-Null }
        $files = Get-ChildItem -Path $dir.FullName -Recurse -File
        foreach ($f in $files) {
            $rel = $f.FullName.Substring($dir.FullName.Length).TrimStart('\')
            $target = Join-Path $dest $rel
            $targetDir = Split-Path -Parent $target
            if (-not (Test-Path $targetDir)) { New-Item -ItemType Directory -Path $targetDir -Force | Out-Null }
            Copy-Item -Path $f.FullName -Destination $target -Force
        }
        git -C $wt add ("skills/" + $dir.Name)
    }

    $status = git -C $wt status --porcelain
    if (-not $status) {
        Write-Host "Skills are already up to date with origin/main."
        exit 0
    }

    git -C $wt commit -m $Message
    git -C $wt push origin main
    Write-Host "Synced and pushed skills to origin/main:"
    git -C $wt log -n 1 --oneline
}
finally {
    if (Test-Path $wt) {
        git -C $RepoPath worktree remove --force $wt 2>$null
        if (Test-Path $wt) { Remove-Item -Recurse -Force $wt -ErrorAction SilentlyContinue }
    }
}
