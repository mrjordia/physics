[**wuli.js API文档**](../../../README.md)

***

[wuli.js API文档](../../../modules.md) / [rigid-body/rigid-body](../README.md) / IObject3D

# Interface: IObject3D

Defined in: [rigid-body/rigid-body.ts:23](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body.ts#L23)

3D 对象接口，用于和外部渲染引擎（如 Three.js,babylon.js...）进行数据交互

## Properties

### id?

> `optional` **id**: `string` \| `number`

Defined in: [rigid-body/rigid-body.ts:25](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body.ts#L25)

唯一标识，用于区分不同的3D对象

***

### position

> **position**: `object`

Defined in: [rigid-body/rigid-body.ts:27](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body.ts#L27)

世界空间位置

#### x

> **x**: `number`

#### y

> **y**: `number`

#### z

> **z**: `number`

***

### quaternion

> **quaternion**: `object`

Defined in: [rigid-body/rigid-body.ts:28](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body.ts#L28)

四元数表示的旋转

#### w

> **w**: `number`

#### x

> **x**: `number`

#### y

> **y**: `number`

#### z

> **z**: `number`

***

### userData

> **userData**: `any`

Defined in: [rigid-body/rigid-body.ts:24](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body.ts#L24)

自定义数据容器，用于关联刚体对象

***

### uuid?

> `optional` **uuid**: `string` \| `number`

Defined in: [rigid-body/rigid-body.ts:26](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body.ts#L26)

（备用）唯一标识，用于区分不同的3D对象
