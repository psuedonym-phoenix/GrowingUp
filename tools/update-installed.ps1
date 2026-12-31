$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $env:LOCALAPPDATA 'GrowingUp\AudioV1'
$app = Join-Path $runtime 'app'
$backup = $null
$changed = @()
$files = @(
    @{ Name = 'main.js'; Old = '31174d32813f927a6f90eb40e19e639668a3d42f74c9ac1ae42e8c9c75017d5e'; Previous = '7ec93a9d715a8ecb4f901498fb9b502c1a41d89b9e7774eecec2298eb28dd318'; New = '7ec93a9d715a8ecb4f901498fb9b502c1a41d89b9e7774eecec2298eb28dd318' },
    @{ Name = 'movie.js'; Old = '3b0b850bb267ad4c25c0b522f4b7c3424cdb25f77bd9e2625510d09e5654b64d'; Previous = '959c39a1b6efd9fe321e8eb8aebe6517bd2334482c3bdc466fb8a77bbac26efe'; New = '5bfbb82f29797b7dcd4ba98fe48cb9cfca882a716a99fc6b8fd67d6914bc1915' },
    @{ Name = 'project.js'; Old = 'f96a442d534a8a409dfeb939101767cd5bb4c9fc1e9281b1045af0775198f59b'; Previous = '93ba7437b8b975ee75d84d635ba51cfb812d5875bfeff0c84bb0b26777c9657f'; New = '93ba7437b8b975ee75d84d635ba51cfb812d5875bfeff0c84bb0b26777c9657f' },
    @{ Name = 'review.html'; Old = '2d7b4e3534117117ac4de06482cc0ffb44b20228ea50a377dbdc4d9c36786884'; Previous = 'b2c683052c32675c6c7a4ea8ea4a61ae5082e38df69fbc12a7a3b854e6a3ab80'; New = 'b2c683052c32675c6c7a4ea8ea4a61ae5082e38df69fbc12a7a3b854e6a3ab80' },
    @{ Name = 'render-job.js'; Old = ''; Previous = '7b8880c3aae31227af52904914fe0f7ac44a7ffd8d374a03ac032d1d7c7a3c30'; New = '7b8880c3aae31227af52904914fe0f7ac44a7ffd8d374a03ac032d1d7c7a3c30' },
    @{ Name = 'render-worker.js'; Old = ''; Previous = 'e8a9fe916750d62bc2e8d75e460905e7aa1fd4e13bc82b1f9bdad0b8897cae4d'; New = 'e8a9fe916750d62bc2e8d75e460905e7aa1fd4e13bc82b1f9bdad0b8897cae4d' },
    @{ Name = 'morph.js'; Old = ''; Previous = ''; New = 'e310d24cfac78df6c8c67cc4f970f97a937d105959ba031aa0a1433169ef42ab' }
)
function Get-UpdateHash($file) {
    (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
}
try {
    if (!(Test-Path -LiteralPath (Join-Path $runtime 'ready-v1')) -and
        !(Test-Path -LiteralPath (Join-Path $runtime 'ready-v2')) -and
        !(Test-Path -LiteralPath (Join-Path $runtime 'ready-v3'))) {
        throw 'Open the music or render monitor edition once before applying this update.'
    }
    $active = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Where-Object {
        $_.ExecutablePath -and $_.ExecutablePath.StartsWith($runtime + '\', [StringComparison]::OrdinalIgnoreCase)
    })
    if ($active.Count -gt 0) { throw 'Close Growing Up completely (including its program window) and run this updater again.' }
    foreach ($f in $files) {
        $source = Join-Path (Join-Path $root 'app') $f.Name
        if ((Get-UpdateHash $source) -ne $f.New) { throw "Update file damaged: $($f.Name). Download the update again." }
        $dest = Join-Path $app $f.Name
        if (Test-Path -LiteralPath $dest) {
            $actual = Get-UpdateHash $dest
            # The previous Windows source build could check out HTML with CRLF.
            # Accept only its exact known digest, never arbitrary local changes.
            if ($f.Name -eq 'review.html' -and $actual -eq '9b1b6149e5a0d0e7bf5cce89deb8e5bb794e18dfa13e5fff3853069ede670e62') { continue }
            if ($actual -ne $f.Old -and $actual -ne $f.Previous -and $actual -ne $f.New) {
                throw "Installed file differs from the supported version: $($f.Name) ($actual). Nothing changed."
            }
        } elseif ($f.Old) { throw "Installed file not found: $($f.Name). Nothing changed." }
    }
    $backup = Join-Path $runtime ('Render-backup-' + [DateTime]::Now.ToString('yyyyMMdd-HHmmss-fff'))
    New-Item -ItemType Directory -Path $backup | Out-Null
    foreach ($f in $files) {
        $dest = Join-Path $app $f.Name
        $existed = Test-Path -LiteralPath $dest
        if ($existed -and (Get-UpdateHash $dest) -eq $f.New) { continue }
        if ($existed) { Copy-Item -LiteralPath $dest -Destination (Join-Path $backup $f.Name) }
        $changed += @{ Name = $f.Name; Existed = $existed }
        Copy-Item -LiteralPath (Join-Path (Join-Path $root 'app') $f.Name) -Destination $dest -Force
        if ((Get-UpdateHash $dest) -ne $f.New) { throw "Could not verify updated file: $($f.Name)" }
    }
    Write-Host 'Growing Up faster renderer installed. Reopen your existing GrowingUp.exe.' -ForegroundColor Green
    Write-Host "Backup: $backup"
    Write-Host 'Photos, projects, settings, music, libraries and models were not changed.'
    exit 0
} catch {
    if ($changed.Count -gt 0) {
        foreach ($f in $changed) {
            $dest = Join-Path $app $f.Name
            if ($f.Existed) { Copy-Item -LiteralPath (Join-Path $backup $f.Name) -Destination $dest -Force }
            else { Remove-Item -LiteralPath $dest -Force -ErrorAction SilentlyContinue }
        }
        Write-Host "Previous application files restored from $backup."
    }
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
