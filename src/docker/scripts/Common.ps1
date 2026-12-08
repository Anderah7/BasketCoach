Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$script:Repository = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))

function Read-Settings([string]$Path) {
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { throw "Configuration file not found: $Path" }
    $values = @{}
    foreach ($line in [IO.File]::ReadAllLines($Path, [Text.Encoding]::UTF8)) {
        if ($line -match '^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$') {
            $value = $Matches[2].Trim()
            if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) { $value = $value.Substring(1, $value.Length - 2) }
            $values[$Matches[1]] = $value
        }
    }
    return $values
}

function New-Context([string]$EnvFile, [string]$ProjectName) {
    if ([string]::IsNullOrWhiteSpace($EnvFile)) { $EnvFile = Join-Path $script:Repository '.env' }
    $path = (Resolve-Path -LiteralPath $EnvFile).Path
    $settings = Read-Settings $path
    if (-not $ProjectName) { $ProjectName = $settings['COMPOSE_PROJECT_NAME'] }
    if (-not $ProjectName -or $ProjectName -notmatch '^[a-z0-9][a-z0-9_-]+$') { throw 'Use a lowercase Compose project name.' }
    return @{ EnvFile = $path; Project = $ProjectName; Settings = $settings }
}

function Invoke-Compose {
    param([hashtable]$Context, [string[]]$DockerArguments, [int[]]$AllowedExitCodes = @(0))
    & docker compose --project-directory $script:Repository -f (Join-Path $script:Repository 'compose.yaml') --env-file $Context.EnvFile -p $Context.Project @DockerArguments
    if ($LASTEXITCODE -notin $AllowedExitCodes) { throw "Docker Compose operation failed (exit $LASTEXITCODE). Inspect logs; existing data is not automatically removed." }
}

function Invoke-Docker([string[]]$DockerArguments) {
    & docker @DockerArguments
    if ($LASTEXITCODE -ne 0) { throw "Docker operation failed (exit $LASTEXITCODE)." }
}

function Assert-Docker {
    $null = & docker info --format '{{.ServerVersion}}'
    if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop (Linux containers) before running this script.' }
}

function New-PackageDirectory([string]$Path) {
    $target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Path)
    if (Test-Path -LiteralPath $target) { throw 'Output already exists. Choose a new directory; backups are never overwritten.' }
    $null = [IO.Directory]::CreateDirectory($target)
    [IO.File]::WriteAllText((Join-Path $target '.gitignore'), "*`n", (New-Object Text.UTF8Encoding($false)))
    return $target
}

function Use-Environment([hashtable]$Values, [scriptblock]$Action) {
    $previous = @{}
    foreach ($key in $Values.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, [string]$Values[$key], 'Process')
    }
    try { & $Action } finally {
        foreach ($key in $previous.Keys) { [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process') }
    }
}

function Get-LocalMedia([string]$Service, [hashtable]$Settings) {
    $configured = $Settings['MEDIA_ROOT']
    if (-not $configured) { $configured = 'uploads' }
    if ([IO.Path]::IsPathRooted($configured)) { return [IO.Path]::GetFullPath($configured) }
    return [IO.Path]::GetFullPath((Join-Path (Join-Path $script:Repository $Service) $configured))
}

function Copy-LocalMedia([string]$Source, [string]$Destination) {
    $null = [IO.Directory]::CreateDirectory($Destination)
    if (-not (Test-Path -LiteralPath $Source)) { return }
    $root = (Resolve-Path -LiteralPath $Source).Path.TrimEnd('\')
    foreach ($item in Get-ChildItem -LiteralPath $root -Recurse -Force) {
        if ($item.LinkType -in @('SymbolicLink','Junction')) { throw 'Media export cannot follow symbolic links.' }
        if (-not $item.PSIsContainer) {
            $relative = $item.FullName.Substring($root.Length + 1)
            if ($item.Extension -eq '.part' -or $relative.StartsWith('.pending\')) { throw 'Finish pending uploads and stop writers before exporting.' }
            $target = [IO.Path]::GetFullPath((Join-Path $Destination $relative))
            if (-not $target.StartsWith($Destination.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Invalid media export path.' }
            $null = [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
            Copy-Item -LiteralPath $item.FullName -Destination $target
        }
    }
}
