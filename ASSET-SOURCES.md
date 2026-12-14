# 材质与数据来源
作品为原创虚构海岸摄影游戏。无地图或市政地形数据，不附带任何现场照片、第三方游戏资产或商业调色包。所有远程 URL 仅供核对，作品不在线获取这些内容。

- 建筑形体：参考冰岛 Viðeyjarstofa 的外观，仅用于虚构地形中的单栋咖啡屋。长宽依据 Husflakar © Reykjavíkurborg – Landupplýsingakerfi Reykjavíkur (LUKR), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，[数据许可](https://lukrgatt.reykjavik.is/portal/sharing/rest/content/items/669977a991d34421ad66f0c83cc4a8ef?f=json)，提取尺寸、自行建模、地形位置改变。照片比例与推断部分见 models/EVIDENCE.md。伴随教堂说明只为证据溯源，没有嵌入教堂或他处的地理资料。拍摄的作品如涉及这些部分，对外分享时请保留对应归属。
- 近摄区域：原创建模和纹理场、虚构窗后视差、雪、潮湿与涂层细节，非现址采样。Sculta 生成的模型以离线运行件载入；可修改的模型资产与记录另见 models/。新艇为独立设计。
- Three.js r147，MIT，详见 THREE-LICENSE.txt。旧反馈测试过的 Painted Plaster Wall 图像并非本版墙面。木板 Weathered Planks：Dimitrios Savva，处理 Dario Barresi，[Poly Haven CC0](https://polyhaven.com/a/weathered_planks)，1K diffuse、GL normal、roughness。

下列素材随本地工程打包，运行时不从网站下载素材。以下是美术与声音参考，不能据此推断作品还原了真实地点、植被分布或气象。
- Poly Haven — Snow 02，Rob Tuytel，CC0，1024×1024，diff / nor_gl：https://polyhaven.com/a/snow_02
- Poly Haven — Dark Rock，Amal Kumar，CC0，1024×1024，diff / nor_gl / arm：https://polyhaven.com/a/dark_rock
- 许可：https://polyhaven.com/license 。原始 JPG 在相邻 north-shore-game/textures 下；游戏里的近地和岩层是多尺度、非实地的混合材质。
- xkeril 的雪、雪泥、砾石实录片段，CC0。所有来源、剪辑与许可详见 audio/steps/SOURCES.txt。开声才解码；如声音仍在解码，会短暂回退到生成式脚步。风声程序合成。
- 海岸山体参考：https://www.south.is/en/destinations/nature/nature/reynisfjara-reynisfjall-og-reynisdrangar
- 滨海沙丘草地形态参考：https://old.ni.is/is/grodur/vistgerdir/land/strandmelholavist.html

- 其他冬季风雪与海岸视觉参考（未嵌入第三方视频）：https://www.ruv.is/english/2026-03-26-severe-weather-in-iceland-470868 、https://www.youtube.com/watch?v=mkpIfwUS_Gs 、https://www.pexels.com/video/aerial-view-of-snow-covered-landscape-in-winter-37160701/ 。

## Precision skiff and dock / 2026-12-14
- The generic RIME 416 is an original Sculta model, not an exact Linder replica, scan, or seaworthiness specification. Reference: [Linder catalogue](https://linder.se/en/files/download/3248#page=9), [KIPP hardware](https://www.kipp.com/doc/ae/en/did.278150/KIPP-15-Machine-Fixture-Components-2023-EN.pdf#page=14). No manufacturer photo or logo is bundled. Runtime asset SHA-256: 53686b2f4211719189a41f5c0cb02d0d3803992e8a13a9b341106f9389c2af6b.
- Marina timber reuses the existing CC0 weathered-board material, cropped within individual timbers. The planks, fasteners, fenders, snow crust and mooring cable are original geometry. Ocean deformation uses an analytical contact and wake model derived from this skiff mesh and motion. It is not a full fluid or caustics simulation and does not enable hardware ray tracing.
