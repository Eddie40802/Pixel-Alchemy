# Pixel Alchemy 像素煉金術

[繁體中文](README.md) | **English**

A falling-sand physics sandbox that runs in your browser. Every pixel has its own temperature, density and chemistry. Pixels flow, burn, melt, freeze, conduct electricity and explode.

### ▶ [Play now](https://eddie40802.github.io/Pixel-Alchemy/)

<https://eddie40802.github.io/Pixel-Alchemy/>

No install, no sign-up. Just open the page and play. The in-game interface is currently available in Traditional Chinese only.

[![Volcano Valley scene with lava, a lake, trees and a rain cloud](docs/images/volcano-valley.png)](https://eddie40802.github.io/Pixel-Alchemy/)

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

1. Pour water (水) onto lava (熔岩) and watch it cool into stone and give off steam.
2. Strike sand (沙子) with lightning (閃電) to make glass.
3. Connect a battery (電池) to C4 (C4 炸藥) with a metal (金屬) wire.
4. Scatter seeds (種子) on dirt (泥土) and wait for them to grow into trees.
5. Run electricity through salt water (鹽水) to make hydrogen, then add fire (火焰).
6. Put a few ants (螞蟻) in dirt, switch to 3× speed and watch them dig tunnels.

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
| `/` | Search elements (names are in Chinese) |
| `H` / `B` / `M` | Thermal view / bloom / sound |
| `Ctrl+Z` | Undo |
| `Delete` | Clear the canvas |
| `?` | Help |

Hold `Shift` with the gravity tool to repel instead of attract, or with the rectangle tool to draw only the outline.

<details>
<summary><b>Full element list, with in-game names</b></summary>

| Category | Elements |
| --- | --- |
| Powders 粉末 | Sand 沙子, Dirt 泥土, Gravel 碎石, Snow 雪, Salt 鹽, Gunpowder 火藥, Thermite 鋁熱劑, Ash 灰燼, Ember 餘燼, Firework 煙火 |
| Liquids 液體 | Water 水, Salt water 鹽水, Oil 油, Lava 熔岩, Acid 酸液, Liquid nitrogen 液態氮, Molten metal 熔融金屬, Nitroglycerin 硝化甘油, Cement 水泥, Mercury 水銀 |
| Gases 氣體 | Steam 蒸氣, Smoke 煙, Hydrogen 氫氣, Cloud 雲 |
| Solids 固體 | Wall 牆壁, Stone 石頭, Metal 金屬, Wood 木頭, Glass 玻璃, Ice 冰, Fuse 引信, C4 C4 炸藥, Wax 蠟 |
| Energy 能量 | Fire 火焰, Electricity 電流, Battery 電池, Heater 加熱器, Cooler 冷卻器 |
| Life 生命 | Seed 種子, Vine 藤蔓, Leaf 樹葉, Fish 魚, Firefly 螢火蟲, Virus 病毒, Ant 螞蟻 |
| Special 特殊 | Cloner 複製器, Void 虛空, Black hole 黑洞 |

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
| `js/scenes.js` | Procedurally generated scenes |
| `js/challenges.js` | Challenges and win conditions |
| `js/storage.js` | Saving, export and import |
| `js/ui.js` | Interface and input |
| `js/core.js`, `js/main.js` | Shared utilities, settings and main loop |

## License

Released under the [MIT License](LICENSE).
