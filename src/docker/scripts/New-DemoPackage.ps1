[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$SourcePackage,
    [Parameter(Mandatory=$true)][string]$OutputDirectory,
    [switch]$IncludeReviewedMedia,
    [switch]$PublicRepository,
    [switch]$OmitChat,
    [string[]]$ExcludeConversationIds = @(),
    [ValidateRange(1024,65535)][int]$PreviewPort = 18090
)
. (Join-Path $PSScriptRoot 'Common.ps1')
Assert-Docker
if ($PublicRepository -and $IncludeReviewedMedia) { throw 'The public repository preset excludes private photos and videos.' }
if (Test-Path -LiteralPath $OutputDirectory) { throw 'The demo output directory already exists.' }
$copyName = 'basketcoach-sanitize-' + [Guid]::NewGuid().ToString('N').Substring(0,12)
$work = Join-Path $script:Repository "docker/.tmp/$copyName"
$null = [IO.Directory]::CreateDirectory($work)
$configuration = Join-Path $work '.env'
$credentials = Join-Path $work 'credentials'
$null = [IO.Directory]::CreateDirectory($credentials)
& (Join-Path $PSScriptRoot 'New-Environment.ps1') -EnvFile $configuration -ProjectName $copyName -Kind sanitization -Port $PreviewPort
$context = New-Context $configuration $copyName
try {
    & (Join-Path $PSScriptRoot 'Restore-Package.ps1') -Package $SourcePackage -AllowPrivateBackup -EnvFile $configuration -ProjectName $copyName
    $sports = @('run','--rm','-T','--no-deps','-v',"${credentials}:/package",'migration','python','docker_support.py','sanitize','--package','/package')
    $communication = @('run','--rm','-T','--no-deps','communicationService','node','docker_support.js','sanitize')
    if ($IncludeReviewedMedia) { $sports += '--keep-media'; $communication += '--keep-media' }
    if ($PublicRepository) { $sports += '--public-content'; $communication += '--omit-empty-extra-collections' }
    if ($OmitChat) { $communication += '--omit-chat' }
    foreach ($id in $ExcludeConversationIds) {
        if ($id -notmatch '^[a-f0-9]{24}$') { throw 'Invalid excluded conversation ID.' }
        $communication += "--exclude=$id"
    }
    Invoke-Compose -Context $context -DockerArguments $sports
    Invoke-Compose -Context $context -DockerArguments $communication
    Invoke-Compose -Context $context -DockerArguments @('run','--rm','-T','--no-deps','migration','python','docker_support.py','validate-media')
    & (Join-Path $PSScriptRoot 'Export-Package.ps1') -FromDocker -WritersStopped -EnvFile $configuration -ProjectName $copyName -OutputDirectory $OutputDirectory -DemoAccountsFile (Join-Path $credentials 'DEMO_ACCOUNTS.md')
} finally {
    # Keep copy volumes for manual review; never automatically remove volumes.
    Invoke-Compose -Context $context -DockerArguments @('down')
}
Write-Host "Demo candidate prepared: $OutputDirectory"
Write-Host "Review copy configuration (independent volumes): $configuration"
Write-Host 'Review remaining free-form sporting text and any explicitly retained media, then run Publish-DemoPackage.ps1 -Reviewed.'
