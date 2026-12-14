# Release notes / 光追拍摄

- Realtime: run Play-RTX.cmd. The interactive water still uses planar reflections; hardware ray tracing is **not** enabled in the game.
- Offline: run offline-cycles/Render-OptiX.cmd to render the berth scene, or open North-Shore-Cycles.blend in Blender. A compatible NVIDIA RTX driver and Blender with Cycles are required. The launcher also supports BLENDER_EXE.
- Offline source: north_berth.py, the original RIME 416 rig, and the credited Poly Haven environment. No manufacturer photo or logo is bundled.
- The shot is a reconstruction using the same hero asset. The offline camera and the game camera can be matched relative to the hull; the dock, light and water differ between scenes. The result is a render, not a photograph or an in-game screenshot.
- This branch is separate from main; it does not change GitHub Pages or the repository's visibility.
