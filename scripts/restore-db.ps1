param([Parameter(Mandatory=$true)][string]$File,[Parameter(Mandatory=$true)][string]$Target)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
function Assert-Exit { if ($LASTEXITCODE -ne 0) { throw 'Docker command failed; stop and inspect output.' } }
if ($Target -cnotmatch '^enviro_recovery_[a-z0-9_]{1,38}$') { throw 'New enviro_recovery_* database name required.' }
if (!(Test-Path -LiteralPath $File -PathType Leaf) -or (Get-Item -LiteralPath $File).Length -eq 0 -or !$File.EndsWith('.dump')) { throw 'Nonempty trusted .dump required.' }
if ((Read-Host "Restore trusted archive into NEW database $Target; type $Target to confirm") -cne $Target) { throw 'Cancelled.' }
$remote = "/tmp/nexus-restore-$((Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ'))-$PID.dump"
try {
    docker compose cp $File "db:$remote"; Assert-Exit
    docker compose exec -T db pg_restore --list $remote | Out-Null; Assert-Exit
    docker compose exec -T db createdb -U enviro $Target; Assert-Exit
    docker compose exec -T db pg_restore -U enviro -d $Target --single-transaction --exit-on-error --no-owner --no-acl $remote; Assert-Exit
    docker compose exec -T db psql -U enviro -d $Target -v ON_ERROR_STOP=1 -c 'SELECT current_database(); SELECT count(*) AS tenants FROM "Tenant";'; Assert-Exit
    Write-Output "Restored $Target; verify before any separate cutover."
}
finally { docker compose exec -T db rm -f $remote | Out-Null }
