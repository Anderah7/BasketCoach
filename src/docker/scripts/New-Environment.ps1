[CmdletBinding()]
param(
    [string]$EnvFile,
    [string]$ProjectName = 'basketcoach',
    [ValidateRange(1024,65535)][int]$Port = 8080,
    [ValidateSet('installation','sanitization')][string]$Kind = 'installation'
)
. (Join-Path $PSScriptRoot 'Common.ps1')
if ([string]::IsNullOrWhiteSpace($EnvFile)) { $EnvFile = Join-Path $script:Repository '.env' }
if (Test-Path -LiteralPath $EnvFile) { throw 'The target .env already exists. It will not be overwritten.' }
if ($ProjectName -notmatch '^[a-z0-9][a-z0-9_-]+$') { throw 'Invalid Compose project name.' }
$updates = @{
    COMPOSE_PROJECT_NAME = $ProjectName; FRONTEND_PORT = [string]$Port
    CORS_ORIGINS = "http://localhost:$Port,http://127.0.0.1:$Port"; INSTALLATION_KIND = $Kind
}
$generator = [Security.Cryptography.RandomNumberGenerator]::Create()
try {
    foreach ($key in @('DB_PASSWORD','MONGO_ROOT_PASSWORD','MONGO_APP_PASSWORD','JWT_SECRET_KEY','AI_INTERNAL_SECRET','NOTIFICATIONS_INTERNAL_SECRET')) {
        $bytes = New-Object byte[] 32
        $generator.GetBytes($bytes)
        $updates[$key] = ([BitConverter]::ToString($bytes)).Replace('-','').ToLowerInvariant()
    }
} finally { $generator.Dispose() }
$lines = foreach ($line in [IO.File]::ReadAllLines((Join-Path $script:Repository '.env.example'))) {
    if ($line -match '^([A-Z_]+)=') {
        $key = $Matches[1]
        if ($updates.ContainsKey($key)) { "$key=$($updates[$key])" } else { $line }
    } else { $line }
}
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($EnvFile)
$null = [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
[IO.File]::WriteAllText($target, ($lines -join "`n") + "`n", (New-Object Text.UTF8Encoding($false)))
Write-Host "Created independent Docker configuration: $target"
Write-Host 'Optionally set GEMINI_API_KEY and GEMINI_MODEL. Infrastructure secrets were not printed.'
