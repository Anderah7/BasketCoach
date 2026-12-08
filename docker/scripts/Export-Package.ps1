[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$OutputDirectory,
    [switch]$FromDocker,
    [switch]$WritersStopped,
    [string]$EnvFile = (Join-Path $PSScriptRoot '../../.env'),
    [string]$ProjectName,
    [string]$DemoAccountsFile
)
. (Join-Path $PSScriptRoot 'Common.ps1')
if (-not $WritersStopped) { throw 'Stop all application writers (leave the databases running), then explicitly pass -WritersStopped.' }
Assert-Docker
$context = New-Context $EnvFile $ProjectName
if ($DemoAccountsFile -and (-not $FromDocker -or $context.Settings['INSTALLATION_KIND'] -ne 'sanitization')) { throw 'Demo credentials can only be packaged from an isolated sanitized copy.' }
$output = New-PackageDirectory $OutputDirectory
Invoke-Compose -Context $context -DockerArguments @('build','migration')
if ($FromDocker) {
    $running = @(Invoke-Compose -Context $context -DockerArguments @('ps','--services','--status','running'))
    if ($running | Where-Object { $_ -in @('sportsService','communicationService') }) { throw 'Stop sportsService and communicationService before taking a consistent package backup.' }
    Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-v',"${output}:/package",'pg-tools','pg_dump','--format=custom','--no-owner','--no-acl','--file=/package/postgres.dump')
    Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-v',"${output}:/package",'mongo-tools','sh','/tools/mongo.sh','export')
    Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-v',"${output}:/package",'migration','python','docker_support.py','copy-media','--package','/package')
    $mongoDatabase = $context.Settings['MONGODB_DB_NAME']
} else {
    $sports = Read-Settings (Join-Path $script:Repository 'sportsService/.env')
    $communication = Read-Settings (Join-Path $script:Repository 'communicationService/.env')
    if ($sports['DB_HOST'] -notin @('localhost','127.0.0.1','::1')) { throw 'Local export only supports the explicitly local PostgreSQL configuration.' }
    $mongoUri = $communication['MONGODB_URI']
    if ($mongoUri -notmatch '^mongodb://(?:[^/@]+@)?(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:/|\?|$)') { throw 'Local export requires a localhost MongoDB URI.' }
    $mongoUri = $mongoUri -replace '^(mongodb://(?:[^/@]+@)?)(?:localhost|127\.0\.0\.1|\[::1\])','${1}host.docker.internal'
    $mongoDatabase = $communication['MONGODB_DB_NAME']
    Use-Environment @{ PGPASSWORD=$sports['DB_PASSWORD']; PGHOST='host.docker.internal'; PGPORT=$sports['DB_PORT']; PGDATABASE=$sports['DB_NAME']; PGUSER=$sports['DB_USER']; LOCAL_MONGO_URI=$mongoUri; LOCAL_MONGO_DB=$mongoDatabase } {
        Invoke-Docker @('run','--rm','--add-host','host.docker.internal:host-gateway','-e','PGPASSWORD','-e','PGHOST','-e','PGPORT','-e','PGDATABASE','-e','PGUSER','-v',"${output}:/package",'postgres:18.7-bookworm','pg_dump','--format=custom','--no-owner','--no-acl','--file=/package/postgres.dump')
        $tools = Join-Path $script:Repository 'docker/tools'
        Invoke-Docker @('run','--rm','--add-host','host.docker.internal:host-gateway','-e','LOCAL_MONGO_URI','-e','LOCAL_MONGO_DB','-v',"${tools}:/tools:ro",'-v',"${output}:/package",'mongo:9.0.8-resolute','sh','/tools/mongo.sh','local-export')
    }
    Copy-LocalMedia (Get-LocalMedia 'sportsService' $sports) (Join-Path $output 'sports-media')
    Copy-LocalMedia (Get-LocalMedia 'communicationService' $communication) (Join-Path $output 'communication-media')
}
$kind = 'backup'
if ($DemoAccountsFile) {
    Copy-Item -LiteralPath $DemoAccountsFile -Destination (Join-Path $output 'DEMO_ACCOUNTS.md')
    $kind = 'demo-candidate'
}
Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-v',"${output}:/package",'migration','python','docker_support.py','finalize','--package','/package','--mongo-database',$mongoDatabase,'--kind',$kind)
if ($kind -eq 'demo-candidate') {
    Write-Host "Anonymized demo candidate exported: $output"
} else {
    Write-Host "Private backup completed: $output"
    Write-Host 'Do not hand this raw backup to the evaluator. Prepare and review a separate demo copy.'
}
