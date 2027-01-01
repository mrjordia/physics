[**@fubojiao/physics API文档**](../../../README.md)

***

[@fubojiao/physics API文档](../../../modules.md) / [shape/terrain-geometry](../README.md) / TerrainGeometry

# Class: TerrainGeometry

Defined in: [shape/terrain-geometry.ts:30](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L30)

地形几何体类。
实现基于网格的高度场地形几何体，支持自定义X/Z轴尺寸、分段数和高度数据，
是物理引擎中用于地面、山坡、不规则地形碰撞检测的核心类。内部以二维网格存储高度数据，
实现高精度的射线-地形相交检测（逐三角形检测），支持动态更新地形高度。

地表约定：
- 每个网格单元沿对角线 v0-v2 拆分为两个三角形，射线检测（rayCastLocal）与表面采样
  （sampleSurfaceLocal/sampleHeightLocal/sampleNormalLocal）共用同一套剖分，保证物理接触、
  射线命中、高度查询得到的是同一个表面；
- 地形是单值高度场，表面法线恒朝 +Y（无悬垂），且不支持旋转/缩放（刚体与形状层均会拒绝）。

## Extends

- [`Geometry`](../../geometry/classes/Geometry.md)

## Constructors

### Constructor

> **new TerrainGeometry**(`xSize`, `zSize`, `xSegments`, `zSegments`, `heights`): `TerrainGeometry`

Defined in: [shape/terrain-geometry.ts:105](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L105)

构造函数：创建地形几何体实例。
核心逻辑：
1. 验证输入参数合法性，尺寸和分段数必须为正数；
2. 标准化高度数据为Float64Array格式，自动补全缺失数据或截断过长数据；
3. 计算地形最小/最大高度，初始化物理质量属性。
注意：高度数据为空或格式错误时会抛出异常，非有限数值会被替换为0。

#### Parameters

##### xSize

`number`

X轴总尺寸（必须>0）

##### zSize

`number`

Z轴总尺寸（必须>0）

##### xSegments

`number`

X轴分段数（必须>0）

##### zSegments

`number`

Z轴分段数（必须>0）

##### heights

地形高度数据

`Float64Array`\<`ArrayBufferLike`\> | `number`[][]

#### Returns

`TerrainGeometry`

#### Overrides

[`Geometry`](../../geometry/classes/Geometry.md).[`constructor`](../../geometry/classes/Geometry.md#constructor)

## Properties

### aabbComputed

> **aabbComputed**: [`Aabb`](../../../common/aabb/classes/Aabb.md)

Defined in: [shape/geometry.ts:26](https://github.com/mrjordia/physics/blob/main/src/shape/geometry.ts#L26)

预计算的AABB缓存（用于临时计算，避免频繁创建新Aabb实例）

#### Inherited from

[`Geometry`](../../geometry/classes/Geometry.md).[`aabbComputed`](../../geometry/classes/Geometry.md#aabbcomputed)

***

### heights

> **heights**: `Float64Array`

Defined in: [shape/terrain-geometry.ts:60](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L60)

地形高度数据数组（Float64Array）。
存储地形网格每个顶点的高度值，索引计算规则：index = x*(zSegments+1) + z，
其中x∈[0,xSegments]，z∈[0,zSegments]，总长度 = (xSegments+1)*(zSegments+1)

***

### inertiaCoeff

> **inertiaCoeff**: `Float64Array`\<`ArrayBuffer`\>

Defined in: [shape/geometry.ts:24](https://github.com/mrjordia/physics/blob/main/src/shape/geometry.ts#L24)

惯性张量系数（3x3矩阵，Float64Array存储，按行优先排列）。
惯性张量的基础系数，不同几何体有不同的系数矩阵，
结合质量和尺寸可计算出最终的惯性张量，用于刚体旋转运动的计算。
存储格式：[00,01,02, 10,11,12, 20,21,22]（对应3x3矩阵的9个元素）

#### Inherited from

[`Geometry`](../../geometry/classes/Geometry.md).[`inertiaCoeff`](../../geometry/classes/Geometry.md#inertiacoeff)

***

### type

> `readonly` **type**: [`GEOMETRY_TYPE`](../../../constant/enumerations/GEOMETRY_TYPE.md)

Defined in: [shape/geometry.ts:15](https://github.com/mrjordia/physics/blob/main/src/shape/geometry.ts#L15)

几何体类型标识（如SPHERE/BOX/CAPSULE等），只读不可修改

#### Inherited from

[`Geometry`](../../geometry/classes/Geometry.md).[`type`](../../geometry/classes/Geometry.md#type)

***

### volume

> **volume**: `number` = `0`

Defined in: [shape/geometry.ts:17](https://github.com/mrjordia/physics/blob/main/src/shape/geometry.ts#L17)

几何体体积（m³），用于结合密度计算质量

#### Inherited from

[`Geometry`](../../geometry/classes/Geometry.md).[`volume`](../../geometry/classes/Geometry.md#volume)

***

### xSegments

> **xSegments**: `number`

Defined in: [shape/terrain-geometry.ts:47](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L47)

X轴方向的分段数。
将X轴总尺寸划分为xSegments个等分，每个分段宽度 = xSize/xSegments

***

### xSize

> **xSize**: `number`

Defined in: [shape/terrain-geometry.ts:35](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L35)

地形X轴总尺寸（宽度）。
地形在X轴方向的总长度，地形范围为 [-xSize/2, xSize/2]

***

### zSegments

> **zSegments**: `number`

Defined in: [shape/terrain-geometry.ts:53](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L53)

Z轴方向的分段数。
将Z轴总尺寸划分为zSegments个等分，每个分段长度 = zSize/zSegments

***

### zSize

> **zSize**: `number`

Defined in: [shape/terrain-geometry.ts:41](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L41)

地形Z轴总尺寸（长度）。
地形在Z轴方向的总长度，地形范围为 [-zSize/2, zSize/2]

## Accessors

### boundsDirty

#### Get Signature

> **get** **boundsDirty**(): `boolean`

Defined in: [shape/terrain-geometry.ts:610](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L610)

高度数据是否发生变更、且尚未同步到碰撞包围盒。
World 在步进前检查该标记，重算地形形状的 AABB 并唤醒与之接触的刚体。

##### Returns

`boolean`

***

### maxHeight

#### Get Signature

> **get** **maxHeight**(): `number`

Defined in: [shape/terrain-geometry.ts:87](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L87)

地形最大高度值（只读）。
从高度数据中计算出的最大高度；高度变更后首次访问时会自动重算缓存。

##### Returns

`number`

***

### minHeight

#### Get Signature

> **get** **minHeight**(): `number`

Defined in: [shape/terrain-geometry.ts:78](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L78)

地形最小高度值（只读）。
从高度数据中计算出的最小高度；高度变更后首次访问时会自动重算缓存。

##### Returns

`number`

## Methods

### clearBoundsDirty()

> **clearBoundsDirty**(): `void`

Defined in: [shape/terrain-geometry.ts:629](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L629)

清空包围盒脏标记（由 Shape/World 在重算 AABB 后调用）。

#### Returns

`void`

***

### computeAabb()

> **computeAabb**(`_aabb`, `_tf`): `void`

Defined in: [shape/terrain-geometry.ts:194](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L194)

计算地形在指定变换下的世界坐标系AABB。
核心逻辑：
1. X/Z轴范围基于地形尺寸和变换矩阵平移分量计算；
2. Y轴范围基于地形最小/最大高度和变换矩阵平移分量计算；
3. 将计算结果同步到aabbComputed属性。
注意：高度场只支持平移，变换矩阵的旋转/缩放分量会被忽略
（刚体层禁止地形旋转，形状层 setLocalTransform 也会拒绝地形旋转/缩放）。

#### Parameters

##### \_aabb

[`Aabb`](../../../common/aabb/classes/Aabb.md)

输出参数，存储计算后的世界AABB

##### \_tf

[`Transform`](../../../common/transform/classes/Transform.md)

地形的变换矩阵（仅使用平移分量）

#### Returns

`void`

#### Overrides

[`Geometry`](../../geometry/classes/Geometry.md).[`computeAabb`](../../geometry/classes/Geometry.md#computeaabb)

***

### getHeight()

> **getHeight**(`x`, `z`): `number`

Defined in: [shape/terrain-geometry.ts:640](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L640)

获取地形指定网格顶点的高度。
索引越界时按边界索引收敛（与 sampleSurfaceLocal 的边界行为一致），不会抛异常。

#### Parameters

##### x

`number`

X轴网格索引（0~xSegments）

##### z

`number`

Z轴网格索引（0~zSegments）

#### Returns

`number`

对应网格顶点的高度值

***

### markHeightChanged()

> **markHeightChanged**(): `void`

Defined in: [shape/terrain-geometry.ts:620](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L620)

手动标记高度数据已变更。
直接改写 heights 数组（绕过 updateHeight）后调用，使 min/max 缓存失效，
并在下一次物理步进时刷新碰撞包围盒。

#### Returns

`void`

***

### rayCast()

> **rayCast**(`_begin`, `_end`, `_transform`, `hit`): `boolean`

Defined in: [shape/geometry.ts:86](https://github.com/mrjordia/physics/blob/main/src/shape/geometry.ts#L86)

世界坐标系下的射线检测（通用实现，无需子类重写）。
通用射线检测逻辑，核心步骤：
1. 将世界坐标系的射线转换为几何体本地坐标系；
2. 调用rayCastLocal执行本地射线检测；
3. 若命中，将本地坐标系的命中结果转换回世界坐标系；
该方法封装了坐标变换逻辑，子类只需实现rayCastLocal即可。

#### Parameters

##### \_begin

[`Vec3`](../../../common/vec3/classes/Vec3.md)

射线起点（世界坐标系）

##### \_end

[`Vec3`](../../../common/vec3/classes/Vec3.md)

射线终点（世界坐标系）

##### \_transform

[`Transform`](../../../common/transform/classes/Transform.md)

几何体的世界变换

##### hit

[`RayCastHit`](../../ray-cast-hit/classes/RayCastHit.md)

输出参数，命中信息会写入此对象

#### Returns

`boolean`

是否命中（true=命中，false=未命中）

#### Inherited from

[`Geometry`](../../geometry/classes/Geometry.md).[`rayCast`](../../geometry/classes/Geometry.md#raycast)

***

### rayCastLocal()

> **rayCastLocal**(`beginX`, `beginY`, `beginZ`, `endX`, `endY`, `endZ`, `hit`): `boolean`

Defined in: [shape/terrain-geometry.ts:240](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L240)

局部坐标系下的射线-地形相交检测。
核心逻辑：
1. 快速剔除：射线沿Y方向与地形高度范围无交集的直接返回false；
2. 线段裁剪：把射线参数区间裁剪到地形包围盒（X/Z 范围 + 高度范围）内，
   再由裁剪后的线段换算出需要遍历的网格区间（避免遍历整个网格，
   也修正了“两端点都在范围外但线段穿过地形”的漏检）；
3. 网格遍历：将网格单元拆分为两个三角形（对角线 v0-v2），逐三角形检测相交；
4. 结果筛选：记录最近命中，输出命中点、朝上的表面法线与参数比例。
说明：法线恒朝 +Y（高度场无悬垂），与其它几何体“外法线”的语义一致。

#### Parameters

##### beginX

`number`

射线起点X坐标（局部坐标系）

##### beginY

`number`

射线起点Y坐标（局部坐标系）

##### beginZ

`number`

射线起点Z坐标（局部坐标系）

##### endX

`number`

射线终点X坐标（局部坐标系）

##### endY

`number`

射线终点Y坐标（局部坐标系）

##### endZ

`number`

射线终点Z坐标（局部坐标系）

##### hit

[`RayCastHit`](../../ray-cast-hit/classes/RayCastHit.md)

输出参数，存储射线检测结果

#### Returns

`boolean`

射线是否与地形相交（true：相交，false：未相交）

#### Overrides

[`Geometry`](../../geometry/classes/Geometry.md).[`rayCastLocal`](../../geometry/classes/Geometry.md#raycastlocal)

***

### sampleHeightLocal()

> **sampleHeightLocal**(`localX`, `localZ`): `number`

Defined in: [shape/terrain-geometry.ts:546](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L546)

采样地形表面高度（局部坐标系）。
等价于 sampleSurfaceLocal(localX, localZ, null)，仅返回高度。

#### Parameters

##### localX

`number`

地形局部坐标 X

##### localZ

`number`

地形局部坐标 Z

#### Returns

`number`

该位置的地形表面高度（局部 Y）

***

### sampleNormalLocal()

> **sampleNormalLocal**(`localX`, `localZ`, `out`): `Float64Array`

Defined in: [shape/terrain-geometry.ts:558](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L558)

采样地形表面法线（局部坐标系）。
地形不支持旋转，因此局部法线与世界法线一致；返回值恒为单位向量且朝 +Y。

#### Parameters

##### localX

`number`

地形局部坐标 X

##### localZ

`number`

地形局部坐标 Z

##### out

`Float64Array`

输出参数（长度至少 3）

#### Returns

`Float64Array`

归一化后的法线（即 out）

***

### sampleSurfaceLocal()

> **sampleSurfaceLocal**(`localX`, `localZ`, `outNormal?`): `number`

Defined in: [shape/terrain-geometry.ts:500](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L500)

采样地形表面（局部坐标系）。
核心逻辑：
1. 将局部坐标换算为网格浮点索引（越界按边界值收敛）；
2. 判断落在单元的哪个三角形内（对角线 v0-v2 剖分，与 rayCastLocal 完全一致）；
3. 按该三角形所在平面插值出高度；若传入 outNormal，同时输出该平面的单位法线（恒朝 +Y）。
说明：射线检测与物理接触采样共用本方法，保证两者描述的是同一个表面
（旧实现用双线性插值，与三角化射线表面在鞍点单元上最大可差半个高度差）。

#### Parameters

##### localX

`number`

地形局部坐标 X

##### localZ

`number`

地形局部坐标 Z

##### outNormal?

可选输出参数，接收单位法线（长度至少 3）

`Float64Array`\<`ArrayBufferLike`\> | `null`

#### Returns

`number`

该位置的地形表面高度（局部 Y）

***

### updateHeight()

> **updateHeight**(`x`, `z`, `height`): `void`

Defined in: [shape/terrain-geometry.ts:594](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L594)

更新地形指定网格顶点的高度。
核心逻辑：
1. 校验网格索引合法性与高度值的有限性，非法时抛出异常；
2. 写入高度数据；
3. 只置脏标记：minHeight/maxHeight 在下次读取时按需重算，碰撞包围盒在下一次物理步进时由
   World 统一刷新（见 boundsDirty），因此单点更新是 O(1)，批量改高度也不会退化成 O(N²)。

#### Parameters

##### x

`number`

X轴网格索引（0~xSegments）

##### z

`number`

Z轴网格索引（0~zSegments）

##### height

`number`

新高度值（必须为有限数值）

#### Returns

`void`

#### Throws

网格索引越界，或 height 不是有限数值

***

### updateMass()

> **updateMass**(): `void`

Defined in: [shape/terrain-geometry.ts:177](https://github.com/mrjordia/physics/blob/main/src/shape/terrain-geometry.ts#L177)

更新地形的物理质量属性。
地形作为静态几何体，体积和转动惯量系数均设为0，
无需参与物理模拟的质量计算。

#### Returns

`void`

#### Overrides

[`Geometry`](../../geometry/classes/Geometry.md).[`updateMass`](../../geometry/classes/Geometry.md#updatemass)
