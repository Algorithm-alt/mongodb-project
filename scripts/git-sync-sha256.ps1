param(
  [Parameter(Mandatory)][string]$Base,
  [Parameter(Mandatory)][string]$Expected,
  [switch]$Push
)
$ErrorActionPreference = 'Stop'
$mode = if ($Push) { 'push' } else { 'check' }
$scratch = Join-Path $env:TEMP 'opencode'
if (Test-Path -LiteralPath $scratch) { $env:SYNC_TEMP = $scratch }
node "$PSScriptRoot/sync-committed.mjs" $Base $Expected $mode
if ($LASTEXITCODE -ne 0) { throw 'Synchronization failed; inspect the reported conflict.' }
