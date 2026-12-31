$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
try {
    Write-Host 'Growing Up | First use. Downloading local media libraries. No photos are sent.'
    $base = Join-Path $env:LOCALAPPDATA 'GrowingUp\AudioV1'
    [void][IO.Directory]::CreateDirectory($base)
    Set-Location -LiteralPath $base
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $nodeDir = Join-Path $base 'node-v24.14.0-win-x64'
    $node = Join-Path $nodeDir 'node.exe'
    $npm = Join-Path $nodeDir 'node_modules\npm\bin\npm-cli.js'
    if (!(Test-Path -LiteralPath $node) -or !(Test-Path -LiteralPath $npm)) {
        $file = Join-Path $base 'node.zip'
        Invoke-WebRequest -UseBasicParsing 'https://nodejs.org/dist/v24.14.0/node-v24.14.0-win-x64.zip' -OutFile $file
        # Keep the pinned checksum even when the parent PowerShell session
        # has a different module path and Get-FileHash cannot be loaded.
        $sha = [Security.Cryptography.SHA256]::Create()
        try { $digest = [BitConverter]::ToString($sha.ComputeHash([IO.File]::ReadAllBytes($file))).Replace('-','') }
        finally { $sha.Dispose() }
        if ($digest -ne '313fa40c0d7b18575821de8cb17483031fe07d95de5994f6f435f3b345f85c66') { throw 'Invalid Node download.' }
        $runtimeZip = [IO.Compression.ZipFile]::OpenRead($file)
        try {
            foreach ($entry in $runtimeZip.Entries) {
                if (!$entry.Name) { continue }
                $target = [IO.Path]::GetFullPath((Join-Path $base $entry.FullName))
                if (!$target.StartsWith($nodeDir + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Unexpected runtime path.' }
                [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
                [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$target,$true)
            }
        } finally { $runtimeZip.Dispose() }
        Remove-Item -LiteralPath $file
    }
    $archive = [IO.Compression.ZipFile]::OpenRead($env:GU_PROGRAM)
    try {
        foreach ($e in $archive.Entries) {
            if ($e.FullName -notmatch '^(app/([a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+|package\.json)$') { throw 'Unexpected package file.' }
            $target = Join-Path $base $e.FullName
            [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
            [IO.Compression.ZipFileExtensions]::ExtractToFile($e,$target,$true)
        }
    } finally { $archive.Dispose() }
    & $node $npm install --ignore-scripts --no-fund --no-audit --include=optional --omit=dev --registry=https://registry.npmjs.org/
    if ($LASTEXITCODE -ne 0) { throw 'Could not download media libraries. Check the connection and reopen.' }
    & $node 'app\main.js' --self-test
    if ($LASTEXITCODE -ne 0) { throw 'Media library check failed.' }
    [IO.File]::WriteAllText((Join-Path $base 'ready-v3'),'ready')
} catch {
    Write-Host $_ -ForegroundColor Red
    exit 1
}
exit 0
