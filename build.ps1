# Builds Cursor Custodian from source on Windows (MinGW + CMake).
$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$BuildDir = Join-Path $ProjectRoot "build"
$BinDir = Join-Path $ProjectRoot "bin"

function Find-Tool($name) {
    $paths = @(
        "C:\msys64\ucrt64\bin\$name.exe",
        "C:\msys64\mingw64\bin\$name.exe",
        (Get-Command $name -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
    ) | Where-Object { $_ -and (Test-Path $_) }

    return $paths | Select-Object -First 1
}

$gpp = Find-Tool "g++"
$cmake = Find-Tool "cmake"

if (-not $gpp) {
    Write-Host "g++ not found. Run .\setup.ps1 after installing MSYS2/MinGW." -ForegroundColor Red
    exit 1
}
if (-not $cmake) {
    Write-Host "cmake not found. Install with: pacman -S mingw-w64-ucrt-x86_64-cmake" -ForegroundColor Red
    exit 1
}

$depsOk = @("SDL2", "SDL2_image", "SDL2_ttf", "SDL2_mixer") | ForEach-Object {
    Test-Path (Join-Path $ProjectRoot "deps\$_\include")
} | Where-Object { $_ -eq $false }

if ($depsOk.Count -gt 0) {
    Write-Host "SDL dependencies missing. Running setup.ps1..." -ForegroundColor Yellow
    & (Join-Path $ProjectRoot "setup.ps1")
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

$toolchainDir = Split-Path $gpp -Parent
$env:PATH = "$toolchainDir;$env:PATH"

if (-not (Test-Path $BuildDir)) {
    New-Item -ItemType Directory -Force -Path $BuildDir | Out-Null
}

Write-Host "Configuring..." -ForegroundColor Cyan
& $cmake -S $ProjectRoot -B $BuildDir -G "MinGW Makefiles" -DCMAKE_BUILD_TYPE=Release
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Building..." -ForegroundColor Cyan
& $cmake --build $BuildDir --config Release
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Build succeeded. Launch with: .\run.bat" -ForegroundColor Green
Write-Host "Executable: $BinDir\Cursor Custodian.exe" -ForegroundColor DarkGray
