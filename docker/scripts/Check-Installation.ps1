[CmdletBinding()]
param([string]$EnvFile = (Join-Path $PSScriptRoot '../../.env'), [string]$ProjectName)
. (Join-Path $PSScriptRoot 'Common.ps1')
$context = New-Context $EnvFile $ProjectName
Invoke-Compose -Context $context -DockerArguments @('ps')
Invoke-Compose -Context $context -DockerArguments @('exec','-T','postgres','psql','-U',$context.Settings['DB_USER'],'-d',$context.Settings['DB_NAME'],'-c','SELECT version_num FROM alembic_version; SELECT count(*) AS users FROM users; SELECT count(*) AS matches FROM matches;')
Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','communicationService','node','docker_support.js','inspect')
$port = $context.Settings['FRONTEND_PORT']
if (-not $port) { $port = '8080' }
foreach ($path in @('/health','/api/sports/pruebas','/api/communication/health','/api/sports/openapi.json')) {
    $response = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$port$path" -TimeoutSec 15
    Write-Host "$path -> $($response.StatusCode)"
}
