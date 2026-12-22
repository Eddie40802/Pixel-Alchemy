# Pixel Alchemy 像素煉金術

**English** | [繁體中文](README.zh-TW.md)

A falling-sand physics sandbox that runs in your browser. Every pixel has its own temperature, density and chemistry. Pixels flow, burn, melt, freeze, conduct electricity and explode.

### ▶ [Play now](https://eddie40802.github.io/Pixel-Alchemy/?lang=en)

<https://eddie40802.github.io/Pixel-Alchemy/?lang=en>

No install, no sign-up. Just open the page and play. The interface is available in English and Traditional Chinese. Use the 中文 / EN button at the top right to switch.

[![Volcano Valley scene with lava, a lake, trees and a rain cloud](docs/images/volcano-valley-en.png)](https://eddie40802.github.io/Pixel-Alchemy/?lang=en)

| Chemistry Lab | Forest |
| --- | --- |
| ![Chemistry Lab scene](docs/images/chemistry-lab.png) | ![Forest scene](docs/images/forest.png) |

## Features

- **48 elements**, from sand, water and lava to nitroglycerin, ants and black holes
- **12 tools**: besides the brush, you can heat, cool, bend gravity, blow wind, call lightning and set off bombs
- **11 scenes**, including Volcano Valley, Chemistry Lab, Fireworks Night, Ant Farm and Candlelight Dinner
- **9 challenges** with limited elements and tools, plus best-time records
- **41 reactions** that are added to your collection the first time you trigger them
- **Weather and day/night**: clear, rain, snow, thunderstorms, a day/night cycle and adjustable air temperature
- **Saving and sharing**: 4 save slots, JSON export and import, and screenshots

## Things to try first

1. Pour water onto lava and watch it cool into stone and give off steam.
2. Strike sand with lightning to make glass.
3. Connect a battery to C4 with a metal wire.
4. Scatter seeds on dirt and wait for them to grow into trees.
5. Run electricity through salt water to make hydrogen, then add fire.
6. Put a few ants in dirt, switch to 3× speed and watch them dig tunnels.

## Controls

| Input | Action |
| --- | --- |
| Left-click drag | Use the current tool |
| Right-click drag | Erase |
| Middle click | Pick an element from the canvas |
| Mouse wheel, `[` `]` | Change brush size |
| Space | Pause / resume |
| `.` or `F` | Pause and advance one frame |
| `1`–`0`, `-`, `I` | Switch tools |
| `/` | Search elements |
| `H` / `B` / `M` | Thermal view / bloom / sound |
| `Ctrl+Z` | Undo |
| `Delete` | Clear the canvas |
| `?` | Help |

Hold `Shift` with the gravity tool to repel instead of attract, or with the rectangle tool to draw only the outline.

<details>
<summary><b>Full element list</b></summary>

| Category | Elements |
| --- | --- |
| Powders | Sand, Dirt, Gravel, Snow, Salt, Gunpowder, Thermite, Ash, Ember, Firework |
| Liquids | Water, Salt water, Oil, Lava, Acid, Liquid nitrogen, Molten metal, Nitroglycerin, Cement, Mercury |
| Gases | Steam, Smoke, Hydrogen, Cloud |
| Solids | Wall, Stone, Metal, Wood, Glass, Ice, Fuse, C4, Wax |
| Energy | Fire, Electricity, Battery, Heater, Cooler |
| Life | Seed, Vine, Leaf, Fish, Firefly, Virus, Ant |
| Special | Cloner, Void, Black hole |

</details>

Saves, settings and discovered reactions are stored in your browser. Clearing site data deletes them, so export anything you want to keep.

## Run it locally

Download the project and open `index.html` in a browser. If you only want one file, download [`dist/pixel-alchemy.html`](dist/pixel-alchemy.html) and play offline. Without a network connection, the game falls back to system fonts.

For development, you can start a local server with PowerShell 7. Node.js and Python are not needed:

```powershell
pwsh -File tools/serve.ps1
```

Then open <http://localhost:8737/>. After changing the code, rebuild the single-file version:

```powershell
pwsh -File tools/build.ps1
```

## How it is built

Pixel Alchemy uses plain JavaScript, Canvas, WebGL and Web Audio, with no framework and no third-party JavaScript packages. The simulation targets 60 steps per second and keeps cell data in typed arrays. Bloom uses WebGL and falls back to Canvas 2D when WebGL is unavailable. All sound effects are synthesized in real time.

| File | Purpose |
| --- | --- |
| `js/elements.js` | Element definitions and physical properties |
| `js/world.js` | Cell state |
| `js/sim.js` | Movement, heat transfer, phase changes, combustion, electricity and explosions |
| `js/fx.js` | Particles, gravity, black holes and fireworks |
| `js/weather.js` | Weather and day/night |
| `js/render.js` | Rendering and bloom |
| `js/audio.js` | Sound synthesis |
| `js/i18n.js` | Language switching and English text |
| `js/scenes.js` | Procedurally generated scenes |
| `js/challenges.js` | Challenges and win conditions |
| `js/storage.js` | Saving, export and import |
| `js/ui.js` | Interface and input |
| `js/core.js`, `js/main.js` | Shared utilities, settings and main loop |

## License

Released under the [MIT License](LICENSE).
