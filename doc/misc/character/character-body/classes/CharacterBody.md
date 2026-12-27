[**@fubojiao/physics API文档**](../../../../README.md)

***

[@fubojiao/physics API文档](../../../../modules.md) / [misc/character/character-body](../README.md) / CharacterBody

# Class: CharacterBody

Defined in: [misc/character/character-body.ts:13](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L13)

## Constructors

### Constructor

> **new CharacterBody**(`options`): `CharacterBody`

Defined in: [misc/character/character-body.ts:22](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L22)

#### Parameters

##### options

[`ICharacterBodyOptions`](../../character-controller-config/interfaces/ICharacterBodyOptions.md)

#### Returns

`CharacterBody`

## Properties

### capsuleGeometry

> `readonly` **capsuleGeometry**: [`CapsuleGeometry`](../../../../shape/capsule-geometry/classes/CapsuleGeometry.md)

Defined in: [misc/character/character-body.ts:16](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L16)

***

### capsuleShape

> `readonly` **capsuleShape**: [`Shape`](../../../../shape/shape/classes/Shape.md)

Defined in: [misc/character/character-body.ts:17](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L17)

***

### rigidBody

> `readonly` **rigidBody**: [`RigidBody`](../../../../rigid-body/rigid-body/classes/RigidBody.md)

Defined in: [misc/character/character-body.ts:15](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L15)

***

### world

> `readonly` **world**: [`World`](../../../../world/classes/World.md)

Defined in: [misc/character/character-body.ts:14](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L14)

## Accessors

### disposed

#### Get Signature

> **get** **disposed**(): `boolean`

Defined in: [misc/character/character-body.ts:73](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L73)

##### Returns

`boolean`

## Methods

### dispose()

> **dispose**(): `void`

Defined in: [misc/character/character-body.ts:121](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L121)

#### Returns

`void`

***

### getOrientationTo()

> **getOrientationTo**(`orientation`): `void`

Defined in: [misc/character/character-body.ts:85](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L85)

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

Defined in: [misc/character/character-body.ts:77](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L77)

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

Defined in: [misc/character/character-body.ts:97](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L97)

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

### setDamping()

> **setDamping**(`damping`): `void`

Defined in: [misc/character/character-body.ts:105](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L105)

#### Parameters

##### damping

`number`

#### Returns

`void`

***

### setFriction()

> **setFriction**(`friction`): `void`

Defined in: [misc/character/character-body.ts:111](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L111)

#### Parameters

##### friction

`number`

#### Returns

`void`

***

### setLinearVelocity()

> **setLinearVelocity**(`velocity`): `void`

Defined in: [misc/character/character-body.ts:101](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L101)

#### Parameters

##### velocity

###### x

`number`

###### y

`number`

###### z

`number`

#### Returns

`void`

***

### setOrientation()

> **setOrientation**(`orientation`): `void`

Defined in: [misc/character/character-body.ts:93](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L93)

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

### setPosition()

> **setPosition**(`position`): `void`

Defined in: [misc/character/character-body.ts:81](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L81)

#### Parameters

##### position

###### x

`number`

###### y

`number`

###### z

`number`

#### Returns

`void`

***

### wakeUp()

> **wakeUp**(): `void`

Defined in: [misc/character/character-body.ts:117](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-body.ts#L117)

#### Returns

`void`
