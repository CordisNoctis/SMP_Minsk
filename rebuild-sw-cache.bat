# Rebuilds the auto-generated precache block in sw.js (Windows local build).
# Mirrors .github/scripts/sw-build.sh: file list + content hash => SW_BUILD.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$swPath = Join-Path $root 'sw.js'
$text = [System.IO.File]::ReadAllText($swPath)
$startMarker = '// ===@smp-build-start==='
$endMarker = '// ===@smp-build-end==='
$i = $text.IndexOf($startMarker)
$j = $text.IndexOf($endMarker)
if ($i -lt 0 -or $j -lt 0 -or $j -le $i) { throw 'sw.js: build markers not found' }

$dirs = @('css', 'js', 'docs', 'icons', 'pages', 'data', 'vendor')
$files = New-Object System.Collections.Generic.List[string]

foreach ($d in $dirs) {
    $p = Join-Path $root $d
    if (-not (Test-Path $p)) { continue }
    Get-ChildItem -Path $p -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
        if ($rel.EndsWith('/.gitkeep')) { return }
        $files.Add('./' + $rel)
    }
}
foreach ($f in @('index.html', 'manifest.webmanifest')) {
    if (Test-Path (Join-Path $root $f)) { $files.Add('./' + $f) }
}

$sorted = @($files | Sort-Object -Unique)

$concat = New-Object System.Text.StringBuilder
foreach ($rel in $sorted) {
    $full = Join-Path $root ($rel.Substring(2).Replace('/', '\'))
    [void]$concat.Append((Get-FileHash -Algorithm SHA256 -LiteralPath $full).Hash)
}
$sha = [System.Security.Cryptography.SHA256]::Create()
$digest = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($concat.ToString()))
$build = (-join ($digest | ForEach-Object { $_.ToString('x2') })).Substring(0, 10)

$block = New-Object System.Text.StringBuilder
[void]$block.AppendLine($startMarker)
[void]$block.AppendLine('// AUTO-GENERATED: rebuild-sw-cache.ps1 / .github/scripts/sw-build.sh. Do not edit.')
[void]$block.AppendLine('const SW_BUILD = "' + $build + '";')
[void]$block.AppendLine('const PRECACHE_LIST = [')
foreach ($rel in $sorted) { [void]$block.AppendLine('  "' + $rel + '",') }
[void]$block.AppendLine('];')

$newText = $text.Substring(0, $i) + $block.ToString() + $text.Substring($j)
[System.IO.File]::WriteAllText($swPath, $newText, (New-Object System.Text.UTF8Encoding $false))

Write-Host ('SW_BUILD = ' + $build)
Write-Host ('Precached files = ' + $sorted.Count)
Write-Host 'sw.js updated. Commit and push to publish the new version.'