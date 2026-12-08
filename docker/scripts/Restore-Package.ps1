[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$Package,
    [switch]$AllowPrivateBackup,
    [string]$EnvFile = (Join-Path $PSScriptRoot '../../.env'),
    [string]$ProjectName
)
. (Join-Path $PSScriptRoot 'Common.ps1')
Assert-Docker
$context = New-Context $EnvFile $ProjectName
$source = (Resolve-Path -LiteralPath $Package).Path
$manifest = Get-Content -LiteralPath (Join-Path $source 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($manifest.mongo_database -notmatch '^[A-Za-z0-9_]+$') { throw 'Invalid MongoDB namespace in package.' }
Invoke-Compose -Context $context -DockerArguments @('build','migration','communicationService')
Invoke-Compose -Context $context -DockerArguments @('up','-d','--wait','postgres','mongodb')
$begin = @('run','--rm','-T','--no-deps','-v',"${source}:/bundle:ro",'migration','python','docker_support.py','begin')
if ($AllowPrivateBackup) { $begin += '--allow-private' }
# Already-completed imports are a no-op, even if the teacher added new data.
Invoke-Compose -Context $context -DockerArguments $begin -AllowedExitCodes @(0,10)
if ($LASTEXITCODE -eq 10) { return }
# Pending marker is now durable: any later failure blocks normal application startup.
Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','communicationService','node','docker_support.js','empty')
Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-v',"${source}:/bundle:ro",'pg-tools','pg_restore','--exit-on-error','--single-transaction','--no-owner','--no-acl','--dbname',$context.Settings['DB_NAME'],'/bundle/postgres.dump')
Use-Environment @{ SOURCE_MONGO_DB=[string]$manifest.mongo_database } {
    Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-e','SOURCE_MONGO_DB','-v',"${source}:/bundle:ro",'mongo-tools','sh','/tools/mongo.sh','restore')
}
Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-v',"${source}:/bundle:ro",'migration','python','docker_support.py','restore-media')
Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','communicationService','node','docker_support.js','validate-media')
Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-v',"${source}:/bundle:ro",'migration','python','docker_support.py','complete')
Write-Host 'Import, media checks and pending migrations completed. You can now run docker compose up -d --build.'
