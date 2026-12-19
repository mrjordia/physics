import RigidBody from "../../rigid-body/rigid-body";
import Quat from "../../common/quat";
import { CharacterBody } from "./character-body";
import { CharacterGroundSensor } from "./character-ground-sensor";
import {
    CHARACTER_JUMP_STATE,
    CHARACTER_LOCOMOTION_STATE,
    normalizeCharacterControllerOptions,
} from "./character-controller-config";
import type {
    ICharacterControllerOptions,
    ICharacterControllerListener,
    ICharacterGroundChangedEvent,
    ICharacterJumpEvent,
    ICharacterLandEvent,
    ICharacterLocomotionChangedEvent,
    ICharacterTransformTarget,
    INormalizedCharacterControllerOptions,
} from "./character-controller-config";
import { normalizeQuaternionInto, setYawQuaternion, slerpQuaternion } from "./character-math";

const DIRECTION_EPSILON = 1e-8;
const STOP_VELOCITY_SNAP = 0.05;
const LAND_VELOCITY_EPSILON = 0.05;
const MAX_UPDATE_DELTA = 0.1;
const REFERENCE_UPDATE_RATE = 60;

type PendingEvent =
    | { type: "ground"; event: ICharacterGroundChangedEvent }
    | { type: "locomotion"; event: ICharacterLocomotionChangedEvent }
    | { type: "jump"; event: ICharacterJumpEvent }
    | { type: "land"; event: ICharacterLandEvent };

class CharacterController {
    public static count = 0;
    public readonly id: number;

    private _options: INormalizedCharacterControllerOptions;
    private _body: CharacterBody;
    private _groundSensor: CharacterGroundSensor;
    private _transformTarget: ICharacterTransformTarget | null;
    private _listeners: Array<ICharacterControllerListener> = [];
    private _pendingEvents: Array<PendingEvent> = [];
    private _disposed = false;

    private _movePower = 0;
    private _isStopping = true;
    private _targetVelocity = { x: 0, y: 0, z: 0 };
    private _locomotionState = CHARACTER_LOCOMOTION_STATE.IDLE;

    private _grounded = false;
    private _groundLostTime = 0;
    private _wasAirborne = false;
    private _jumpState = CHARACTER_JUMP_STATE.NONE;
    private _jumpDelayElapsed = 0;
    private _jumpSpeedRequested = 0;

    private _targetFacing = new Quat();
    private _tempFacing = new Quat();
    private _tempVelocity = { x: 0, y: 0, z: 0 };
    private _tempZero = { x: 0, y: 0, z: 0 };
    private _tempGroundNormal = { x: 0, y: 0, z: 0 };

    constructor(options: ICharacterControllerOptions) {
        this._options = normalizeCharacterControllerOptions(options);
        this.id = CharacterController.count++;

        this._groundSensor = new CharacterGroundSensor(this._options.maxSlopeAngle);
        this._body = new CharacterBody({
            world: this._options.physicsWorld,
            position: this._options.characterPosition,
            orientation: this._options.characterOrientation,
            capsuleRadius: this._options.capsuleRadius,
            capsuleHalfHeight: this._options.capsuleHalfHeight,
            mass: this._options.mass,
            friction: this._options.friction,
            restitution: this._options.restitution,
            collisionGroup: this._options.collisionGroup,
            collisionMask: this._options.collisionMask,
            linearDamping: this._options.linearDampingMoving,
            angularDamping: this._options.angularDamping,
            autoSleep: this._options.autoSleep,
            name: this._options.name || `${this.id}CharacterControllerRigidBody`,
            contactCallback: this._groundSensor,
        });
        this._groundSensor.attach(this._body.capsuleShape, this._body.rigidBody);

        this._body.getOrientationTo(this._targetFacing);
        this._transformTarget = this._options.transformTarget;

        if (options.listener) {
            this.addListener(options.listener);
        }
        this._body.setDamping(this._options.linearDampingStopping);
        this._body.setFriction(this._options.friction);
        this.syncTransformTarget();
    }

    public get rigidBody(): RigidBody {
        return this._body.rigidBody;
    }

    public get body(): CharacterBody {
        return this._body;
    }

    public get grounded(): boolean {
        return this._grounded;
    }

    public get groundedContactCount(): number {
        return this._groundSensor.contactCount;
    }

    public get locomotionState(): CHARACTER_LOCOMOTION_STATE {
        return this._locomotionState;
    }

    public get jumpState(): CHARACTER_JUMP_STATE {
        return this._jumpState;
    }

    public get movePower(): number {
        return this._movePower;
    }

    public get isStopping(): boolean {
        return this._isStopping;
    }

    public get disposed(): boolean {
        return this._disposed;
    }

    public addListener(listener: ICharacterControllerListener): () => void {
        if (!listener) return () => { };
        if (this._listeners.indexOf(listener) < 0) {
            this._listeners.push(listener);
        }
        return () => this.removeListener(listener);
    }

    public removeListener(listener: ICharacterControllerListener): void {
        const index = this._listeners.indexOf(listener);
        if (index >= 0) {
            this._listeners.splice(index, 1);
        }
    }

    public setTransformTarget(target: ICharacterTransformTarget | null): void {
        if (this._disposed) return;
        this._transformTarget = target;
        this.syncTransformTarget();
    }

    public syncTransformTarget(): void {
        if (this._disposed || !this._transformTarget) return;
        this._body.getPositionTo(this._transformTarget.position);
        this._body.getOrientationTo(this._transformTarget.quaternion);
    }

    public getPositionTo(position: { x: number, y: number, z: number }): { x: number, y: number, z: number } {
        return this._body.getPositionTo(position);
    }

    public getVelocityTo(velocity: { x: number, y: number, z: number }): { x: number, y: number, z: number } {
        return this._body.getVelocityTo(velocity);
    }

    public getOrientationTo(orientation: { x: number, y: number, z: number, w: number }): void {
        this._body.getOrientationTo(orientation);
    }

    public getGroundNormalTo(normal: { x: number, y: number, z: number }): { x: number, y: number, z: number } {
        if (!this._grounded) {
            normal.x = 0; normal.y = 0; normal.z = 0;
            return normal;
        }
        return this._groundSensor.getGroundNormalTo(normal);
    }

    public move(power: number, direction: { x: number, y: number, z: number }): void {
        if (this._disposed || !direction) return;

        const safePower = Number.isFinite(power) ? Math.min(1, Math.max(0, power)) : 0;
        const dx = Number.isFinite(direction.x) ? direction.x : 0;
        const dz = Number.isFinite(direction.z) ? direction.z : 0;
        const length = Math.sqrt(dx * dx + dz * dz);
        const stopping = safePower <= this._options.stopThreshold || length <= DIRECTION_EPSILON;

        if (stopping) {
            this._movePower = 0;
            this._isStopping = true;
            this._targetVelocity.x = 0;
            this._targetVelocity.y = 0;
            this._targetVelocity.z = 0;
        } else {
            const invLength = 1 / length;
            const dirX = dx * invLength;
            const dirZ = dz * invLength;
            const speed = safePower > this._options.powerThreshold
                ? this._options.moveSpeed
                : this._options.moveSpeed * 0.5;

            this._movePower = safePower;
            this._isStopping = false;
            this._targetVelocity.x = dirX * speed;
            this._targetVelocity.y = 0;
            this._targetVelocity.z = dirZ * speed;
            setYawQuaternion(Math.atan2(dirX, dirZ), this._targetFacing);
        }

        this._updateLocomotionState();
        this._applyGroundedMotionState(null);
    }

    public stop(): void {
        this.move(0, this._tempZero);
    }

    public jump(jumpForce?: number): boolean {
        if (this._disposed) return false;
        if (this._jumpState !== CHARACTER_JUMP_STATE.NONE) return false;
        if (!this._grounded) return false;

        const jumpSpeed = jumpForce === undefined ? this._options.jumpForce : jumpForce;
        if (!Number.isFinite(jumpSpeed) || jumpSpeed <= 0) return false;

        this._jumpSpeedRequested = jumpSpeed;
        if (this._options.jumpDelay > 0) {
            this._jumpState = CHARACTER_JUMP_STATE.PREPARING;
            this._jumpDelayElapsed = 0;
            return true;
        }

        this._launchJump();
        return true;
    }

    public teleport(
        position: { x: number, y: number, z: number },
        orientation?: { x: number, y: number, z: number, w: number }
    ): void {
        if (this._disposed || !position) return;
        if (
            !Number.isFinite(position.x) ||
            !Number.isFinite(position.y) ||
            !Number.isFinite(position.z)
        ) {
            throw new RangeError("character: teleport position must contain finite numbers.");
        }

        this._body.setPosition({ x: position.x, y: position.y, z: position.z });
        this._body.setLinearVelocity(this._tempZero);
        this._body.rigidBody.setAngularVelocity(this._tempZero);

        if (orientation) {
            normalizeQuaternionInto(this._tempFacing, orientation.x, orientation.y, orientation.z, orientation.w);
            this._body.setOrientation(this._tempFacing);
            this._body.getOrientationTo(this._targetFacing);
        }

        this._movePower = 0;
        this._isStopping = true;
        this._targetVelocity.x = 0; this._targetVelocity.y = 0; this._targetVelocity.z = 0;
        this._updateLocomotionState();

        const wasGrounded = this._grounded;
        this._grounded = false;
        this._groundLostTime = 0;
        this._wasAirborne = false;
        this._jumpState = CHARACTER_JUMP_STATE.NONE;
        this._jumpDelayElapsed = 0;
        this._jumpSpeedRequested = 0;
        this._groundSensor.clear();
        if (wasGrounded) {
            this._enqueueGroundChanged(false, 0, 0, 0, 0);
        }

        this._body.setDamping(this._options.linearDampingStopping);
        this._body.setFriction(this._options.friction);
        this.syncTransformTarget();
    }

    public update(dt?: number): void {
        if (this._disposed) return;

        let delta = dt;
        if (delta === undefined || !Number.isFinite(delta)) {
            delta = this._options.physicsWorld.interval;
        }
        if (!Number.isFinite(delta) || delta < 0) delta = 0;
        else if (delta > MAX_UPDATE_DELTA) delta = MAX_UPDATE_DELTA;

        const sensorGrounded = this._groundSensor.grounded;
        const verticalVelocity = this._body.rigidBody.vel[1];
        let launched = false;

        if (this._jumpState === CHARACTER_JUMP_STATE.PREPARING) {
            this._jumpDelayElapsed += delta;
            if (!sensorGrounded) {
                this._jumpState = CHARACTER_JUMP_STATE.NONE;
                this._jumpDelayElapsed = 0;
                this._jumpSpeedRequested = 0;
                if (this._grounded) {
                    this._becomeAirborne();
                }
            } else if (this._jumpDelayElapsed >= this._options.jumpDelay) {
                this._launchJump();
                launched = true;
            }
        }

        if (!launched) {
            if (this._jumpState === CHARACTER_JUMP_STATE.AIRBORNE) {
                if (sensorGrounded && verticalVelocity <= LAND_VELOCITY_EPSILON) {
                    this._becomeGrounded(true);
                }
            } else if (this._jumpState === CHARACTER_JUMP_STATE.NONE) {
                if (sensorGrounded) {
                    this._groundLostTime = 0;
                    if (!this._grounded) {
                        this._becomeGrounded(false);
                    }
                } else if (this._grounded) {
                    this._groundLostTime += delta;
                    if (this._groundLostTime >= this._options.groundedGraceTime) {
                        this._becomeAirborne();
                    }
                }
            }
        }

        if (this._jumpState === CHARACTER_JUMP_STATE.NONE) {
            if (this._grounded) {
                this._applyGroundedMotionState(delta);
                this._groundSensor.resetImpactSpeed();
            } else {
                this._body.setDamping(this._options.linearDampingJumping);
                this._body.setFriction(0);
            }
        }

        this._updateFacing(delta);
        this.syncTransformTarget();
        this._flushPendingEvents();
    }

    public dispose(): void {
        if (this._disposed) return;
        this._disposed = true;

        this._pendingEvents.length = 0;
        this._listeners.length = 0;
        this._transformTarget = null;

        this._body.dispose();
        this._groundSensor.dispose();
    }

    private _launchJump(): void {
        const speed = this._jumpSpeedRequested;
        const retain = this._options.jumpHorizontalSpeedRetain;
        const rb = this._body.rigidBody;
        const horizontalX = rb.vel[0] * retain;
        const horizontalZ = rb.vel[2] * retain;
        const wasGrounded = this._grounded;

        this._jumpState = CHARACTER_JUMP_STATE.AIRBORNE;
        this._jumpDelayElapsed = 0;
        this._jumpSpeedRequested = 0;
        this._grounded = false;
        this._groundLostTime = 0;
        this._wasAirborne = true;

        this._body.setDamping(this._options.linearDampingJumping);
        this._body.setFriction(0);
        this._setBodyVelocity(horizontalX, speed, horizontalZ);
        this._body.wakeUp();
        this._groundSensor.resetImpactSpeed();

        if (wasGrounded) {
            this._enqueueGroundChanged(false, 0, 0, 0, 0);
        }
        this._enqueueEvent({
            type: "jump",
            event: { jumpSpeed: speed, horizontalRetain: retain },
        });
    }

    private _becomeGrounded(forceLanding: boolean): void {
        const impactSpeed = this._groundSensor.consumeImpactSpeed();
        this._groundSensor.getGroundNormalTo(this._tempGroundNormal);
        const normal = {
            x: this._tempGroundNormal.x,
            y: this._tempGroundNormal.y,
            z: this._tempGroundNormal.z,
        };
        const shouldEmitLanding = forceLanding || this._wasAirborne;

        this._jumpState = CHARACTER_JUMP_STATE.NONE;
        this._jumpDelayElapsed = 0;
        this._jumpSpeedRequested = 0;
        this._grounded = true;
        this._groundLostTime = 0;
        this._wasAirborne = false;
        this._groundSensor.resetImpactSpeed();

        this._enqueueGroundChanged(true, normal.x, normal.y, normal.z, impactSpeed);
        if (shouldEmitLanding) {
            this._enqueueEvent({
                type: "land",
                event: { impactSpeed, normal },
            });
        }
    }

    private _becomeAirborne(): void {
        this._grounded = false;
        this._groundLostTime = 0;
        this._wasAirborne = true;
        this._body.setDamping(this._options.linearDampingJumping);
        this._body.setFriction(0);
        this._groundSensor.resetImpactSpeed();
        this._enqueueGroundChanged(false, 0, 0, 0, 0);
    }

    private _applyGroundedMotionState(dt: number | null): void {
        if (this._jumpState !== CHARACTER_JUMP_STATE.NONE || !this._grounded) return;

        if (this._isStopping) {
            this._body.setFriction(this._options.friction);
            this._body.setDamping(this._options.linearDampingStopping);
            if (dt !== null && dt > 0) {
                this._applyStopDecay(dt);
            }
        } else {
            this._body.setFriction(0);
            this._body.setDamping(this._options.linearDampingMoving);
            const rb = this._body.rigidBody;
            this._setBodyVelocity(this._targetVelocity.x, rb.vel[1], this._targetVelocity.z);
        }
    }

    private _applyStopDecay(dt: number): void {
        const rb = this._body.rigidBody;
        let vx = rb.vel[0];
        let vz = rb.vel[2];
        const stopFactor = this._options.velocityStopFactor;

        if (stopFactor >= 1) {
            vx = 0;
            vz = 0;
        } else if (stopFactor > 0) {
            const factor = Math.pow(1 - stopFactor, dt * REFERENCE_UPDATE_RATE);
            vx *= factor;
            vz *= factor;
        }

        if (Math.abs(vx) < STOP_VELOCITY_SNAP) vx = 0;
        if (Math.abs(vz) < STOP_VELOCITY_SNAP) vz = 0;

        if (vx !== rb.vel[0] || vz !== rb.vel[2]) {
            this._setBodyVelocity(vx, rb.vel[1], vz);
        }
    }

    private _setBodyVelocity(x: number, y: number, z: number): void {
        this._tempVelocity.x = x;
        this._tempVelocity.y = y;
        this._tempVelocity.z = z;
        this._body.setLinearVelocity(this._tempVelocity);
    }

    private _updateLocomotionState(): void {
        let state = CHARACTER_LOCOMOTION_STATE.IDLE;
        if (!this._isStopping) {
            state = this._movePower > this._options.powerThreshold
                ? CHARACTER_LOCOMOTION_STATE.RUN
                : CHARACTER_LOCOMOTION_STATE.WALK;
        }
        if (state === this._locomotionState) return;

        const previous = this._locomotionState;
        this._locomotionState = state;
        this._enqueueEvent({
            type: "locomotion",
            event: { previous, current: state, power: this._movePower },
        });
    }

    private _updateFacing(dt: number): void {
        if (this._isStopping || dt <= 0) return;
        const rotateSpeed = this._options.rotateSpeed;
        if (rotateSpeed <= 0) return;

        const t = rotateSpeed >= 1
            ? 1
            : 1 - Math.pow(1 - rotateSpeed, dt * REFERENCE_UPDATE_RATE);
        this._body.getOrientationTo(this._tempFacing);
        slerpQuaternion(this._tempFacing, this._tempFacing, this._targetFacing, t);
        this._body.setOrientation(this._tempFacing);
    }

    private _enqueueGroundChanged(
        grounded: boolean,
        normalX: number,
        normalY: number,
        normalZ: number,
        impactSpeed: number
    ): void {
        this._enqueueEvent({
            type: "ground",
            event: {
                grounded,
                normal: { x: normalX, y: normalY, z: normalZ },
                impactSpeed,
            },
        });
    }

    private _enqueueEvent(event: PendingEvent): void {
        this._pendingEvents.push(event);
    }

    private _flushPendingEvents(): void {
        if (this._pendingEvents.length === 0) return;
        const events = this._pendingEvents;
        this._pendingEvents = [];
        const listeners = this._listeners.slice();

        for (let i = 0; i < events.length; i++) {
            const pending = events[i];
            for (let j = 0; j < listeners.length; j++) {
                const listener = listeners[j];
                switch (pending.type) {
                    case "ground":
                        listener.onGroundChanged?.(pending.event);
                        break;
                    case "locomotion":
                        listener.onLocomotionChanged?.(pending.event);
                        break;
                    case "jump":
                        listener.onJump?.(pending.event);
                        break;
                    case "land":
                        listener.onLand?.(pending.event);
                        break;
                }
            }
        }
    }
}

export type {
    ICharacterControllerOptions,
    ICharacterControllerListener,
    ICharacterGroundChangedEvent,
    ICharacterLocomotionChangedEvent,
    ICharacterJumpEvent,
    ICharacterLandEvent,
    ICharacterTransformTarget,
};
export {
    CHARACTER_LOCOMOTION_STATE,
    CHARACTER_JUMP_STATE,
    CharacterController,
};
export default CharacterController;
