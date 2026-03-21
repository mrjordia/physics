import RigidBody, { IObject3D } from '../rigid-body/rigid-body';
import RigidBodyConfig from '../rigid-body/rigid-body-config';
import { RIGID_BODY_TYPE } from '../constant';
import Shape from '../shape/shape';
import ShapeConfig from '../shape/shape-config';
import CapsuleGeometry from '../shape/capsule-geometry';
import Vec3 from '../common/vec3';
import { World } from '../world';
import MassData from '../rigid-body/mass-data';
import Method from '../common/method';
import Quat from '../common/quat';


interface ICharacterControllerOptions {
    model: IObject3D;
    physicsWorld: World;
    targetOffset?: Vec3,
    modelOffset?: Vec3,
    characterPosition?: Vec3,
    characterOrientation?: Quat,
    capsuleRadius?: number;
    capsuleHalfHeight?: number;
    moveSpeed?: number;
    rotateSpeed?: number;
    actionSpeed?: { idle?: number, walk?: number, run?: number, jump?: number },
    jumpReady?: number,
    mass?: number,
    angularDamping?: number,
    linearDampingMoving?: number,
    linearDampingStopping?: number,
    restitution?: number,
    friction?: number,
    velocityStopFactor?: number,
    powerThreshold?: number,
    stopThreshold?: number,
    jumpForce?: number,
    linearDampingJumping?: number,
    jumpHorizontalSpeedRetain?: number,
}

enum JUMP_STATE {
    NONE, PREPARING, JUMPING
}

enum GROUND_STATE {
    IN_AIR, ON_GROUND
}

/**
 * 未完成
 */
class CharacterController {
    private _physicsWorld: World;
    private _currentPower = 0;
    private _currentDirection = new Vec3();
    private _isStopping = true;
    private _rigidBody!: RigidBody;
    private _capsuleShape!: Shape;
    private _targetRotation = new Quat();
    private _tv0 = new Vec3();
    private _tv1 = new Vec3();
    private _tv2 = new Vec3();
    private _tv3 = new Vec3();
    private _tv4 = new Vec3();
    private _tq0 = new Quat();
    private _tq1 = new Quat();
    private _modelContainer: IObject3D;
    private _jumpImpulse = new Vec3();
    private _tempVec3 = new Vec3();
    private _rigidContacts = 0;
    private _jumpState = JUMP_STATE.NONE;
    private _jumpPrepData = {
        horizontalVelocity: new Vec3(),
        movePower: 0,
        linearDamping: 0,
        jumpForce: 0
    };
    private _targetOffset = new Vec3();
    private _options: ICharacterControllerOptions;

    public readonly id: number;
    public static count = 0;

    constructor(ops: ICharacterControllerOptions) {
        this._physicsWorld = ops.physicsWorld;
        this._options = ops;
        this.id = CharacterController.count++;

        if (ops.targetOffset) {
            Method.copyElements(ops.targetOffset!.elements, this._targetOffset.elements);
        }
        ops.jumpForce = ops.jumpForce || 2;
        ops.jumpHorizontalSpeedRetain = ops.jumpHorizontalSpeedRetain || 1;
        ops.linearDampingJumping = ops.linearDampingJumping || 0.05;
        ops.stopThreshold = ops.stopThreshold || 0.1;
        ops.powerThreshold = ops.powerThreshold || 0.5;
        ops.velocityStopFactor = ops.velocityStopFactor || 0.7;
        ops.mass = ops.mass || 80;
        ops.friction = ops.friction || 0.9;
        ops.restitution = ops.restitution || 0;
        ops.linearDampingStopping = ops.linearDampingStopping || 0.95;
        ops.linearDampingMoving = ops.linearDampingMoving || 0.5;
        ops.angularDamping = ops.angularDamping || 1;
        ops.moveSpeed = ops.moveSpeed || 4;
        ops.rotateSpeed = ops.rotateSpeed || 0.2;
        ops.capsuleHalfHeight = ops.capsuleHalfHeight || 0.5;
        ops.capsuleRadius = ops.capsuleRadius || 0.4;

        this._modelContainer = ops.model;
        const pos = ops.characterPosition || new Vec3(0, 0, 0);
        Method.setXYZ(this._modelContainer.position, pos.x, pos.y, pos.z);
        const quat = ops.characterOrientation || new Quat(0, 0, 0, 1);
        Method.setXYZW(this._modelContainer.quaternion, quat.x, quat.y, quat.z, quat.w);

        this._initPhysics();
    }

    public get rigidBody(): RigidBody {
        return this._rigidBody;
    }

    public getTargetPosition(out: { x: number, y: number, z: number }): { x: number, y: number, z: number } {
        this._rigidBody.getPositionTo(out);
        return out;
    }

    private get _groundState(): GROUND_STATE {
        if (this._rigidContacts) return GROUND_STATE.ON_GROUND;
        return GROUND_STATE.IN_AIR;
    }

    private _initPhysics(): void {
        const rigidBodyConfig = new RigidBodyConfig({
            position: {
                x: this._modelContainer.position.x,
                y: this._modelContainer.position.y,
                z: this._modelContainer.position.z
            },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            type: RIGID_BODY_TYPE.DYNAMIC,
            linearDamping: this._options.linearDampingMoving,
            angularDamping: this._options.angularDamping,
            name: this.id + 'CharacterControllerRigidBody',
        });

        this._rigidBody = new RigidBody(rigidBodyConfig);
        const massData = new MassData();
        massData.mass = this._options.mass!;
        this._rigidBody.setMassData(massData);
        this._rigidBody.setRotationFactor({ x: 0, y: 0, z: 0 });

        const capsuleRadius = this._options.capsuleRadius!;
        const capsuleHalfHeight = this._options.capsuleHalfHeight!;
        const capsuleGeometry = new CapsuleGeometry(capsuleRadius, capsuleHalfHeight);

        const contactCallback = {
            beginContact: () => {
                this._rigidContacts++;
            },
            preSolve: () => { },
            postSolve: () => { },
            endContact: () => {
                this._rigidContacts--;
            },
        };
        const shapeConfig = new ShapeConfig({
            restitution: this._options.restitution,
            friction: this._options.friction,
            geometry: capsuleGeometry,
            contactCallback: contactCallback
        });

        this._capsuleShape = new Shape(shapeConfig);
        this._rigidBody.addShape(this._capsuleShape);

        this._physicsWorld.addRigidBody(this._rigidBody);
        this._rigidBody.addObject3D(this._modelContainer);
    }

    public move(power: number, direction: { x: number, y: number, z: number }): void {
        this._isStopping = power < this._options.stopThreshold!;
        this._currentPower = this._isStopping ? 0 : power;
        Method.setXYZ(this._currentDirection, direction.x, direction.y, direction.z);
        this._capsuleShape.friction = this._isStopping ? this._options.friction! : 0;

        if (this._jumpState === JUMP_STATE.NONE) {
            this._rigidBody.linearDamping = this._isStopping ? this._options.linearDampingStopping! : this._options.linearDampingMoving!;
        }

        if (this._currentPower <= 0) {
            return;
        }

        const moveDir = this._currentDirection;
        const lsq = moveDir.x * moveDir.x + moveDir.y * moveDir.y + moveDir.z * moveDir.z;
        if (lsq > 0) {
            Method.setXYZ(this._tv1, 0, 0, 1);
            Method.setRotFromTwoVec3(this._tv1.x, this._tv1.y, this._tv1.z, moveDir.x, moveDir.y, moveDir.z, this._targetRotation.elements);
            this._smoothRotateToTarget();
        }

        const targetSpeed = this._currentPower > this._options.powerThreshold! ? this._options.moveSpeed! : this._options.moveSpeed! * 0.5;
        const targetVel = this._tv0
        targetVel.elements.set(moveDir.elements);
        Method.scaleArray(targetVel.elements, targetSpeed, targetVel.elements);

        const vel = this._rigidBody.getLinearVelocityTo(this._tv3);
        if (this._jumpState === JUMP_STATE.NONE) {
            vel.x = targetVel.x;
            vel.z = targetVel.z;
        }

        this._rigidBody.setLinearVelocity(vel);
    }

    public jump(jumpForce?: number): void {
        if (!this._rigidBody) return;
        if (this._jumpState !== JUMP_STATE.NONE) return;
        if (this._groundState === GROUND_STATE.IN_AIR) return;

        this._jumpState = JUMP_STATE.PREPARING;
        this._rigidBody.getLinearVelocityTo(this._jumpPrepData.horizontalVelocity);
        this._jumpPrepData.movePower = this._currentPower;
        this._jumpPrepData.linearDamping = this._rigidBody.linearDamping;
        this._jumpPrepData.jumpForce = jumpForce || this._options.jumpForce!;

        this._rigidBody.linearDamping = this._options.linearDampingJumping!;
        const horizontalVel = Method.setXYZ(this._tv4, this._jumpPrepData.horizontalVelocity.x, 0, this._jumpPrepData.horizontalVelocity.z);
        const retainFactor = this._options.jumpHorizontalSpeedRetain!;
        horizontalVel.x *= retainFactor;
        horizontalVel.y *= retainFactor;
        horizontalVel.z *= retainFactor;

        const finalJumpForce = this._jumpPrepData.jumpForce * this._rigidBody.mass;
        const jumpImpulse = Method.setXYZ(this._jumpImpulse, horizontalVel.x, finalJumpForce, horizontalVel.z);
        this._rigidBody.applyLinearImpulse(jumpImpulse);
        this._rigidBody.getLinearVelocityTo(this._tv3);
        this._tv3.x = horizontalVel.x;
        this._tv3.z = horizontalVel.z;
        this._tv3.y += finalJumpForce / this._rigidBody.mass;
        this._rigidBody.setLinearVelocity(this._tv3);

    }

    private _smoothRotateToTarget(): void {
        if (this._isStopping) return;
        this.slerpQuat(this._modelContainer.quaternion, this._targetRotation, this._options.rotateSpeed!);
    }

    private slerpQuat(tq: { x: number, y: number, z: number, w: number }, q2: Quat, t: number): void {
        const q1 = this._tq1;
        Method.setXYZW(q1, tq.x, tq.y, tq.z, tq.w);
        let dot = q1.x * q2.x + q1.y * q2.y + q1.z * q2.z;
        const q2copy = this._tq0;
        Method.setXYZW(q2copy, q2.x, q2.y, q2.z, q2.w);

        if (dot < -1e-9) {
            Method.scaleArray(q2copy.elements, -1, q2copy.elements);
            dot = -dot;
        }

        if (dot > 0.9995) {
            this.lerp(q1.elements, q2copy.elements, t);
            Method.setXYZW(tq, q1.x, q1.y, q1.z, q1.w);
            return;
        }

        const thetaHalf = Math.acos(dot);
        const sinThetaHalf = Math.sin(thetaHalf);
        const weight1 = Math.sin((1 - t) * thetaHalf) / sinThetaHalf;
        const weight2 = Math.sin(t * thetaHalf) / sinThetaHalf;

        const q1elements = q1.elements;

        const x = q1elements[0] * weight1 + q2copy.x * weight2;
        const y = q1elements[1] * weight1 + q2copy.y * weight2;
        const z = q1elements[2] * weight1 + q2copy.z * weight2;
        const w = q1elements[3] * weight1 + q2copy.w * weight2;
        Method.setXYZW(tq, x, y, z, w);
    }
    public lerp(a: Float64Array, b: Float64Array, t: number): void {
        for (let i = 0; i < a.length; i++) {
            a[i] = a[i] + (b[i] - a[i]) * t;
        }
    }

    public update(): void {
        if (!this._rigidBody) return;

        if (this._isStopping && this._jumpState === JUMP_STATE.NONE) {
            this._rigidBody.getLinearVelocityTo(this._tv3);
            if (Math.abs(this._tv3.x) < 0.05 && Math.abs(this._tv3.z) < 0.05) {
                this._tv3.x = this._tv3.z = 0;
                this._rigidBody.setLinearVelocity(this._tv3);
            } else {
                const sf = this._options.velocityStopFactor!;
                this._tv3.x *= (1 - sf);
                this._tv3.z *= (1 - sf);
                this._rigidBody.setLinearVelocity(this._tv3);
            }
        }

        const physicsPos = this._tempVec3;
        this._rigidBody.getPositionTo(this._tv3);
        Method.setXYZ(physicsPos, this._tv3.x, this._tv3.y, this._tv3.z);
        Method.setXYZ(this._modelContainer.position, physicsPos.x, physicsPos.y, physicsPos.z);

        const groundState = this._groundState;
        if (this._jumpState === JUMP_STATE.PREPARING && groundState === GROUND_STATE.IN_AIR) {
            this._jumpState = JUMP_STATE.JUMPING;
        }

        if (groundState === GROUND_STATE.ON_GROUND) {
            switch (this._jumpState) {
                case JUMP_STATE.NONE:
                    //
                    break;
                case JUMP_STATE.PREPARING:
                    this._jumpState = JUMP_STATE.NONE;
                    this._rigidBody.linearDamping = this._jumpPrepData.linearDamping;
                    break;
                case JUMP_STATE.JUMPING:
                    this._jumpState = JUMP_STATE.NONE;
                    this._rigidBody.linearDamping = this._jumpPrepData.linearDamping;
                    break;
            }

        }

    }

    public dispose(): void {
        if (this._rigidBody) {
            this._rigidBody.removeShape(this._capsuleShape);
            this._rigidBody.clearObject3D();
            this._physicsWorld.removeRigidBody(this._rigidBody);
        }
    }
}

export type { ICharacterControllerOptions };
export { CharacterController };