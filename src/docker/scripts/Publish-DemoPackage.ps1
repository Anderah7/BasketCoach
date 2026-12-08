[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$Package,
    [switch]$Reviewed,
    [switch]$ForRepository,
    [string]$EnvFile,
    [string]$ProjectName
)
. (Join-Path $PSScriptRoot 'Common.ps1')
if (-not $Reviewed) { throw 'Review the demo candidate, free-form descriptions, locations and any retained files before explicitly passing -Reviewed.' }
$context = New-Context $EnvFile $ProjectName
$source = (Resolve-Path -LiteralPath $Package).Path
Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-v',"${source}:/bundle:ro",'migration','python','docker_support.py','verify') | Out-Null
$path = Join-Path $source 'manifest.json'
$manifest = Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json
if ($manifest.kind -ne 'demo-candidate' -and -not ($ForRepository -and $manifest.kind -eq 'demo' -and $manifest.reviewed_at)) { throw 'Only an anonymized demo candidate can be published.' }
if (-not (Test-Path -LiteralPath (Join-Path $source 'DEMO_ACCOUNTS.md'))) { throw 'Demo application credentials are missing.' }
$manifest.kind = 'demo'
$manifest | Add-Member -NotePropertyName reviewed_at -NotePropertyValue ([DateTime]::UtcNow.ToString('o')) -Force
[IO.File]::WriteAllText($path, ($manifest | ConvertTo-Json -Depth 20) + "`n", (New-Object Text.UTF8Encoding($false)))
if ($ForRepository) {
    Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','-v',"${source}:/bundle:ro",'-v',"$($script:Repository):/repository",'migration','python','docker_support.py','repository-demo','--output','/repository/demo')
    Write-Host 'Reviewed package copied to src/demo for Git. Existing private backups remain ignored. No upload or commit was performed.'
}
Write-Host 'Reviewed demo package finalized. Deliver this folder and DEMO_ACCOUNTS.md; never deliver infrastructure .env files.'
