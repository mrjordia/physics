[**@fubojiao/physics API文档**](../../../../README.md)

***

[@fubojiao/physics API文档](../../../../modules.md) / [misc/character/character-controller](../README.md) / CharacterController

# Class: CharacterController

Defined in: [misc/character/character-controller.ts:34](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L34)

## Constructors

### Constructor

> **new CharacterController**(`options`): `CharacterController`

Defined in: [misc/character/character-controller.ts:64](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L64)

#### Parameters

##### options

[`ICharacterControllerOptions`](../../character-controller-config/interfaces/ICharacterControllerOptions.md)

#### Returns

`CharacterController`

## Properties

### id

> `readonly` **id**: `number`

Defined in: [misc/character/character-controller.ts:36](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L36)

***

### count

> `static` **count**: `number` = `0`

Defined in: [misc/character/character-controller.ts:35](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L35)

## Accessors

### body

#### Get Signature

> **get** **body**(): [`CharacterBody`](../../character-body/classes/CharacterBody.md)

Defined in: [misc/character/character-controller.ts:103](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L103)

##### Returns

[`CharacterBody`](../../character-body/classes/CharacterBody.md)

***

### disposed

#### Get Signature

> **get** **disposed**(): `boolean`

Defined in: [misc/character/character-controller.ts:131](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L131)

##### Returns

`boolean`

***

### grounded

#### Get Signature

> **get** **grounded**(): `boolean`

Defined in: [misc/character/character-controller.ts:107](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L107)

##### Returns

`boolean`

***

### groundedContactCount

#### Get Signature

> **get** **groundedContactCount**(): `number`

Defined in: [misc/character/character-controller.ts:111](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L111)

##### Returns

`number`

***

### isStopping

#### Get Signature

> **get** **isStopping**(): `boolean`

Defined in: [misc/character/character-controller.ts:127](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L127)

##### Returns

`boolean`

***

### jumpState

#### Get Signature

> **get** **jumpState**(): [`CHARACTER_JUMP_STATE`](../../character-controller-config/enumerations/CHARACTER_JUMP_STATE.md)

Defined in: [misc/character/character-controller.ts:119](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L119)

##### Returns

[`CHARACTER_JUMP_STATE`](../../character-controller-config/enumerations/CHARACTER_JUMP_STATE.md)

***

### locomotionState

#### Get Signature

> **get** **locomotionState**(): [`CHARACTER_LOCOMOTION_STATE`](../../character-controller-config/enumerations/CHARACTER_LOCOMOTION_STATE.md)

Defined in: [misc/character/character-controller.ts:115](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L115)

##### Returns

[`CHARACTER_LOCOMOTION_STATE`](../../character-controller-config/enumerations/CHARACTER_LOCOMOTION_STATE.md)

***

### movePower

#### Get Signature

> **get** **movePower**(): `number`

Defined in: [misc/character/character-controller.ts:123](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L123)

##### Returns

`number`

***

### rigidBody

#### Get Signature

> **get** **rigidBody**(): [`RigidBody`](../../../../rigid-body/rigid-body/classes/RigidBody.md)

Defined in: [misc/character/character-controller.ts:99](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L99)

##### Returns

[`RigidBody`](../../../../rigid-body/rigid-body/classes/RigidBody.md)

## Methods

### addListener()

> **addListener**(`listener`): () => `void`

Defined in: [misc/character/character-controller.ts:135](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L135)

#### Parameters

##### listener

[`ICharacterControllerListener`](../../character-controller-config/interfaces/ICharacterControllerListener.md)

#### Returns

> (): `void`

##### Returns

`void`

***

### dispose()

> **dispose**(): `void`

Defined in: [misc/character/character-controller.ts:349](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L349)

#### Returns

`void`

***

### getGroundNormalTo()

> **getGroundNormalTo**(`normal`): `object`

Defined in: [misc/character/character-controller.ts:174](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L174)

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

### getOrientationTo()

> **getOrientationTo**(`orientation`): `void`

Defined in: [misc/character/character-controller.ts:170](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L170)

#### Parameters

##### orientation

###### w

`number`

###### x

`number`

###### y

`number`

###### z

`number`

#### Returns

`void`

***

### getPositionTo()

> **getPositionTo**(`position`): `object`

Defined in: [misc/character/character-controller.ts:162](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L162)

#### Parameters

##### position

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

### getVelocityTo()

> **getVelocityTo**(`velocity`): `object`

Defined in: [misc/character/character-controller.ts:166](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L166)

#### Parameters

##### velocity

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

### jump()

> **jump**(`jumpForce?`): `boolean`

Defined in: [misc/character/character-controller.ts:221](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L221)

#### Parameters

##### jumpForce?

`number`

#### Returns

`boolean`

***

### move()

> **move**(`power`, `direction`): `void`

Defined in: [misc/character/character-controller.ts:182](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L182)

#### Parameters

##### power

`number`

##### direction

###### x

`number`

###### y

`number`

###### z

`number`

#### Returns

`void`

***

### removeListener()

> **removeListener**(`listener`): `void`

Defined in: [misc/character/character-controller.ts:143](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L143)

#### Parameters

##### listener

[`ICharacterControllerListener`](../../character-controller-config/interfaces/ICharacterControllerListener.md)

#### Returns

`void`

***

### setTransformTarget()

> **setTransformTarget**(`target`): `void`

Defined in: [misc/character/character-controller.ts:150](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L150)

#### Parameters

##### target

[`ICharacterTransformTarget`](../../character-controller-config/interfaces/ICharacterTransformTarget.md) | `null`

#### Returns

`void`

***

### stop()

> **stop**(): `void`

Defined in: [misc/character/character-controller.ts:217](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L217)

#### Returns

`void`

***

### syncTransformTarget()

> **syncTransformTarget**(): `void`

Defined in: [misc/character/character-controller.ts:156](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L156)

#### Returns

`void`

***

### teleport()

> **teleport**(`position`, `orientation?`): `void`

Defined in: [misc/character/character-controller.ts:240](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L240)

#### Parameters

##### position

###### x

`number`

###### y

`number`

###### z

`number`

##### orientation?

###### w

`number`

###### x

`number`

###### y

`number`

###### z

`number`

#### Returns

`void`

***

### update()

> **update**(`dt?`): `void`

Defined in: [misc/character/character-controller.ts:285](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller.ts#L285)

#### Parameters

##### dt?

`number`

#### Returns

`void`
