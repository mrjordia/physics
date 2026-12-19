[**@fubojiao/physics API文档**](../../../../README.md)

***

[@fubojiao/physics API文档](../../../../modules.md) / [misc/character/character-body](../README.md) / CharacterBody

# Class: CharacterBody

Defined in: misc/character/character-body.ts:13

## Constructors

### Constructor

> **new CharacterBody**(`options`): `CharacterBody`

Defined in: misc/character/character-body.ts:22

#### Parameters

##### options

[`ICharacterBodyOptions`](../../character-controller-config/interfaces/ICharacterBodyOptions.md)

#### Returns

`CharacterBody`

## Properties

### capsuleGeometry

> `readonly` **capsuleGeometry**: [`CapsuleGeometry`](../../../../shape/capsule-geometry/classes/CapsuleGeometry.md)

Defined in: misc/character/character-body.ts:16

***

### capsuleShape

> `readonly` **capsuleShape**: [`Shape`](../../../../shape/shape/classes/Shape.md)

Defined in: misc/character/character-body.ts:17

***

### rigidBody

> `readonly` **rigidBody**: [`RigidBody`](../../../../rigid-body/rigid-body/classes/RigidBody.md)

Defined in: misc/character/character-body.ts:15

***

### world

> `readonly` **world**: [`World`](../../../../world/classes/World.md)

Defined in: misc/character/character-body.ts:14

## Accessors

### disposed

#### Get Signature

> **get** **disposed**(): `boolean`

Defined in: misc/character/character-body.ts:73

##### Returns

`boolean`

## Methods

### dispose()

> **dispose**(): `void`

Defined in: misc/character/character-body.ts:121

#### Returns

`void`

***

### getOrientationTo()

> **getOrientationTo**(`orientation`): `void`

Defined in: misc/character/character-body.ts:85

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

Defined in: misc/character/character-body.ts:77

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

Defined in: misc/character/character-body.ts:97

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

Defined in: misc/character/character-body.ts:105

#### Parameters

##### damping

`number`

#### Returns

`void`

***

### setFriction()

> **setFriction**(`friction`): `void`

Defined in: misc/character/character-body.ts:111

#### Parameters

##### friction

`number`

#### Returns

`void`

***

### setLinearVelocity()

> **setLinearVelocity**(`velocity`): `void`

Defined in: misc/character/character-body.ts:101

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

Defined in: misc/character/character-body.ts:93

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

Defined in: misc/character/character-body.ts:81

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

Defined in: misc/character/character-body.ts:117

#### Returns

`void`
