[**wuli.js API文档**](../../../README.md)

***

[wuli.js API文档](../../../modules.md) / [rigid-body/rigid-body-config](../README.md) / IRigidBodyConfigOptions

# Interface: IRigidBodyConfigOptions

Defined in: [rigid-body/rigid-body-config.ts:11](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L11)

刚体配置项接口（初始化入参类型）。
用于定义创建RigidBodyConfig时的可选配置参数，所有字段均为可选，未传时使用默认值

## Properties

### angularDamping?

> `optional` **angularDamping**: `number`

Defined in: [rigid-body/rigid-body-config.ts:53](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L53)

角阻尼系数（角速度衰减率），取值范围 [0, 1]。
作用：模拟旋转阻力，使刚体角速度逐渐衰减。
0表示无阻尼，1表示瞬时停止旋转。
默认为0

***

### angularVelocity?

> `optional` **angularVelocity**: `object`

Defined in: [rigid-body/rigid-body-config.ts:28](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L28)

刚体初始角速度（rad/s）

#### x

> **x**: `number`

#### y

> **y**: `number`

#### z

> **z**: `number`

***

### autoSleep?

> `optional` **autoSleep**: `boolean`

Defined in: [rigid-body/rigid-body-config.ts:39](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L39)

是否启用自动休眠。
休眠逻辑：刚体速度低于阈值时进入休眠状态，停止物理计算以提升性能。
默认为true（启用）。

***

### linearDamping?

> `optional` **linearDamping**: `number`

Defined in: [rigid-body/rigid-body-config.ts:46](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L46)

线性阻尼系数（速度衰减率），取值范围 [0, 1]。
作用：模拟空气阻力、摩擦力等，使刚体线速度逐渐衰减。
0表示无阻尼（速度不衰减），1表示瞬时停止。
默认为0。

***

### linearVelocity?

> `optional` **linearVelocity**: `object`

Defined in: [rigid-body/rigid-body-config.ts:24](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L24)

刚体初始线速度（m/s）

#### x

> **x**: `number`

#### y

> **y**: `number`

#### z

> **z**: `number`

***

### name?

> `optional` **name**: `string`

Defined in: [rigid-body/rigid-body-config.ts:58](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L58)

刚体名称（用于调试/标识）
默认为空字符串

***

### object3DFilter()?

> `optional` **object3DFilter**: (`a`, `b`) => `boolean`

Defined in: [rigid-body/rigid-body-config.ts:74](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L74)

三维对象过滤器函数类型（可选）。
用于对两个 IObject3D 类型的三维对象进行条件过滤，返回布尔值表示过滤结果，默认值：
((a: IObject3D, b: IObject3D) => {
    if (a.id !== undefined && a.id !== null) {
        return a.id === b.id;
    } else {
        return a.uuid === b.uuid;
    }
});

#### Parameters

##### a

[`IObject3D`](../../rigid-body/interfaces/IObject3D.md)

第一个待比较的三维对象（基准对象）

##### b

[`IObject3D`](../../rigid-body/interfaces/IObject3D.md)

第二个待比较的三维对象（对比对象）

#### Returns

`boolean`

布尔值：true 表示符合过滤条件，false 表示不符合

***

### position?

> `optional` **position**: `object`

Defined in: [rigid-body/rigid-body-config.ts:15](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L15)

刚体初始位置（世界坐标系）

#### x

> **x**: `number`

#### y

> **y**: `number`

#### z

> **z**: `number`

***

### rotation?

> `optional` **rotation**: `object`

Defined in: [rigid-body/rigid-body-config.ts:20](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L20)

刚体初始旋转（四元数）。
注：内部会自动转换为3x3旋转矩阵存储

#### w

> **w**: `number`

#### x

> **x**: `number`

#### y

> **y**: `number`

#### z

> **z**: `number`

***

### type?

> `optional` **type**: [`RIGID_BODY_TYPE`](../../../constant/enumerations/RIGID_BODY_TYPE.md)

Defined in: [rigid-body/rigid-body-config.ts:33](https://github.com/mrjordia/wuli.js/blob/69b3b0e8056aa961dc6c34dd5b2b8963eb220a40/src/rigid-body/rigid-body-config.ts#L33)

刚体类型（静态/动态/运动学）。
默认为动态刚体（RIGID_BODY_TYPE.DYNAMIC）
