# RIME / 416　冬港 · Cycles 光路实验

独立离线路径追踪镜头，不是实时游戏录像。原游戏的原创 RIME/416 Sculta 器材完整导入；码头、波场、远景和降雪是在 Blender 中新搭的镜头场景，不是实地照片，也不声称逐像素匹配游戏环境。唯一外来资产是 CC0 天空，见 PROVENANCE.json。光拍到木梁、湿铝、风挡和水面时，在同一求解器发生真实的几何可见性计算、反射和折射；这不意味着已经把光追移植到 WebGL。

## 离线重建

将同包 north_berth.py、SK-416-Rig.glb、snow_field_2_puresky_2k.hdr 解压到同一目录。可使用 Blender 官方 4.3+，不需要安装任何脚本扩展或联网。用 Blender 的路径替换 blender。脚本只写所在目录，使用独立的工作进程：

    blender -b -t 7 --python-exit-code 1 --python north_berth.py -- 980 675 21 bright
    blender -b -t 7 --python-exit-code 1 --python north_berth.py -- 1440 990 96 hero
    blender -b -t 7 --python-exit-code 1 --python north_berth.py -- 1280 880 48 save
    blender -b -t 7 --python-exit-code 1 --python north_berth.py -- 930 640 24 pair
    blender -b -t 7 --python-exit-code 1 --python north_berth.py -- 1280 880 64 cockpit

参数依次是宽、高、采样上限、镜头模式。save 写入可编辑的 North-Berth-Cycles.blend，贴图打包；hero 是船侧；cockpit 是舵台近景；pair 同镜位限定对照，后几何和材质不变，仅禁用光滑反射与透射的二次路径，相当于验证两类光路存在，不是游戏旧版画质。每个 PNG 对应 JSON 记录实际设置和文件 SHA-256。近景需更多采样；有官方 Open Image Denoise 的构建会由 Cycles 自动降噪，无此功能构建不会生成处理过的假证明。光照强度和渲染颜色在 Blender / AgX 内定义，无外部补色。

有 RTX 的 Windows 机器可将上一行前加独立环境变量（只影响当前 cmd 窗口／进程）：

    set RIME_DEVICE=OPTIX
    blender.exe -b -t 7 --python-exit-code 1 --python north_berth.py -- 1440 990 96 hero

该选项仅使用实际枚举到的 OptiX 设备；未找到时显式失败，不自动把 CPU 的结果称作 GPU。CUDA、HIP 等其它后端可在合适的 Blender 构建上替换，脚本同样检查实际设备。

## 固定场景的输入

- 图 01 舷后 42 mm、焦距约 7.247 m、f/5.6、36 mm 水平传感器，画幅 930:640 时水平视角 46.397°、垂直 32.865°，16:9 保持水平取景时为 27.108° 垂直。Blender 米制 Z 向上、+Y 艏，P=(4.82,-5.79,1.73)，目标 (-.34,.35,.45)。原 Three.js 船本地 Y up、−Z 艏，P=(4.82,1.73,5.79)，目标 (-.34,.45,-.35)。船体未缩放、旋转或平移。JSON 记录 Blender 相机位置和四元数。
- 水面 307×307 非均匀采样实体几何，七层波长 0.128–4.2 m，粗糙度与细坡峰使用两频材质。渲染里的水体有封闭底面、IOR 1.333、体吸收；不是经 CFD 验证的流体。水面的位移和雪花均是其中一个瞬间。
- 太阳被云挡，使用实拍 HDR 软光。湿铝、金属紧固件、磨耗橡胶、湿绳、表壳和 1.49 IOR 表镜玻璃有分离的 BSDF。两根靠泊绳只表示静态瞬间。实体雪花也会进入相机景深。山为非真实地理替代。
- 12 次总体上限、5 漫、7 镜、9 透、2 体；对照仅将 7 镜、9 透降为 0。详见 [Blender Cycles 光路设置](https://docs.blender.org/manual/en/4.3/render/cycles/render_settings/light_paths.html)。
