# Viðey · 两栋建筑的现状外观重建

这是有来源的**外观近似**，不是实地扫描、竣工图或测绘级数字孪生。对象是 20 世纪修复之后的白色石砌主屋 Viðeyjarstofa 和旁边的教堂 Viðeyjarkirkja，参照 2022 年 7 月照片，检查 2025 年市府现场报告。两份 GLB 都由 Sculta 0.4.6 严格模式导出，不是生成图片、相片投影或通用木屋替换。

## 证据与可信度

**A · 有现场量测或明确记载。** [Reykjavík / VSÓ 现场通行评估](https://fundur.reykjavik.is/sites/default/files/agenda-items/Vi%C3%B0ey.pdf#page=31) 电子页 31–34（印刷页 19–22）。主屋：南侧正门有 3 级石阶，双扇门合宽 1.20 m。教堂：从室外铺地到三级台阶顶共 0.45 m，另有 0.09 m 外门槛，双扇门合宽 1.20 m。教堂内侧门槛及室内尺寸不用于外壳。每阶等高、门套、门高和踏步进深是建模近似；主屋的 0.36 m 高差由照片估算，不是把教堂的台阶数据套过去。

**B · 建筑平面。** [Husflakar，Reykjavíkurborg 开放建筑数据](https://lukrgatt.reykjavik.is/server/rest/services/OpinGognHus/Husflakar/FeatureServer/0) 的 TNRM 52728 和 52726。主屋原面面积约 260.72 ㎡，长边约 22.82 m，短边约 11.41–11.44 m。取整为 22.82 × 11.43 m。教堂约 72.49 ㎡，侧墙约 9.51 m，横墙 7.61–7.63 m。简化模型采用 7.62 × 9.50 m。平面范围不包括额外的屋檐挑出和进门踏步。坐标小数是为了复现变换，绝非厘米级现地准确度。市府数据没有提供本包使用的建筑高度。

**C · 图像推算。** [Quintin Soloviev，2022-07-11 的原始宽幅照片](https://commons.wikimedia.org/wiki/File:Vi%C3%B0ey_House_(Videy),_Reykjavik,_Iceland.jpg)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。仅做像点读取、可见构件判断和比例估计，不嵌入照片、照片裁切、真实光照或相片贴图。主屋取 42 个角点和窗轴位置，教堂取 18 个点，剔除被主屋遮挡的两个远角。另参照 [Salvör Gissurardóttir，2007 年近正面照片（公有领域）](https://commons.wikimedia.org/wiki/File:Videyjarstofa_(cropped).jpg) 估计约 109/1265 的开间间距比。重新定位目标建筑后，分别拟合针孔相机和有限组建筑参数，两次独立拟合并非共用的标定相机。42/18 个像点中包含线段中点，不能视为地面控制点。

主屋拟合结果：檐线约 4.26 m，半歇山屋脊约 10.62 m，烟囱顶约 11.50 m，正面十个高窗与中轴双扇门，3 个斜棚老虎窗、2 根烟囱。教堂檐约 4.74 m，屋脊约 8.70 m，钟架顶约 10.3 m。fit.txt 和 churchfit.txt 的最后一行给出拟合阶段各坐标的像素均方根差（分别约 2.37 和 3.52 px）。这是**拟合样本残差**，不是独立测试、最后模型逐像素误差、扫描精度或物理尺寸误差。可见轮廓经过直线化、对称化和边线工艺取整，钟架、烟囱和窗棂为简化构造。

**D · 未能完整核验。** [Salvör Gissurardóttir，2008 年近景（公有领域）](https://commons.wikimedia.org/wiki/File:Vi%C3%B0eyjarstofa.jpg) 可见从一端数第三轴为平地门，按后侧处理；后立面未获无遮挡的全景和竣工图，其余开间、北坡老虎窗数量，以及另一端山墙的对应开窗均为推定。后门和止水高度需现场确认。未建地下附属建筑、室内、访客、家具、临时桌椅、陈设或教堂内部。模型中的门叶是闭合静态物件，窗玻璃为遮挡式深色近似；不宣称可进屋。底部 0.65 m 的埋地延伸只用来衔接坡地，不是实际基础深度。

## 史料交叉核对及版本

- [冰岛文化遗产局：Viðeyjarstofa](https://www.minjastofnun.is/is/byggingararfur/fridlyst-hus-og-mannvirki/videyjarstofa)。1753–1755 年石砌宅邸；现代老虎窗及 1988 年地下附房不能倒推成 1755 年原貌。这里并非复原建成当年的焦油木屋面。
- [冰岛大学：Guðmundur L. Hafsteinsson](https://www.visindavefur.is/svar.php?id=9481)。双层石墙、石灰勾结和刷白、半歇山、长宽约 2 比 1。[Þórunn Jarla Valdimarsdóttir 所录历史笔记，PDF p.179](https://rafhladan.is/bitstream/handle/10802/16751/Sk%C3%BAli%20f%C3%B3geti.%20Vi%C3%B0auki%20fyrir%20Rafhl%C3%B6%C3%B0una..pdf?sequence=1#page=179) 载 36 × 18 álnir，若按[丹麦历史 alen 0.6281 m](https://lex.dk/Oversigt_over_%C3%A6ldre_m%C3%A5le-_og_v%C3%A6gtenheder) 约合 22.61 × 11.31 m。笔记未独立确认所用尺制，故只作比对。**正式版以市府现状平面为准**，勿同较早的历史比例试算版混用。
- [冰岛文化遗产局：Viðeyjarkirkja](https://www.minjastofnun.is/is/byggingararfur/fridlyst-hus-og-mannvirki/videyjarkirkja) 与[教堂官方资料](https://kirkjan.is/kirkjur/videyjarkirkja)：1774 年建成，白色石砌墙、两侧各三窗、正门上一窗，屋脊中部黑色钟架、3 口钟。[Georg David Anthon 1767 年历史图样](https://commons.wikimedia.org/wiki/File:Vi%C3%B0eyjarkirkja_teikningar.jpg) 和修复后的照片不是同一版本；不以图中不同的小构件推翻现状资料。
- [OSM 主屋](https://www.openstreetmap.org/way/235953821) 和[教堂](https://www.openstreetmap.org/way/235953819)，© [OpenStreetMap contributors，ODbL](https://www.openstreetmap.org/copyright)。交叉核对之用，非本包精标坐标来源。OSM 主屋轮廓约 23.57 × 12.35 m，其入口标注偏离**该图层自身**的立面中点约 3.1 m，不能说实体门就偏离中心 3.1 m。两张独立实拍都显示正门位于主立面中央。正式坐标和角度由下列 LUKR 数据独立生成。

## 署名与允许的改动

**Husflakar © Reykjavíkurborg – Landupplýsingakerfi Reykjavíkur (LUKR), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).** [图层](https://lukrgatt.reykjavik.is/server/rest/services/OpinGognHus/Husflakar/FeatureServer/0) · [许可元数据](https://lukrgatt.reykjavik.is/portal/sharing/rest/content/items/669977a991d34421ad66f0c83cc4a8ef?f=json)。使用 TNRM 52728 / 52726 两项，WGS84 转局部米制、外廓矩形化、重建三维。机构没有审核或认可本模型。分发相应成果时请保留数据集名称、来源链接、作者、改动说明及许可。

Sculta 项目：https://github.com/wrong-nebula/sculta ，所用包 sculta-3d 0.4.6 的官方 npm SHA-512 已核验。导出不要求用户安装引擎。没有捆绑上游 GPL 工具、Three.js 依赖或任何照片。本包默认瓦片和抹面是自制程序材质，不是 CC0 图像或实测材质；可选的外墙替代素材为 Amal Kumar / Poly Haven 的 [Painted Plaster Wall，CC0](https://polyhaven.com/a/painted_plaster_wall)，也并非当地扫描。
