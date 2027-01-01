[**@fubojiao/physics API文档**](../../../README.md)

***

[@fubojiao/physics API文档](../../../modules.md) / [shape/shape](../README.md) / Shape

# Class: Shape

Defined in: [shape/shape.ts:19](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L19)

物理形状核心类。
物理引擎中碰撞形状的核心封装，关联几何体、变换、物理属性（摩擦/恢复系数/密度），
是刚体的碰撞单元，负责碰撞检测、AABB计算、宽相位代理管理等核心功能。
每个Shape绑定到一个RigidBody，可通过链表组织多个Shape到同一个刚体上。

## Constructors

### Constructor

> **new Shape**(`config`): `Shape`

Defined in: [shape/shape.ts:61](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L61)

构造函数。
初始化形状的本地变换、物理属性、几何体、碰撞过滤规则，
将配置中的位置/旋转组合为本地变换，并初始化历史/当前变换为本地变换。

#### Parameters

##### config

[`ShapeConfig`](../../shape-config/classes/ShapeConfig.md)

形状配置项

#### Returns

`Shape`

## Properties

### aabb

> **aabb**: [`Aabb`](../../../common/aabb/classes/Aabb.md)

Defined in: [shape/shape.ts:41](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L41)

形状的AABB包围盒（用于宽相位检测）

***

### collisionGroup

> **collisionGroup**: `number`

Defined in: [shape/shape.ts:35](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L35)

碰撞组（用于碰撞过滤，仅与匹配的collisionMask碰撞）

***

### collisionMask

> **collisionMask**: `number`

Defined in: [shape/shape.ts:37](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L37)

碰撞掩码（用于碰撞过滤，标识可碰撞的组）

***

### contactCallback

> **contactCallback**: [`Nullable`](../../../common/nullable/type-aliases/Nullable.md)\<[`ContactCallback`](../../../common/contact-callback/classes/ContactCallback.md)\>

Defined in: [shape/shape.ts:39](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L39)

接触回调（碰撞开始/持续/结束时触发的自定义逻辑）

***

### displacement

> **displacement**: [`Vec3`](../../../common/vec3/classes/Vec3.md)

Defined in: [shape/shape.ts:51](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L51)

位移向量（当前帧相对于上一帧的位移，用于宽相位代理移动）

***

### friction

> **friction**: `number`

Defined in: [shape/shape.ts:31](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L31)

摩擦系数（0=无摩擦，1=最大静摩擦）

***

### geometry

> **geometry**: [`Geometry`](../../geometry/classes/Geometry.md)

Defined in: [shape/shape.ts:33](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L33)

形状关联的几何体（如球体/盒型/胶囊体等）

***

### id

> **id**: `number` = `-1`

Defined in: [shape/shape.ts:21](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L21)

形状唯一标识ID（-1表示未初始化）

***

### localTransform

> **localTransform**: [`Transform`](../../../common/transform/classes/Transform.md)

Defined in: [shape/shape.ts:23](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L23)

形状相对于刚体的本地变换（位置+旋转）

***

### next

> **next**: [`Nullable`](../../../common/nullable/type-aliases/Nullable.md)\<`Shape`\>

Defined in: [shape/shape.ts:49](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L49)

形状链表后继节点（刚体的形状链表）

***

### prev

> **prev**: [`Nullable`](../../../common/nullable/type-aliases/Nullable.md)\<`Shape`\>

Defined in: [shape/shape.ts:47](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L47)

形状链表前驱节点（刚体的形状链表）

***

### proxy

> **proxy**: [`Nullable`](../../../common/nullable/type-aliases/Nullable.md)\<[`PhysicsProxy`](../../../broad-phase/physics-proxy/classes/PhysicsProxy.md)\>

Defined in: [shape/shape.ts:43](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L43)

宽相位代理（关联到BroadPhase的碰撞代理）

***

### ptransform

> **ptransform**: [`Transform`](../../../common/transform/classes/Transform.md)

Defined in: [shape/shape.ts:25](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L25)

上一帧的世界变换（用于插值/碰撞检测的历史状态）

***

### restitution

> **restitution**: `number`

Defined in: [shape/shape.ts:29](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L29)

恢复系数（弹性，0=完全非弹性碰撞，1=完全弹性碰撞）

***

### rigidBody

> **rigidBody**: [`Nullable`](../../../common/nullable/type-aliases/Nullable.md)\<[`RigidBody`](../../../rigid-body/rigid-body/classes/RigidBody.md)\>

Defined in: [shape/shape.ts:45](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L45)

绑定的刚体（Shape必须归属到一个RigidBody）

***

### transform

> **transform**: [`Transform`](../../../common/transform/classes/Transform.md)

Defined in: [shape/shape.ts:27](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L27)

当前帧的世界变换（本地变换 × 刚体世界变换）

## Accessors

### density

#### Get Signature

> **get** **density**(): `number`

Defined in: [shape/shape.ts:160](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L160)

获取形状密度。
密度是计算刚体质量的核心参数，不同形状的密度结合体积可得到质量。

##### Returns

`number`

密度值（kg/m³），若私有变量为null则返回默认值1

#### Set Signature

> **set** **density**(`density`): `void`

Defined in: [shape/shape.ts:175](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L175)

设置形状密度。
修改密度后会触发以下连锁更新：
1. 更新私有密度变量；
2. 重新计算刚体的质量数据（updateMass）；
3. 遍历刚体所有形状，更新其历史/当前世界变换；
4. 重新计算形状的AABB（合并历史/当前变换的AABB）；
5. 若存在宽相位代理，更新代理位置并通知宽相位。
该方法逻辑与setLocalTransform高度复用，确保密度修改后刚体物理状态同步。

##### Parameters

###### density

`number`

新的密度值（kg/m³）

##### Returns

`void`

## Methods

### refreshAabb()

> **refreshAabb**(): `void`

Defined in: [shape/shape.ts:248](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L248)

强制刷新形状的 AABB 并通知宽相位更新代理。
用于几何体数据发生变化、但形状变换不变的情况（例如地形高度被修改）：
按当前变换重算 AABB（不与上一帧合并），位移置零后交给宽相位更新代理。

#### Returns

`void`

***

### setLocalTransform()

> **setLocalTransform**(`transform`): `void`

Defined in: [shape/shape.ts:84](https://github.com/mrjordia/physics/blob/main/src/shape/shape.ts#L84)

设置形状的本地变换（相对于刚体）。
修改形状相对于刚体的本地变换，并触发以下连锁更新：
1. 重新计算刚体的质量数据（updateMass）；
2. 遍历刚体所有形状，更新其历史/当前世界变换（本地变换 × 刚体变换）；
3. 重新计算形状的AABB（合并历史/当前变换的AABB，防止穿模）；
4. 若存在宽相位代理，更新代理的位置并通知宽相位。
该方法会遍历刚体所有形状，而非仅当前形状，确保刚体形状整体同步。

#### Parameters

##### transform

[`Transform`](../../../common/transform/classes/Transform.md)

新的本地变换

#### Returns

`void`
