#Requires -Version 7
<#
.SYNOPSIS
  Make one screen in the brand's Stitch drafts project, from prompt parts, or as a variant of a screen, and
  download it (brand-assets spec, STI-1).

.DESCRIPTION
  -Kind says what the screen is:
    mark  a logo on a plain square ground
    part  one element of an illustration (a tool, a prop, a spot's piece) on a plain square ground (IMG-9)

  Every title starts with ESL, BIO or FAM (FAM-2). A title the main project already holds is refused: a
  promoted screen is final, and its replacement gets a version suffix (STI-1b).

  Writes .stitch/out/<slug>/ (git-ignored): prompt.txt, response.json (written before any download),
  screen.html and screen.png, then mark.svg or part.svg when the screen draws inline SVG, or image.jpg,
  the full-size image, when it has an <img> (STI-5). Stops at the first failure, naming the step (STI-1c). Runs on Windows only. The Stitch token is read from ~/.stitch/credentials.json and sent only to
  https://stitch.googleapis.com.

.EXAMPLE
  ./.stitch/generate.ps1 -Kind mark -Title 'ESL LIGHT Bonsai logo' -Parts base, brand, kinds/mark, screens/esl-light
#>
param(
  [Parameter(Mandatory)] [ValidateSet('mark', 'part')] [string] $Kind,
  [Parameter(Mandatory)] [ValidatePattern('^(ESL|BIO|FAM) ')] [string] $Title,
  [Parameter(Mandatory)] [string[]] $Parts,
  [hashtable] $Vars = @{},
  [string] $FromScreen,
  [string[]] $Aspects = @('LAYOUT', 'TEXT_CONTENT'),
  [ValidateSet('REFINE', 'EXPLORE', 'REIMAGINE')] [string] $Range = 'REFINE',
  [switch] $PromptOnly
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandArgumentPassing = 'Standard'

# The only host the Stitch token may be sent to (STI-1).
$StitchHost = 'stitch.googleapis.com'

function Assert-StitchUrl([string] $Url) {
  $uri = $null
  if (-not [Uri]::TryCreate($Url, [UriKind]::Absolute, [ref] $uri) -or $uri.Scheme -ne 'https' -or $uri.Host -ne $StitchHost) {
    throw "Refusing to send the Stitch token to '$Url': only https://$StitchHost gets it."
  }
}

$config = Get-Content (Join-Path $PSScriptRoot '..\.stitch.json') -Raw | ConvertFrom-Json
if ($config.drafts -notmatch '^[0-9]+$') { throw "No drafts project id in .stitch.json's drafts; see docs/brand/README.md." }
if ($config.project -notmatch '^[0-9]+$') { throw "No main project id in .stitch.json's project; see docs/brand/README.md." }

$prompt = ($Parts | ForEach-Object {
    $path = Join-Path $PSScriptRoot "prompts\$_.md"
    if (-not (Test-Path $path)) { throw "No prompt part at $path" }
    (Get-Content $path -Raw).Trim()
  }) -join "`n`n"

$screenName = if ($FromScreen) { "$Title (refined)" } else { $Title }
$prompt = "SCREEN NAME: name this screen exactly `"$screenName`".`n`n$prompt"
foreach ($key in $Vars.Keys) { $prompt = $prompt.Replace("{{$key}}", $Vars[$key]) }
$left = [regex]::Matches($prompt, '\{\{([a-z0-9-]+)\}\}') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
if ($left) { throw "Unfilled placeholders: $($left -join ', '). Pass them in -Vars." }

$slug = ($Title.ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-')
$out = Join-Path $PSScriptRoot "out\$slug"
New-Item -ItemType Directory -Force $out | Out-Null
Set-Content -Path "$out\prompt.txt" -Value $prompt -Encoding utf8NoBOM
if ($PromptOnly) { Write-Output "Prompt written to $out\prompt.txt"; return }

# A promoted screen is final (STI-1b).
$listed = stitch find screens --project $config.project --json --no-cache --limit 1000 2>$null | Out-String
if ($LASTEXITCODE -ne 0) { throw 'Step: listing the main project failed, so the title could not be checked. Run `stitch` to sign in again if the token expired.' }
if (@(($listed | ConvertFrom-Json).data.items).title -contains $Title) {
  throw "The main project already holds '$Title'. A promoted screen is final: give the new one a version suffix, such as '$($Title -replace '^(\S+ \S+)', '$1v2')'."
}

$errFile = Join-Path $out 'stderr.txt'
if ($FromScreen) {
  $raw = stitch generate variants --project $config.drafts --screen $FromScreen --prompt $prompt --count 1 `
    --creative-range $Range "--aspects=$($Aspects -join ',')" --json 2>$errFile | Out-String
} else {
  # Every kind is drawn on the desktop canvas; the prompt sets the frame.
  $raw = stitch generate screen --project $config.drafts --prompt $prompt --device DESKTOP --json 2>$errFile | Out-String
}
$exit = $LASTEXITCODE
$stderr = if (Test-Path $errFile) { (Get-Content $errFile -Raw) } else { '' }
Set-Content -Path "$out\response.json" -Value $raw -Encoding utf8NoBOM

$result = try { $raw | ConvertFrom-Json } catch { $null }
if ($exit -ne 0 -or -not $result) {
  $message = if ($result.error.message) { $result.error.message } elseif ($stderr -and $stderr.Trim()) { $stderr.Trim() } else { $raw.Trim() }
  throw "Step: the Stitch call exited $exit : $message"
}
if (-not $result.success) { throw "Step: Stitch refused the screen: $($result.error.message)" }

$id = [regex]::Match($raw, 'screens/([0-9a-f]{32})').Groups[1].Value
$image = [regex]::Match($raw, '"imageUrl"\s*:\s*"([^"]+)"').Groups[1].Value
$html = [regex]::Match($raw, '"downloadUrl"\s*:\s*"([^"]+)"').Groups[1].Value
Assert-StitchUrl $image
Assert-StitchUrl $html

# The file links need the CLI's OAuth token; the generate call just refreshed it.
$token = (Get-Content (Join-Path $HOME '.stitch\credentials.json') -Raw | ConvertFrom-Json).access_token
$auth = @{ Authorization = "Bearer $token" }
try {
  $png = (Invoke-RestMethod $image -Headers $auth).dataString
  [IO.File]::WriteAllBytes("$out\screen.png", [Convert]::FromBase64String($png))
} catch { throw "Step: downloading the screenshot of screen $id failed: $_" }
try {
  $code = (Invoke-RestMethod $html -Headers $auth).dataString
  Set-Content -Path "$out\screen.html" -Value $code -Encoding utf8NoBOM
} catch { throw "Step: downloading the HTML of screen $id failed: $_" }

$body = $code.Substring([Math]::Max(0, $code.IndexOf('<body')))

# A screen draws its image either as an <img> or as inline SVG (STI-5).
$url = [regex]::Match($code, '<img\b[^>]*src="([^"]+)"').Groups[1].Value
$svg = [regex]::Match($body, '(?s)<svg\b.*?</svg>').Value
if ($url) {
  # The full-size image's link is not on the Stitch host, so it gets no token.
  try { Invoke-WebRequest -Uri "$url=s0" -OutFile "$out\image.jpg" }
  catch { throw "Step: downloading the full-size image of screen $id failed: $_" }
} elseif ($svg) {
  if ($svg -notmatch '^<svg[^>]*\sxmlns=') { $svg = $svg -replace '^<svg', '<svg xmlns="http://www.w3.org/2000/svg"' }
  Set-Content -Path "$out\$Kind.svg" -Value $svg -Encoding utf8NoBOM
} else {
  throw "Step: screen $id has neither an <img> nor an inline <svg>, so there is no image to keep."
}

$checks = [ordered]@{
  'no title attributes' = -not ($code -match '\stitle="')
  'no footer'           = -not ($body -match '<footer')
  'one image'           = ([regex]::Matches($body, '<img\b')).Count + ([regex]::Matches($body, '<svg\b')).Count -eq 1
}

Write-Output "screen $id  ->  $out"
foreach ($check in $checks.GetEnumerator()) { Write-Output ("  {0} {1}" -f ($(if ($check.Value) { 'ok  ' } else { 'FAIL' }), $check.Key)) }
