import ContactCallback from "../../common/contact-callback";
import { CONSTANT } from "../../constant";
import type { World } from "../../world";

enum CHARACTER_LOCOMOTION_STATE {
    IDLE = 6000,
    WALK = 6001,
    RUN = 6002,
}

enum CHARACTER_JUMP_STATE {
    NONE = 6100,
    PREPARING = 6101,
    AIRBORNE = 6102,
}

interface ICharacterTransformTarget {
    position: { x: number, y: number, z: number };
    quaternion: { x: number, y: number, z: number, w: number };
}

interface ICharacterGroundChangedEvent {
    grounded: boolean;
    normal: { x: number, y: number, z: number };
    impactSpeed: number;
}

interface ICharacterLocomotionChangedEvent {
    previous: CHARACTER_LOCOMOTION_STATE;
    current: CHARACTER_LOCOMOTION_STATE;
    power: number;
}

interface ICharacterJumpEvent {
    jumpSpeed: number;
    horizontalRetain: number;
}

interface ICharacterLandEvent {
    impactSpeed: number;
    normal: { x: number, y: number, z: number };
}

interface ICharacterControllerListener {
    onGroundChanged?(event: ICharacterGroundChangedEvent): void;
    onLocomotionChanged?(event: ICharacterLocomotionChangedEvent): void;
    onJump?(event: ICharacterJumpEvent): void;
    onLand?(event: ICharacterLandEvent): void;
}

interface ICharacterControllerOptions {
    physicsWorld: World;
    characterPosition?: { x: number, y: number, z: number };
    characterOrientation?: { x: number, y: number, z: number, w: number };
    capsuleRadius?: number;
    capsuleHalfHeight?: number;
    mass?: number;
    friction?: number;
    restitution?: number;
    collisionGroup?: number;
    collisionMask?: number;
    autoSleep?: boolean;
    moveSpeed?: number;
    rotateSpeed?: number;
    powerThreshold?: number;
    stopThreshold?: number;
    velocityStopFactor?: number;
    jumpForce?: number;
    jumpDelay?: number;
    linearDampingMoving?: number;
    linearDampingStopping?: number;
    linearDampingJumping?: number;
    angularDamping?: number;
    jumpHorizontalSpeedRetain?: number;
    maxSlopeAngle?: number;
    groundedGraceTime?: number;
    transformTarget?: ICharacterTransformTarget | null;
    listener?: ICharacterControllerListener | null;
    name?: string;
}

interface INormalizedCharacterControllerOptions {
    physicsWorld: World;
    characterPosition: { x: number, y: number, z: number };
    characterOrientation: { x: number, y: number, z: number, w: number };
    capsuleRadius: number;
    capsuleHalfHeight: number;
    mass: number;
    friction: number;
    restitution: number;
    collisionGroup: number;
    collisionMask: number;
    autoSleep: boolean;
    moveSpeed: number;
    rotateSpeed: number;
    powerThreshold: number;
    stopThreshold: number;
    velocityStopFactor: number;
    jumpForce: number;
    jumpDelay: number;
    linearDampingMoving: number;
    linearDampingStopping: number;
    linearDampingJumping: number;
    angularDamping: number;
    jumpHorizontalSpeedRetain: number;
    maxSlopeAngle: number;
    groundedGraceTime: number;
    transformTarget: ICharacterTransformTarget | null;
    name: string;
}

interface ICharacterBodyOptions {
    world: World;
    position?: { x: number, y: number, z: number };
    orientation?: { x: number, y: number, z: number, w: number };
    capsuleRadius: number;
    capsuleHalfHeight: number;
    mass: number;
    friction?: number;
    restitution?: number;
    collisionGroup?: number;
    collisionMask?: number;
    linearDamping?: number;
    angularDamping?: number;
    autoSleep?: boolean;
    name?: string;
    contactCallback?: ContactCallback | null;
}

function readNumber(
    value: number | undefined,
    fallback: number,
    name: string,
    min?: number,
    max?: number
): number {
    const result = value === undefined ? fallback : value;
    if (!Number.isFinite(result)) {
        throw new RangeError(`character: ${name} must be a finite number.`);
    }
    if (min !== undefined && result < min) {
        throw new RangeError(`character: ${name} must be >= ${min}.`);
    }
    if (max !== undefined && result > max) {
        throw new RangeError(`character: ${name} must be <= ${max}.`);
    }
    return result;
}

function readPositiveNumber(value: number | undefined, fallback: number, name: string): number {
    const result = value === undefined ? fallback : value;
    if (!Number.isFinite(result) || result <= 0) {
        throw new RangeError(`character: ${name} must be a finite number greater than 0.`);
    }
    return result;
}

function readInteger(value: number | undefined, fallback: number, name: string): number {
    const result = value === undefined ? fallback : value;
    if (!Number.isInteger(result) || result < 0) {
        throw new RangeError(`character: ${name} must be a non-negative integer.`);
    }
    return result;
}

function readVector3(
    value: { x: number, y: number, z: number } | undefined,
    fallback: { x: number, y: number, z: number },
    name: string
): { x: number, y: number, z: number } {
    if (!value) {
        return { x: fallback.x, y: fallback.y, z: fallback.z };
    }
    const x = readNumber(value.x, fallback.x, `${name}.x`);
    const y = readNumber(value.y, fallback.y, `${name}.y`);
    const z = readNumber(value.z, fallback.z, `${name}.z`);
    return { x, y, z };
}

function readQuaternion(
    value: { x: number, y: number, z: number, w: number } | undefined,
    fallback: { x: number, y: number, z: number, w: number },
    name: string
): { x: number, y: number, z: number, w: number } {
    if (!value) {
        return { x: fallback.x, y: fallback.y, z: fallback.z, w: fallback.w };
    }
    const x = readNumber(value.x, fallback.x, `${name}.x`);
    const y = readNumber(value.y, fallback.y, `${name}.y`);
    const z = readNumber(value.z, fallback.z, `${name}.z`);
    const w = readNumber(value.w, fallback.w, `${name}.w`);
    return { x, y, z, w };
}

function normalizeCharacterControllerOptions(options: ICharacterControllerOptions): INormalizedCharacterControllerOptions {
    if (!options || !options.physicsWorld) {
        throw new Error("character: physicsWorld is required.");
    }

    return {
        physicsWorld: options.physicsWorld,
        characterPosition: readVector3(options.characterPosition, { x: 0, y: 0, z: 0 }, "characterPosition"),
        characterOrientation: readQuaternion(
            options.characterOrientation,
            { x: 0, y: 0, z: 0, w: 1 },
            "characterOrientation"
        ),
        capsuleRadius: readPositiveNumber(options.capsuleRadius, 0.4, "capsuleRadius"),
        capsuleHalfHeight: readNumber(options.capsuleHalfHeight, 0.5, "capsuleHalfHeight", 0),
        mass: readPositiveNumber(options.mass, 80, "mass"),
        friction: readNumber(options.friction, 0.9, "friction", 0, 1),
        restitution: readNumber(options.restitution, 0, "restitution", 0, 1),
        collisionGroup: readInteger(
            options.collisionGroup,
            CONSTANT.SETTING_DEFAULT_COLLISION_GROUP,
            "collisionGroup"
        ),
        collisionMask: readInteger(
            options.collisionMask,
            CONSTANT.SETTING_DEFAULT_COLLISION_MASK,
            "collisionMask"
        ),
        autoSleep: options.autoSleep === undefined ? false : options.autoSleep,
        moveSpeed: readNumber(options.moveSpeed, 4, "moveSpeed", 0),
        rotateSpeed: readNumber(options.rotateSpeed, 0.2, "rotateSpeed", 0, 1),
        powerThreshold: readNumber(options.powerThreshold, 0.5, "powerThreshold", 0, 1),
        stopThreshold: readNumber(options.stopThreshold, 0.1, "stopThreshold", 0, 1),
        velocityStopFactor: readNumber(options.velocityStopFactor, 0.7, "velocityStopFactor", 0, 1),
        jumpForce: readNumber(options.jumpForce, 2, "jumpForce", 0),
        jumpDelay: readNumber(options.jumpDelay, 0, "jumpDelay", 0),
        linearDampingMoving: readNumber(options.linearDampingMoving, 0.5, "linearDampingMoving", 0),
        linearDampingStopping: readNumber(options.linearDampingStopping, 0.95, "linearDampingStopping", 0),
        linearDampingJumping: readNumber(options.linearDampingJumping, 0.05, "linearDampingJumping", 0),
        angularDamping: readNumber(options.angularDamping, 1, "angularDamping", 0),
        jumpHorizontalSpeedRetain: readNumber(
            options.jumpHorizontalSpeedRetain,
            1,
            "jumpHorizontalSpeedRetain",
            0
        ),
        maxSlopeAngle: readNumber(options.maxSlopeAngle, 45, "maxSlopeAngle", 0, 90),
        groundedGraceTime: readNumber(options.groundedGraceTime, 0.2, "groundedGraceTime", 0, 1),
        transformTarget: options.transformTarget ?? null,
        name: options.name ?? "",
    };
}

export type {
    ICharacterTransformTarget,
    ICharacterGroundChangedEvent,
    ICharacterLocomotionChangedEvent,
    ICharacterJumpEvent,
    ICharacterLandEvent,
    ICharacterControllerListener,
    ICharacterControllerOptions,
    INormalizedCharacterControllerOptions,
    ICharacterBodyOptions,
};
export {
    CHARACTER_LOCOMOTION_STATE,
    CHARACTER_JUMP_STATE,
    readNumber,
    readPositiveNumber,
    readInteger,
    normalizeCharacterControllerOptions,
};
