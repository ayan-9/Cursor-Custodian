# Cursor Custodian

Cursor Custodian is a game created in 48 hours for the [2020 GMTK Game Jam](https://itch.io/jam/gmtk-2020) using C++ and [SDL2](https://www.libsdl.org/). It can be played in your web browser [here](https://polymars.itch.io/cursor-custodian).

## Screenshots
![](https://img.itch.zone/aW1hZ2UvNzAwMzMzLzM4NzgxNjkuZ2lm/347x500/fqtnfO.gif) 

![](https://img.itch.zone/aW1hZ2UvNzAwMzMzLzM4NjIyOTgucG5n/347x500/9sZ24Q.png) ![](https://img.itch.zone/aW1hZ2UvNzAwMzMzLzM4NjIyOTkucG5n/347x500/qe2Eg7.png) ![](https://img.itch.zone/aW1hZ2UvNzAwMzMzLzM4NjIzMjAucG5n/347x500/yZPiM2.png) ![](https://img.itch.zone/aW1hZ2UvNzAwMzMzLzM4NjIzMjIucG5n/347x500/c6hUSn.png)

## Background
Cursor Custodian is a simple endless platformer where you use your cursor to guide the player away from obstacles. The player moves away from your cursor and will jump if you click the left mouse button near him. More information on how to play is available on the game's [itch.io page](https://polymars.itch.io/cursor-custodian).

## Running on Windows (easiest)

A pre-built Windows executable is included. **No compiler or extra installs are required.**

1. Open the project folder: `Cursor-Custodian-master`
2. Double-click **`run.bat`**, or run from PowerShell:

```powershell
cd Cursor-Custodian-master
.\run.bat
```

The game window should open. Click to start, move your mouse to guide the player away from holes, and left-click near the player to make him jump. **Do not touch the player with your cursor** — it kills him.

### Controls
- **Move mouse** — player runs away from the cursor
- **Left click** (near player) — jump (closer = higher jump)
- **Left click** (after death) — retry

## Building from source on Windows (optional)

To compile your own `.exe` from the C++ source:

1. Install [MSYS2](https://www.msys2.org/)
2. Open **MSYS2 UCRT64** from the Start menu and run:

```bash
pacman -S --noconfirm mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-cmake make
```

3. Back in PowerShell, from the project folder:

```powershell
.\setup.ps1    # downloads SDL2 libraries (one-time)
.\build.ps1    # compiles the game into bin/
.\run.bat      # play
```

Or use `build.bat`, which runs setup and build together.

The built executable and required DLLs are placed in `bin/` alongside the `res/` assets folder.

### Linux
After installing the dev packages of SDL2 for your distribution, execute the following command in the project's root directory:
```
g++ -c src/*.cpp -std=c++14 -O3 -Wall -m64 -I include && mkdir -p bin/release && g++ *.o -o bin/release/main -s -lSDL2main -lSDL2 -lSDL2_image -lSDL2_ttf -lSDL2_mixer
```
The compiled binary `main` is located in `./bin`. For it to run, you must copy the `./res` folder to its directory.

### Web
Install [emscripten](https://emscripten.org/docs/getting_started/downloads.html) and execute the following command in the project's root directory:
```
emcc src/main.cpp src/entity.cpp src/renderwindow.cpp src/player.cpp src/ground.cpp src/groundtile.cpp -I include -O2 -s USE_SDL=2 -s USE_SDL_IMAGE=2 -s \"SDL2_IMAGE_FORMATS=['png']\" -s USE_SDL_TTF=2 -s USE_SDL_MIXER=2 --preload-file res -o index.html
```
The compiled `.js`, `.wasm`, `.data`, and `.html` files are located in the project's root.

## Contributing
Pull requests are welcome! For major refactors, please open an issue first to discuss what you would like to improve. Feel free to create a fork of this repository or use the code for any other noncommercial purposes.
