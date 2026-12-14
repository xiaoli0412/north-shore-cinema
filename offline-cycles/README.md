# North Shore Cinema | 雪岸 · 路径追踪版

上一级的 Play-RTX.cmd 打开实时摄影模拟器。游戏里的水和窗户仍用平面反射，这不是硬件光追。离线工程使用 Blender Cycles 真正追踪光线路径，给同一艘 RIME 416 小艇单独渲染；该场景按船的相对机位对照，不代表整个游戏世界已移植到 Cycles。

## Windows / RTX
有 NVIDIA RTX 和兼容驱动时，执行 Render-OptiX.cmd，并按需要指定 .blend 和新 PNG 路径。可以把 BLENDER_EXE 环境变量设成 Blender 的完整可执行路径。如果当前目录有 North-Berth-Cycles.blend，可省略场景路径。脚本要求 OptiX，找不到 GPU 时会报错，不会改用 CPU。若需要 CPU，使用 render_existing_scene.py 并明确传入 --device cpu。

参考的 Blender Windows 便携版为 4.3.2。Blender 本体不随项目分发。源素材和许可证请看随附的来源文档及上一级 ASSET-SOURCES.md。