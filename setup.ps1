# Downloads SDL2 development libraries for MinGW and prepares the deps/ folder.
$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$DepsRoot = Join-Path $ProjectRoot "deps"

$Packages = @(
    @{
        Name = "SDL2"
        Url  = "https://github.com/libsdl-org/SDL/releases/download/release-2.28.5/SDL2-devel-2.28.5-mingw.tar.gz"
        Dir  = "SDL2-2.28.5/x86_64-w64-mingw32"
    },
    @{
        Name = "SDL2_image"
        Url  = "https://github.com/libsdl-org/SDL_image/releases/download/release-2.8.2/SDL2_image-devel-2.8.2-mingw.tar.gz"
        Dir  = "SDL2_image-2.8.2/x86_64-w64-mingw32"
    },
    @{
        Name = "SDL2_ttf"
        Url  = "https://github.com/libsdl-org/SDL_ttf/releases/download/release-2.22.0/SDL2_ttf-devel-2.22.0-mingw.tar.gz"
        Dir  = "SDL2_ttf-2.22.0/x86_64-w64-mingw32"
    },
    @{
        Name = "SDL2_mixer"
        Url  = "https://github.com/libsdl-org/SDL_mixer/releases/download/release-2.8.0/SDL2_mixer-devel-2.8.0-mingw.tar.gz"
        Dir  = "SDL2_mixer-2.8.0/x86_64-w64-mingw32"
    }
)

function Find-Gcc {
    $candidates = @(
        "C:\msys64\ucrt64\bin\g++.exe",
        "C:\msys64\mingw64\bin\g++.exe",
        (Get-Command g++ -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
    ) | Where-Object { $_ -and (Test-Path $_) }

    if ($candidates.Count -eq 0) {
        Write-Host ""
        Write-Host "g++ was not found (optional for building from source)." -ForegroundColor Yellow
        Write-Host "To compile yourself, install MSYS2 from https://www.msys2.org/ then run:" -ForegroundColor Cyan
        Write-Host "  pacman -S --noconfirm mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-cmake make" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "You can play the pre-built game right now with run.bat (no compiler needed)." -ForegroundColor Green
        return $null
    }

    return $candidates[0]
}

function Install-Package($pkg) {
    $dest = Join-Path $DepsRoot $pkg.Name
    if (Test-Path (Join-Path $dest "include")) {
        Write-Host "  $($pkg.Name) already installed." -ForegroundColor DarkGray
        return
    }

    $temp = Join-Path $env:TEMP "cursor-custodian-$($pkg.Name).tar.gz"
    $extract = Join-Path $env:TEMP "cursor-custodian-extract-$($pkg.Name)"

    Write-Host "  Downloading $($pkg.Name)..." -ForegroundColor Cyan
    Invoke-WebRequest -Uri $pkg.Url -OutFile $temp -UseBasicParsing

    if (Test-Path $extract) { Remove-Item -Recurse -Force $extract }
    New-Item -ItemType Directory -Force -Path $extract | Out-Null
    tar -xzf $temp -C $extract

    $src = Get-ChildItem -Path $extract -Recurse -Directory |
        Where-Object { $_.Name -eq "x86_64-w64-mingw32" } |
        Select-Object -First 1

    if (-not $src) {
        throw "Could not find MinGW files in $($pkg.Name) archive."
    }

    if (Test-Path $dest) { Remove-Item -Recurse -Force $dest }
    Copy-Item -Recurse $src.FullName $dest

    Remove-Item $temp -Force -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force $extract -ErrorAction SilentlyContinue
    Write-Host "  $($pkg.Name) ready." -ForegroundColor Green
}

Write-Host "Cursor Custodian - Windows setup" -ForegroundColor White
Write-Host "================================" -ForegroundColor White

$gcc = Find-Gcc
if ($gcc) {
    Write-Host "Found compiler: $gcc" -ForegroundColor Green
} else {
    Write-Host "No compiler found - SDL libraries will still be downloaded for later builds." -ForegroundColor Yellow
}

if (-not (Test-Path $DepsRoot)) {
    New-Item -ItemType Directory -Force -Path $DepsRoot | Out-Null
}

Write-Host ""
Write-Host "Downloading SDL2 libraries (one-time)..." -ForegroundColor White
foreach ($pkg in $Packages) {
    Install-Package $pkg
}

Write-Host ""
if ($gcc) {
    Write-Host "Setup complete. Run .\build.ps1 to compile, or .\run.bat to play." -ForegroundColor Green
} else {
    Write-Host "SDL libraries ready. Install MSYS2 + gcc to build, or use .\run.bat to play now." -ForegroundColor Green
}
