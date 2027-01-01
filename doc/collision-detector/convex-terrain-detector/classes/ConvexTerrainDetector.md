[**@fubojiao/physics API文档**](../../../README.md)

***

[@fubojiao/physics API文档](../../../modules.md) / [collision-detector/convex-terrain-detector](../README.md) / ConvexTerrainDetector

# Class: ConvexTerrainDetector

Defined in: [collision-detector/convex-terrain-detector.ts:57](https://github.com/mrjordia/physics/blob/main/src/collision-detector/convex-terrain-detector.ts#L57)

凸几何体-地形碰撞检测器类。
检测凸几何体（球体、胶囊体、通用凸体）与高度场地形（TerrainGeometry）之间的碰撞；

核心约定（地形表面定义参见 [TerrainGeometry](../../../shape/terrain-geometry/classes/TerrainGeometry.md)）：
1. 高度与法线一律通过 TerrainGeometry.sampleSurfaceLocal 采样，与射线检测共用同一套三角剖分；
2. 支撑点取几何体真实表面（computeLocalSupportingVertexExact），不扣除 gjkMargin，避免固定穿透；
3. 穿透深度沿地形法线方向计算，不是竖直方向，避免斜坡上陷入与接触抖动；
4. 接触点严格满足 pos2 = pos1 + normal × depth，与 Manifold.updateDepthsAndPositions 的复算结果一致；
5. 每对接触最多输出 SETTING_MAX_MANIFOLD_POINTS 个接触点（最深点 + 最大分散度选点），
   每个接触点带稳定 id，供接触流形按 id 继承冲量（热启动）。

## Extends

- [`Detector`](../../detector/classes/Detector.md)\<[`ConvexGeometry`](../../../shape/convex-geometry/classes/ConvexGeometry.md), [`TerrainGeometry`](../../../shape/terrain-geometry/classes/TerrainGeometry.md)\>

## Constructors

### Constructor

> **new ConvexTerrainDetector**(`swapped`): `ConvexTerrainDetector`

Defined in: [collision-detector/convex-terrain-detector.ts:87](https://github.com/mrjordia/physics/blob/main/src/collision-detector/convex-terrain-detector.ts#L87)

凸几何体-地形检测器构造函数。
初始化父类Detector，传入swapped标记，适配不同的检测对象顺序。

#### Parameters

##### swapped

`boolean`

是否交换检测对象顺序（true=地形-凸几何体，false=凸几何体-地形）

#### Returns

`ConvexTerrainDetector`

#### Overrides

[`Detector`](../../detector/classes/Detector.md).[`constructor`](../../detector/classes/Detector.md#constructor)

## Properties

### swapped

> **swapped**: `boolean`

Defined in: [collision-detector/detector.ts:24](https://github.com/mrjordia/physics/blob/main/src/collision-detector/detector.ts#L24)

是否交换检测对象顺序标记。
标记为true时：
1. 交换geom1/geom2、transform1/transform2的检测顺序；
2. 法线向量取反；
3. 碰撞点的position1/position2坐标交换；
用于适配“反向检测”场景（如B-A碰撞等效于A-B碰撞）。

#### Inherited from

[`Detector`](../../detector/classes/Detector.md).[`swapped`](../../detector/classes/Detector.md#swapped)

## Methods

### addPoint()

> **addPoint**(`result`, `pos1X`, `pos1Y`, `pos1Z`, `pos2X`, `pos2Y`, `pos2Z`, `depth`, `id`): `void`

Defined in: [collision-detector/detector.ts:65](https://github.com/mrjordia/physics/blob/main/src/collision-detector/detector.ts#L65)

向检测结果添加碰撞点信息。
自动根据swapped标记交换position1/position2坐标，保证坐标与检测顺序一致。

#### Parameters

##### result

[`DetectorResult`](../../detector-result/classes/DetectorResult.md)

碰撞检测结果实例

##### pos1X

`number`

第一个几何对象碰撞点X坐标

##### pos1Y

`number`

第一个几何对象碰撞点Y坐标

##### pos1Z

`number`

第一个几何对象碰撞点Z坐标

##### pos2X

`number`

第二个几何对象碰撞点X坐标

##### pos2Y

`number`

第二个几何对象碰撞点Y坐标

##### pos2Z

`number`

第二个几何对象碰撞点Z坐标

##### depth

`number`

碰撞点深度（穿透深度）

##### id

`number`

碰撞点唯一标识ID

#### Returns

`void`

#### Inherited from

[`Detector`](../../detector/classes/Detector.md).[`addPoint`](../../detector/classes/Detector.md#addpoint)

***

### detect()

> **detect**(`result`, `geom1`, `geom2`, `transform1`, `transform2`, `cachedData`): `void`

Defined in: [collision-detector/detector.ts:102](https://github.com/mrjordia/physics/blob/main/src/collision-detector/detector.ts#L102)

执行碰撞检测的入口方法。
执行流程：
1. 清空检测结果的碰撞点、法线等数据；
2. 根据swapped标记决定检测顺序，调用具体检测实现；
核心作用：封装通用的检测前置/后置逻辑，子类仅需实现detectImpl即可。

#### Parameters

##### result

[`DetectorResult`](../../detector-result/classes/DetectorResult.md)

碰撞检测结果实例（输出参数）

##### geom1

[`ConvexGeometry`](../../../shape/convex-geometry/classes/ConvexGeometry.md)

第一个几何对象

##### geom2

[`TerrainGeometry`](../../../shape/terrain-geometry/classes/TerrainGeometry.md)

第二个几何对象

##### transform1

[`Transform`](../../../common/transform/classes/Transform.md)

第一个几何对象的变换矩阵（位置/旋转/缩放）

##### transform2

[`Transform`](../../../common/transform/classes/Transform.md)

第二个几何对象的变换矩阵（位置/旋转/缩放）

##### cachedData

[`CachedDetectorData`](../../cached-detector-data/classes/CachedDetectorData.md)

检测器缓存数据（优化重复检测性能）

#### Returns

`void`

#### Inherited from

[`Detector`](../../detector/classes/Detector.md).[`detect`](../../detector/classes/Detector.md#detect)

***

### setNormal()

> **setNormal**(`result`, `nX`, `nY`, `nZ`): `void`

Defined in: [collision-detector/detector.ts:43](https://github.com/mrjordia/physics/blob/main/src/collision-detector/detector.ts#L43)

设置碰撞检测结果的法线向量。
自动根据swapped标记决定是否对法线向量取反，保证法线方向符合检测顺序。

#### Parameters

##### result

[`DetectorResult`](../../detector-result/classes/DetectorResult.md)

碰撞检测结果实例（存储法线、碰撞点等数据）

##### nX

`number`

法线向量X分量

##### nY

`number`

法线向量Y分量

##### nZ

`number`

法线向量Z分量

#### Returns

`void`

#### Inherited from

[`Detector`](../../detector/classes/Detector.md).[`setNormal`](../../detector/classes/Detector.md#setnormal)
