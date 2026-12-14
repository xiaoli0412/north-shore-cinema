> **画质版分两条路线。** 上面的实时游戏不含硬件光追；另有 [Cycles / RTX OptiX 船坞场景](offline-cycles/README.md)，包含可复现源文件、真实 RTX 原图和验证数据。离线场景不等于整款游戏光追化。

## Cinema / boat and marina
- Run Play-RTX.cmd or open index.html directly. Existing North Shore Camera is not modified.
- Press B at the dock to enter the skiff, W/A/S/D to drive; F raises the viewfinder, C exports native view resolution, Shift+C retains 1440p, X exports native 4K (3840×2160 at 16:9) with a larger reflection buffer, then restores the previous viewport.
- The dock has individual placed boards, steel hardware, contact fenders, snow crust geometry and a mooring line animated by the hull anchor while the boat is tied up. Source wood data is cropped within individual boards; the actual board gaps and fasteners use meshes.
- Outputs are still real-time WebGL renders, not source photos or full physical water/light simulation. Existing 1440p and lower-resolution controls remain available.

# 北岸 · 雪季取景 | Winter Camera
双击 Play-RTX.cmd，用独立 Chrome 窗口打开。默认请求高性能显卡；也可直接打开 index.html，无须网络、安装、登录或开本地服务。原版北岸的虚构海岬与岔路保持不变，沿途新增一座建筑和一处泊位。它不是完整岛屿、实景复原或导航资料。建筑参考冰岛 Viðeyjarstofa 外形，素材单独移植，虚构地点并非 Viðey，不含内部参观。

## 三处容易拍的视角
- 雪岸：开场看向车辙和海岬。WASD 行走，Shift 加速，按住鼠标拖动观察，滚轮变焦。空格带来一阵风，L 望海。实机天气是程序化模拟，与现实日期无关。
- 窗边：沿大路直行约 25 米，从车辙向右走。U 跳到立面全景，K 对准蓝窗沿最接近白墙的交界并打开取景（约 50 mm、f/8）。可点滴水、石灰墙、窗框重新选焦。只有正门右侧第一处窗沿使用近摄的雪和水滴几何，其余以墙面、玻璃和框件材质为主。所有主立面的同平面玻璃共用一个低分辨率反射相机。窗后的远近层次是示意，不是当地室内实测，也不能穿过门扇。
- 船上：开场向前约 7.4 米，在左手栈桥走到末端，按 E / LT 登艇；也可以直接按 B 到驾驶座。W 加速、S 反向制动或倒车、A / D 转舵，拖动观察。回到原栈桥的南侧泊位，在距原位 2.59 m 内减到 0.65 m/s 或更低，按 E 系泊上岸。海上不可跳船。R 直接回到步道起点，重置艇、脚印和风雪。艇在有界近海里活动，不跨岛、不适用于现实驾驶。
- 机位快捷键仅在行走时响应。若在船上，先靠岸或 R 回到起点，再按 U / K。若已打开取景，先按 F 或 Esc 返回。

## 相机
F 开关取景；此时定格场景，仍能拖动转向与滚轮变焦。点选实体或按 T 中央对焦。可点角落的底部控件，或用下列键操作：
- C 原画布 PNG，Shift+C 在原长边小于 2560 时提升至 2560 像素，保持原画幅比例。输出保留当前色彩与镜头效果，不包含 UI、网格或文字。浏览器可能将文件放进“下载”或按用户配置弹出保存框；没有自动上传。
- 1 原色，2 冷调，3 柔彩，4 旧 CCD。均为原创数字调色，非商业相机官方 LUT；0 重置光圈、调色、焦距平面、曝光和机位高度。
- Y 或点击取景器上方数字切换 1/60、1/125、1/250 秒。根据相机方向与雪粒瞬时速度估算帧内雪迹，影响雪粒拖尾，不改变场景亮度，不对海面或物件模拟长曝光。
- [ ] 改变光圈，逗号与句号微调曝光，V 高低机位。成像使用 36 mm 等效视场、真实相交距离与场景深度纹理，景深和反射控制均为实时近似，无硬件光线追踪或离线多次散射。近摄虚实边界可能有光晕。
- H 切换净屏，J 帮助，P 暂停，M 静音，G 路线图，Z 稳镜；声音只在用户交互后启动。G 中 [ ] 可以切换地点。标准手柄：左摇杆移动、右摇杆观察、A 取景、RT 快门、Y 高清、LT 行走互动或取景对焦、Select 地图、R3 帮助或改变机位。浏览器需先聚焦，连接后按一下键并松开；未代你配对设备。

## 开发
保留 index.html，它同时是 Three.js、真实脚步声、CC0 雪地、玄武岩和木板图的离线容器。可用 Node 22 或相近版本执行 `node build.cjs --embedded --check` 核对源码与成品是否逐字节一致。编辑后运行 `node build.cjs --embedded` 重建。不要手工压缩或改变内联分隔符。无 npm 依赖。源文件和模型只在需要编辑时使用，不必逐个打开。

world.js / coast-route.js / terrain-detail.js：原北岸地面与边界。winter-field.js 与 winter-finishes.js：分层雪、地表裁切与镜头时长。winter-marina.js / north-boat.js / winter-skiff-v2.js：泊位、浮动与操控、驾驶舱资产。winter-cafe.js / videy-house.js / winter-room.js / winter-wall-v2.js：建筑、立面、玻璃、近摄窗沿。play.js / camera.js / bridge.js / snow-finder.js：交互与摄影。使用条款与素材归属见 ASSET-SOURCES.md；不包含替原创作者选择的发布许可。