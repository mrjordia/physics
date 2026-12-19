import RigidBody from "../../rigid-body/rigid-body";
import RigidBodyConfig from "../../rigid-body/rigid-body-config";
import { CONSTANT, RIGID_BODY_TYPE } from "../../constant";
import Shape from "../../shape/shape";
import ShapeConfig from "../../shape/shape-config";
import CapsuleGeometry from "../../shape/capsule-geometry";
import Quat from "../../common/quat";
import Vec3 from "../../common/vec3";
import { World } from "../../world";
import { ICharacterBodyOptions } from "./character-controller-config";
import { normalizeQuaternionInto } from "./character-math";

class CharacterBody {
    public readonly world: World;
    public readonly rigidBody: RigidBody;
    public readonly capsuleGeometry: CapsuleGeometry;
    public readonly capsuleShape: Shape;

    private _facing = new Quat();
    private _disposed = false;

    constructor(options: ICharacterBodyOptions) {
        if (!options || !options.world) {
            throw new Error("character body: world is required.");
        }
        if (!Number.isFinite(options.capsuleRadius) || options.capsuleRadius <= 0) {
            throw new RangeError("character body: capsuleRadius must be greater than 0.");
        }
        if (!Number.isFinite(options.capsuleHalfHeight) || options.capsuleHalfHeight < 0) {
            throw new RangeError("character body: capsuleHalfHeight must be >= 0.");
        }
        if (!Number.isFinite(options.mass) || options.mass <= 0) {
            throw new RangeError("character body: mass must be greater than 0.");
        }

        this.world = options.world;
        const position = options.position ?? { x: 0, y: 0, z: 0 };

        this.rigidBody = new RigidBody(new RigidBodyConfig({
            position: { x: position.x, y: position.y, z: position.z },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            type: RIGID_BODY_TYPE.DYNAMIC,
            autoSleep: options.autoSleep ?? false,
            linearDamping: options.linearDamping ?? 0,
            angularDamping: options.angularDamping ?? 0,
            name: options.name ?? "",
        }));
        this.rigidBody.setRotationFactor({ x: 0, y: 0, z: 0 });

        this.capsuleGeometry = new CapsuleGeometry(options.capsuleRadius, options.capsuleHalfHeight);
        const density = options.mass / this.capsuleGeometry.volume;
        this.capsuleShape = new Shape(new ShapeConfig({
            geometry: this.capsuleGeometry,
            restitution: options.restitution ?? CONSTANT.SETTING_DEFAULT_RESTITUTION,
            friction: options.friction ?? CONSTANT.SETTING_DEFAULT_FRICTION,
            density,
            collisionGroup: options.collisionGroup ?? CONSTANT.SETTING_DEFAULT_COLLISION_GROUP,
            collisionMask: options.collisionMask ?? CONSTANT.SETTING_DEFAULT_COLLISION_MASK,
            contactCallback: options.contactCallback ?? undefined,
        }));
        this.rigidBody.addShape(this.capsuleShape);

        const orientation = options.orientation;
        if (orientation) {
            normalizeQuaternionInto(this._facing, orientation.x, orientation.y, orientation.z, orientation.w);
        } else {
            this._facing.init(0, 0, 0, 1);
        }

        this.world.addRigidBody(this.rigidBody);
    }

    public get disposed(): boolean {
        return this._disposed;
    }

    public getPositionTo(position: { x: number, y: number, z: number }): { x: number, y: number, z: number } {
        return this.rigidBody.getPositionTo(position);
    }

    public setPosition(position: { x: number, y: number, z: number }): void {
        this.rigidBody.setPosition(position);
    }

    public getOrientationTo(orientation: { x: number, y: number, z: number, w: number }): void {
        const es = this._facing.elements;
        orientation.x = es[0];
        orientation.y = es[1];
        orientation.z = es[2];
        orientation.w = es[3];
    }

    public setOrientation(orientation: { x: number, y: number, z: number, w: number }): void {
        normalizeQuaternionInto(this._facing, orientation.x, orientation.y, orientation.z, orientation.w);
    }

    public getVelocityTo(velocity: { x: number, y: number, z: number }): { x: number, y: number, z: number } {
        return this.rigidBody.getLinearVelocityTo(velocity);
    }

    public setLinearVelocity(velocity: { x: number, y: number, z: number }): void {
        this.rigidBody.setLinearVelocity(velocity);
    }

    public setDamping(damping: number): void {
        if (this.rigidBody.linearDamping !== damping) {
            this.rigidBody.linearDamping = damping;
        }
    }

    public setFriction(friction: number): void {
        if (this.capsuleShape.friction !== friction) {
            this.capsuleShape.friction = friction;
        }
    }

    public wakeUp(): void {
        this.rigidBody.wakeUp();
    }

    public dispose(): void {
        if (this._disposed) return;
        this._disposed = true;

        if (this.rigidBody.world === this.world) {
            this.world.removeRigidBody(this.rigidBody);
        }
        this.capsuleShape.contactCallback = null;
        this.rigidBody.removeShape(this.capsuleShape);
    }
}

export { CharacterBody };
export default CharacterBody;
