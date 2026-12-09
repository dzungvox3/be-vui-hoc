param([int]$Parallel = 4, [string[]]$Only, [string]$JobsFile = "jobs.json")
# Batch image generation with Codex. Each job: f (file), dir (folder, default bin-di-cho), kind (char|npc|bg|obj), d (description), ar (bg only).
# -Only takes "dir/file" or plain file names.
$root = "D:\SKILL\be-vui-hoc-assets"
$logs = Join-Path $root "tools\logs"
New-Item -ItemType Directory -Force $logs | Out-Null
$ref = Join-Path $root "bin_codex.png"
$jobs = Get-Content (Join-Path $root "tools\$JobsFile") -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($j in $jobs) { if (-not $j.dir) { $j | Add-Member dir "bin-di-cho" -Force } }
if ($Only) { $jobs = $jobs | Where-Object { ($Only -contains $_.f) -or ($Only -contains "$($_.dir)/$($_.f)") } }

$style = "Soft glossy 3D cartoon render, bright colors, cute and child-friendly, consistent with a soft detailed 3D animated-film style (the same style as the attached reference when one is attached). Original design, not imitating any brand. No text, no letters, no numbers, no watermark."
$total = [Diagnostics.Stopwatch]::StartNew()
$running = @()
foreach ($j in $jobs) {
  $out = Join-Path $root $j.dir
  New-Item -ItemType Directory -Force $out | Out-Null
  $dest = (Join-Path $out $j.f) -replace '\\','/'
  $useRef = $false; $refFile = $ref
  switch ($j.kind) {
    "item" {
      $p = "Draw ONE subject for a preschool picture card: '$($j.vi)' (Vietnamese). Description (Vietnamese): $($j.d). Exactly one subject, centered, the WHOLE subject visible (people and animals full body, nothing cropped), filling about 85% of the frame. People must have Vietnamese faces and Vietnamese clothing as described; animals and objects true-to-life so a 2-5 year old recognizes them at once. Background: fully transparent. No drop shadow, no ground, no frame, no border. Square 1024x1024."
      if ($j.ref) { $useRef = $true; $refFile = Join-Path $root $j.ref; $p = "The attached image is the reference: $($j.refnote) Keep it IDENTICAL (same face, hair, body proportions, clothes and colors unless the description changes them). " + $p }
    }
    "char" { $useRef = $true; $p = "The attached image is 'Nghe Bin', our mascot: a baby water buffalo with grey fur, small curved horns, big brown eyes, rosy cheeks and a red knitted scarf. Keep the face, colors, proportions and scarf IDENTICAL to the reference. Draw: $($j.d). Full body, centered, whole figure visible with margin. Background: fully transparent if your image tool supports transparent background, otherwise plain pure white. No drop shadow, no ground. Square 1024x1024." }
    "npc"  { $useRef = $true; $p = "The attached image is our mascot, shown ONLY as a style reference. Draw a NEW character in exactly the same soft 3D style: $($j.d). Full body, centered with margin. Background: fully transparent if supported, otherwise plain pure white. No drop shadow. Square 1024x1024." }
    "bg"   { $p = "Draw a background scene: $($j.d). Format: $($j.ar). No characters, no people, no animals unless described, no text." }
    "obj"  { $p = "Draw a single object or animal: $($j.d). The whole object/animal fully visible (entire body, nothing cropped), centered with margin, front or three-quarter view. Background: fully transparent if your image tool supports transparent background, otherwise plain pure white. No drop shadow, no text. Square 1024x1024." }
  }
  $prompt = "Use your image generation tool to create exactly ONE image and save it as a PNG file exactly at $dest . $p $style Do not create any other files. When done, print the saved path and the image size."
  while (@($running | Where-Object { $_.State -eq 'Running' }).Count -ge $Parallel) { Start-Sleep -Seconds 3 }
  $log = Join-Path $logs ("$($j.dir -replace "[\/]","_")__$($j.f).log")
  $running += Start-Job -Name $j.f -ArgumentList $prompt, $out, $refFile, $useRef, $log -ScriptBlock {
    param($prompt, $out, $ref, $useRef, $log)
    $sw = [Diagnostics.Stopwatch]::StartNew()
    if ($useRef) { $r = codex exec --skip-git-repo-check -s workspace-write -C $out -i $ref -- $prompt 2>&1 }
    else { $r = codex exec --skip-git-repo-check -s workspace-write -C $out -- $prompt 2>&1 }
    ($r | Out-String) + "`nELAPSED_SEC=" + [int]$sw.Elapsed.TotalSeconds | Set-Content $log -Encoding UTF8
  }
}
$running | Wait-Job | Out-Null
$running | Remove-Job
"TOTAL_SEC=" + [int]$total.Elapsed.TotalSeconds
foreach ($j in $jobs) {
  $f = Join-Path (Join-Path $root $j.dir) $j.f
  $m = Select-String -Path (Join-Path $logs ("$($j.dir -replace "[\/]","_")__$($j.f).log")) -Pattern 'ELAPSED_SEC=(\d+)' -ErrorAction SilentlyContinue
  $el = if ($m) { $m.Matches.Groups[1].Value } else { "?" }
  if (Test-Path $f) { "OK   $($j.dir)/$($j.f)  $((Get-Item $f).Length) bytes  ${el}s" } else { "FAIL $($j.dir)/$($j.f)  ${el}s" }
}
