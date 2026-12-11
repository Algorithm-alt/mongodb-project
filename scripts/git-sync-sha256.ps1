# PowerShell helper: sync current workspace commits to the SHA-256 remote safely.
# Use when local repo is SHA-1 but remote requires SHA-256. Does NOT force-push or rewrite remote history.
param(
  [string]$Remote = "https://github.com/Algorithm-alt/mongodb-project.git",
  [string]$Branch = "main"
)
$ErrorActionPreference = "Stop"
$src = (Get-Location).Path
$tmp = Join-Path $env:TEMP ("inventra-sha256-sync-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
try {
  git clone --depth=1 --branch $Branch $Remote $tmp
  if ($LASTEXITCODE -ne 0) { throw "Clone failed" }
  # copy workspace content (excluding git/node_modules/build artifacts)
  robocopy $src $tmp /MIR /XD .git node_modules dist .git-backup .mongo /XF .env | Out-Null
  Set-Location $tmp
  git add -A
  $status = git status --porcelain
  if (-not $status) { Write-Output "No changes to sync."; exit 0 }
  $msg = "chore: sync workspace snapshot $(Get-Date -Format s)"
  git -c user.name="algorithm-alt" -c user.email="baidoochris4@gmail.com" commit -m $msg
  git push origin $Branch
  if ($LASTEXITCODE -ne 0) { throw "Push failed" }
  Write-Output "Synced to $Remote ($Branch)."
} finally {
  Set-Location $src
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
