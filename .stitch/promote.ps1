#Requires -Version 7
<#
.SYNOPSIS
  Copy approved screens from the brand's drafts project into its main Stitch project (brand-assets spec,
  STI-1).

.DESCRIPTION
  Each screen is named by the -Title it was generated with. The script uploads that screen's latest HTML from
  .stitch/out/<slug>/screen.html (running a title again overwrites it, so it is always the latest run, the one
  the owner approved) to the main project, under that title. Promote a screen only once the owner has approved
  it: the main project is never edited by hand, except to delete a screen a versioned one replaces (STI-1b),
  and promoting a screen twice leaves two copies.

  An upload can answer success without the screen landing, and it never returns the new screen's id, so each
  screen is confirmed by listing the project afterwards. A 403 is retried.

.EXAMPLE
  ./.stitch/promote.ps1 -Title 'ESL S1 Spot a rule catches a problem', 'ESL S2 Spot autofix'
#>
param(
  [Parameter(Mandatory)] [string[]] $Title,
  [switch] $DryRun
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandArgumentPassing = 'Standard'

$config = Get-Content (Join-Path $PSScriptRoot '..\.stitch.json') -Raw | ConvertFrom-Json
if ($config.project -notmatch '^[0-9]+$') { throw "No main project id in .stitch.json's project; see docs/brand/README.md." }
$log = Join-Path $PSScriptRoot 'out\promoted.txt'
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null

function Get-MainScreens {
  $raw = stitch find screens --project $config.project --json --no-cache --limit 1000 2>$null | Out-String
  if ($LASTEXITCODE -ne 0) { throw 'Step: listing the main project failed; not promoting on an unknown state.' }
  @(($raw | ConvertFrom-Json).data.items)
}

foreach ($name in $Title) {
  $slug = ($name.ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-')
  $html = Join-Path $PSScriptRoot "out\$slug\screen.html"
  if (-not (Test-Path $html)) { throw "No generated screen at $html. Generate '$name' on this machine first." }

  $logged = (Test-Path $log) -and [bool](Get-Content $log | Where-Object { ($_ -split "`t", 2)[1] -ceq $name })
  if ($logged -or ((Get-MainScreens).title -contains $name)) {
    Write-Output "skip  $name (already in the main project; promoting again would leave two copies)"
    continue
  }

  if ($DryRun) {
    stitch upload screen $html --project $config.project --title $name --dry-run --json 2>&1 | Out-Null
    Write-Output "dry   $name"
    continue
  }

  $landed = $false
  $uploaded = $false
  for ($try = 1; $try -le 3 -and -not $uploaded; $try++) {
    # A 403 from Stitch is often brief, so each retry waits a little longer than the last.
    if ($try -gt 1) { Start-Sleep -Seconds (5 * ($try - 1)) }
    $raw = stitch upload screen $html --project $config.project --title $name --json 2>&1 | Out-String
    $result = $raw | ConvertFrom-Json -ErrorAction SilentlyContinue
    if (-not $result.success -and $result.error.code -ne 'AUTH_FAILED') { throw "Step: the upload of '$name' was refused: $raw" }
    $uploaded = [bool]$result.success
  }
  if (-not $uploaded) { throw "Step: the upload of '$name' failed after 3 tries. Run ``stitch`` to sign in again if the token expired." }

  # An upload that reported success is never repeated: only the listing is polled.
  # A failed listing counts as "not landed yet"; only the last poll decides what to report.
  $listError = $null
  for ($poll = 1; $poll -le 6 -and -not $landed; $poll++) {
    Start-Sleep -Seconds 5
    try {
      $landed = (Get-MainScreens).title -contains $name
    } catch {
      $listError = $_.Exception.Message
    }
  }
  if (-not $landed -and $listError) {
    throw "'$name' uploaded, but listing the main project failed; check the main project before promoting again (a re-upload leaves two copies). Last error: $listError"
  }
  if (-not $landed) { throw "'$name' uploaded but is not listed yet; check the main project before promoting again (a re-upload leaves two copies)." }

  Add-Content -Path $log -Value "$(Get-Date -Format s)`t$name" -Encoding utf8NoBOM
  Write-Output "ok    $name"
}
