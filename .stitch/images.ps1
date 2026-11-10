#Requires -Version 7
<#
.SYNOPSIS
  Remake brand images, one per frame, each a Stitch variant of its package's base, so the bonsai, the
  terrarium and the glove stay the same from image to image (brand-assets spec, IMG-6, STI-1a).

.DESCRIPTION
  Each frame is one image. Its prompt is prompts/screens/<frame, lower case>.md, after the shared base,
  brand and kind parts. Its base is <package>.<base> under .stitch.json's bases (STI-2). The two light logos
  are not frames: they are made from prompts alone with generate.ps1 (docs/brand/README.md). To add an image,
  write its prompt file and add a line to $frames.

.EXAMPLE
  ./.stitch/images.ps1 -Frame ESL-S1, ESL-S2
#>
param([Parameter(Mandatory)] [string[]] $Frame)
$ErrorActionPreference = 'Stop'
$generate = Join-Path $PSScriptRoot 'generate.ps1'
$config = Get-Content (Join-Path $PSScriptRoot '..\.stitch.json') -Raw | ConvertFrom-Json

# A recolor stays close (REFINE, colors only); every other image moves further (EXPLORE, images only).
$recolor = @{ Kind = 'mark'; Range = 'REFINE'; Aspects = @('COLOR_SCHEME') }
$picture = @{ Kind = 'card'; Range = 'EXPLORE'; Aspects = @('IMAGES') }

$frames = [ordered]@{
  'ESL-DARK'  = $recolor + @{ Title = 'ESL DARK Bonsai logo on dark'; Base = 'eslint-config.light' }
  'ESL-SCENE' = $picture + @{ Title = 'ESL SCENE Bonsai with the gloved hand'; Base = 'eslint-config.light' }
  'ESL-HERO'  = $picture + @{ Title = 'ESL HERO Hero illustration'; Base = 'eslint-config.scene' }
  'ESL-SOC'   = $picture + @{ Title = 'ESL SOC Social preview'; Base = 'eslint-config.scene' }
  'ESL-S1'    = $picture + @{ Title = 'ESL S1 Spot a rule catches a problem'; Base = 'eslint-config.scene' }
  'ESL-S2'    = $picture + @{ Title = 'ESL S2 Spot autofix'; Base = 'eslint-config.scene' }
  'ESL-S3'    = $picture + @{ Title = 'ESL S3 Spot presets'; Base = 'eslint-config.scene' }
  'ESL-S5'    = $picture + @{ Title = 'ESL S5 Spot all clean'; Base = 'eslint-config.scene' }
  'ESL-S6'    = $picture + @{ Title = 'ESL S6 Spot something went wrong'; Base = 'eslint-config.scene' }
  'FAM-S4'    = $picture + @{ Title = 'FAM S4 Spot working together'; Base = 'eslint-config.scene' }
  'BIO-DARK'  = $recolor + @{ Title = 'BIO DARK Terrarium logo on dark'; Base = 'biome-config.light' }
  'BIO-SCENE' = $picture + @{ Title = 'BIO SCENE Terrarium with the gloved hand'; Base = 'biome-config.light' }
  'BIO-HERO'  = $picture + @{ Title = 'BIO HERO Hero illustration'; Base = 'biome-config.scene' }
  'BIO-SOC'   = $picture + @{ Title = 'BIO SOC Social preview'; Base = 'biome-config.scene' }
  'BIO-S1'    = $picture + @{ Title = 'BIO S1 Spot a rule catches a problem'; Base = 'biome-config.scene' }
  'BIO-S2'    = $picture + @{ Title = 'BIO S2 Spot formatting'; Base = 'biome-config.scene' }
  'BIO-S3'    = $picture + @{ Title = 'BIO S3 Spot presets'; Base = 'biome-config.scene' }
  'BIO-S5'    = $picture + @{ Title = 'BIO S5 Spot all clean'; Base = 'biome-config.scene' }
  'BIO-S6'    = $picture + @{ Title = 'BIO S6 Spot something went wrong'; Base = 'biome-config.scene' }
}

foreach ($key in $Frame) {
  $f = $frames[$key]
  if (-not $f) { Write-Output "No frame $key; the frames are $($frames.Keys -join ', ')"; continue }
  $package, $base = $f.Base -split '\.', 2
  $from = $config.bases.$package.$base
  if ($from -notmatch '^[0-9a-f]{32}$') { throw "No base draft '$($f.Base)' under bases in .stitch.json" }
  $parts = @('base', 'brand', "kinds/$($f.Kind)", "screens/$($key.ToLowerInvariant())")
  try { & $generate -Kind $f.Kind -Title $f.Title -FromScreen $from -Range $f.Range -Aspects $f.Aspects -Parts $parts }
  catch { Write-Output "FAILED $key : $_"; continue }
}
