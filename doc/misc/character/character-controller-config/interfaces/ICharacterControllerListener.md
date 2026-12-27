[**@fubojiao/physics API文档**](../../../../README.md)

***

[@fubojiao/physics API文档](../../../../modules.md) / [misc/character/character-controller-config](../README.md) / ICharacterControllerListener

# Interface: ICharacterControllerListener

Defined in: [misc/character/character-controller-config.ts:44](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller-config.ts#L44)

## Methods

### onGroundChanged()?

> `optional` **onGroundChanged**(`event`): `void`

Defined in: [misc/character/character-controller-config.ts:45](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller-config.ts#L45)

#### Parameters

##### event

[`ICharacterGroundChangedEvent`](ICharacterGroundChangedEvent.md)

#### Returns

`void`

***

### onJump()?

> `optional` **onJump**(`event`): `void`

Defined in: [misc/character/character-controller-config.ts:47](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller-config.ts#L47)

#### Parameters

##### event

[`ICharacterJumpEvent`](ICharacterJumpEvent.md)

#### Returns

`void`

***

### onLand()?

> `optional` **onLand**(`event`): `void`

Defined in: [misc/character/character-controller-config.ts:48](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller-config.ts#L48)

#### Parameters

##### event

[`ICharacterLandEvent`](ICharacterLandEvent.md)

#### Returns

`void`

***

### onLocomotionChanged()?

> `optional` **onLocomotionChanged**(`event`): `void`

Defined in: [misc/character/character-controller-config.ts:46](https://github.com/mrjordia/physics/blob/main/src/misc/character/character-controller-config.ts#L46)

#### Parameters

##### event

[`ICharacterLocomotionChangedEvent`](ICharacterLocomotionChangedEvent.md)

#### Returns

`void`
