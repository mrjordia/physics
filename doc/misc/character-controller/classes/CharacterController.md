[**wuli.js API文档**](../../../README.md)

***

[wuli.js API文档](../../../modules.md) / [misc/character-controller](../README.md) / CharacterController

# Class: CharacterController

Defined in: misc/character-controller.ts:52

未完成

## Constructors

### Constructor

> **new CharacterController**(`ops`): `CharacterController`

Defined in: misc/character-controller.ts:84

#### Parameters

##### ops

[`ICharacterControllerOptions`](../interfaces/ICharacterControllerOptions.md)

#### Returns

`CharacterController`

## Properties

### id

> `readonly` **id**: `number`

Defined in: misc/character-controller.ts:81

***

### count

> `static` **count**: `number` = `0`

Defined in: misc/character-controller.ts:82

## Accessors

### rigidBody

#### Get Signature

> **get** **rigidBody**(): [`RigidBody`](../../../rigid-body/rigid-body/classes/RigidBody.md)

Defined in: misc/character-controller.ts:118

##### Returns

[`RigidBody`](../../../rigid-body/rigid-body/classes/RigidBody.md)

## Methods

### dispose()

> **dispose**(): `void`

Defined in: misc/character-controller.ts:332

#### Returns

`void`

***

### getTargetPosition()

> **getTargetPosition**(`out`): `object`

Defined in: misc/character-controller.ts:122

#### Parameters

##### out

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

> **jump**(`jumpForce?`): `void`

Defined in: misc/character-controller.ts:216

#### Parameters

##### jumpForce?

`number`

#### Returns

`void`

***

### lerp()

> **lerp**(`a`, `b`, `t`): `void`

Defined in: misc/character-controller.ts:281

#### Parameters

##### a

`Float64Array`

##### b

`Float64Array`

##### t

`number`

#### Returns

`void`

***

### move()

> **move**(`power`, `direction`): `void`

Defined in: misc/character-controller.ts:180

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

### update()

> **update**(): `void`

Defined in: misc/character-controller.ts:287

#### Returns

`void`
