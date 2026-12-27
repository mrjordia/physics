[**@fubojiao/physics API文档**](../../../../README.md)

***

[@fubojiao/physics API文档](../../../../modules.md) / [misc/character/character-ground-sensor](../README.md) / CharacterGroundSensor

# Class: CharacterGroundSensor

Defined in: [misc/character/character-ground-sensor.ts:7](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L7)

碰撞接触回调抽象类。
物理引擎中碰撞接触事件的核心回调接口，定义了碰撞生命周期的四个关键阶段，
需由业务层实现具体逻辑（如碰撞音效、伤害计算、触发机关等）；
所有方法均为抽象方法，必须全部实现后才能实例化。

## Extends

- [`ContactCallback`](../../../../common/contact-callback/classes/ContactCallback.md)

## Constructors

### Constructor

> **new CharacterGroundSensor**(`maxSlopeAngle`): `CharacterGroundSensor`

Defined in: [misc/character/character-ground-sensor.ts:15](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L15)

#### Parameters

##### maxSlopeAngle

`number`

#### Returns

`CharacterGroundSensor`

#### Overrides

[`ContactCallback`](../../../../common/contact-callback/classes/ContactCallback.md).[`constructor`](../../../../common/contact-callback/classes/ContactCallback.md#constructor)

## Accessors

### contactCount

#### Get Signature

> **get** **contactCount**(): `number`

Defined in: [misc/character/character-ground-sensor.ts:24](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L24)

##### Returns

`number`

***

### disposed

#### Get Signature

> **get** **disposed**(): `boolean`

Defined in: [misc/character/character-ground-sensor.ts:32](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L32)

##### Returns

`boolean`

***

### grounded

#### Get Signature

> **get** **grounded**(): `boolean`

Defined in: [misc/character/character-ground-sensor.ts:20](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L20)

##### Returns

`boolean`

***

### impactSpeed

#### Get Signature

> **get** **impactSpeed**(): `number`

Defined in: [misc/character/character-ground-sensor.ts:28](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L28)

##### Returns

`number`

## Methods

### attach()

> **attach**(`shape`, `rigidBody`): `void`

Defined in: [misc/character/character-ground-sensor.ts:36](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L36)

#### Parameters

##### shape

[`Shape`](../../../../shape/shape/classes/Shape.md)

##### rigidBody

[`RigidBody`](../../../../rigid-body/rigid-body/classes/RigidBody.md)

#### Returns

`void`

***

### beginContact()

> **beginContact**(`contact`): `void`

Defined in: [misc/character/character-ground-sensor.ts:44](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L44)

碰撞开始回调。
当两个碰撞体**首次产生接触**时触发，仅执行一次；
典型用途：播放碰撞音效、记录碰撞开始时间、触发一次性机关。

#### Parameters

##### contact

[`Contact`](../../../../constraint/contact/contact/classes/Contact.md)

#### Returns

`void`

#### Overrides

[`ContactCallback`](../../../../common/contact-callback/classes/ContactCallback.md).[`beginContact`](../../../../common/contact-callback/classes/ContactCallback.md#begincontact)

***

### clear()

> **clear**(): `void`

Defined in: [misc/character/character-ground-sensor.ts:82](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L82)

#### Returns

`void`

***

### consumeImpactSpeed()

> **consumeImpactSpeed**(): `number`

Defined in: [misc/character/character-ground-sensor.ts:72](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L72)

#### Returns

`number`

***

### dispose()

> **dispose**(): `void`

Defined in: [misc/character/character-ground-sensor.ts:87](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L87)

#### Returns

`void`

***

### endContact()

> **endContact**(`contact`): `void`

Defined in: [misc/character/character-ground-sensor.ts:55](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L55)

碰撞结束回调。
当两个碰撞体**完全分离**时触发，仅执行一次；
典型用途：停止碰撞音效、重置碰撞状态、清理接触相关的临时数据。

#### Parameters

##### contact

[`Contact`](../../../../constraint/contact/contact/classes/Contact.md)

#### Returns

`void`

#### Overrides

[`ContactCallback`](../../../../common/contact-callback/classes/ContactCallback.md).[`endContact`](../../../../common/contact-callback/classes/ContactCallback.md#endcontact)

***

### getGroundNormalTo()

> **getGroundNormalTo**(`normal`): `object`

Defined in: [misc/character/character-ground-sensor.ts:59](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L59)

#### Parameters

##### normal

###### x

`number`

###### y

`number`

###### z

`number`

#### Returns

`object`

##### x

> **x**: `number`

##### y

> **y**: `number`

##### z

> **z**: `number`

***

### postSolve()

> **postSolve**(`contact`): `void`

Defined in: [misc/character/character-ground-sensor.ts:52](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L52)

碰撞后求解回调。
在物理引擎**求解碰撞约束后**触发（每帧执行）；
典型用途：获取碰撞冲量、计算碰撞能量损失、更新持续接触的状态。

#### Parameters

##### contact

[`Contact`](../../../../constraint/contact/contact/classes/Contact.md)

#### Returns

`void`

#### Overrides

[`ContactCallback`](../../../../common/contact-callback/classes/ContactCallback.md).[`postSolve`](../../../../common/contact-callback/classes/ContactCallback.md#postsolve)

***

### preSolve()

> **preSolve**(`contact`): `void`

Defined in: [misc/character/character-ground-sensor.ts:48](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L48)

碰撞预求解回调。
在物理引擎**求解碰撞约束前**触发（每帧执行）；
典型用途：动态修改摩擦/恢复系数、禁用当前碰撞约束、自定义接触响应规则。

#### Parameters

##### contact

[`Contact`](../../../../constraint/contact/contact/classes/Contact.md)

#### Returns

`void`

#### Overrides

[`ContactCallback`](../../../../common/contact-callback/classes/ContactCallback.md).[`preSolve`](../../../../common/contact-callback/classes/ContactCallback.md#presolve)

***

### resetImpactSpeed()

> **resetImpactSpeed**(): `void`

Defined in: [misc/character/character-ground-sensor.ts:78](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-ground-sensor.ts#L78)

#### Returns

`void`
