$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
function Assert-Exit { if ($LASTEXITCODE -ne 0) { throw 'Docker command failed; stop and inspect output.' } }
New-Item -ItemType Directory -Force backups | Out-Null
$file = "nexus-enviro-$((Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ'))-$PID.dump"
$remote = "/tmp/$file"
$local = Join-Path backups $file
try {
    docker compose exec -T db pg_dump -U enviro -d enviro -Fc -f $remote; Assert-Exit
    docker compose exec -T db pg_restore --list $remote | Out-Null; Assert-Exit
    docker compose cp "db:$remote" $local; Assert-Exit
    if (!(Test-Path $local) -or (Get-Item $local).Length -eq 0) { throw 'Missing or empty backup.' }
    Write-Output "Native PostgreSQL archive: $local. Store securely and restore-test separately."
}
finally { docker compose exec -T db rm -f $remote | Out-Null }
