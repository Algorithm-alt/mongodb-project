# Starts an ISOLATED MongoDB replica set for Inventra transactions.
# Uses project-local data dir and non-default port. Does NOT touch existing mongod service or inventorydb.
param(
  [int]$Port = 27018,
  [string]$ReplSet = "inventra_rs"
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$dbPath = Join-Path $root ".mongo\rs1\data"
$logPath = Join-Path $root ".mongo\rs1\mongod.log"
New-Item -ItemType Directory -Force -Path $dbPath | Out-Null
New-Item -ItemType Directory -Force -Path (Split-Path $logPath) | Out-Null
$mongod = (Get-Command mongod -ErrorAction Stop).Source
Write-Output "Starting isolated mongod on port $Port (dbPath=$dbPath)"
Start-Process -FilePath $mongod -ArgumentList @("--port",$Port,"--dbpath","`"$dbPath`"","--replSet",$ReplSet,"--bind_ip","127.0.0.1","--logpath","`"$logPath`"","--logappend") -WindowStyle Hidden
Start-Sleep -Seconds 3
& mongosh --port $Port --quiet --eval "try{rs.status().ok}catch(e){rs.initiate({_id:'$ReplSet',members:[{_id:0,host:'127.0.0.1:$Port'}]});}"
Write-Output "Replica set '$ReplSet' ready at mongodb://127.0.0.1:$Port/?replicaSet=$ReplSet&directConnection=true"
