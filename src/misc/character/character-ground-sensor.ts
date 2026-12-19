import ContactCallback from "../../common/contact-callback";
import Contact from "../../constraint/contact/contact";
import RigidBody from "../../rigid-body/rigid-body";
import Shape from "../../shape/shape";
import Vec3 from "../../common/vec3";

class CharacterGroundSensor extends ContactCallback {
    private _minNormalY: number;
    private _shape: Shape | null = null;
    private _rigidBody: RigidBody | null = null;
    private _groundContacts = new Map<Contact, Vec3>();
    private _impactSpeed = 0;
    private _disposed = false;

    constructor(maxSlopeAngle: number) {
        super();
        this._minNormalY = Math.cos(maxSlopeAngle * Math.PI / 180);
    }

    public get grounded(): boolean {
        return this._groundContacts.size > 0;
    }

    public get contactCount(): number {
        return this._groundContacts.size;
    }

    public get impactSpeed(): number {
        return this._impactSpeed;
    }

    public get disposed(): boolean {
        return this._disposed;
    }

    public attach(shape: Shape, rigidBody: RigidBody): void {
        this._shape = shape;
        this._rigidBody = rigidBody;
        this._groundContacts.clear();
        this._impactSpeed = 0;
        this._disposed = false;
    }

    public beginContact(contact: Contact): void {
        this._classifyContact(contact);
    }

    public preSolve(contact: Contact): void {
        this._classifyContact(contact);
    }

    public postSolve(contact: Contact): void {
    }

    public endContact(contact: Contact): void {
        this._groundContacts.delete(contact);
    }

    public getGroundNormalTo(normal: { x: number, y: number, z: number }): { x: number, y: number, z: number } {
        for (const value of this._groundContacts.values()) {
            normal.x = value.x;
            normal.y = value.y;
            normal.z = value.z;
            return normal;
        }
        normal.x = 0;
        normal.y = 0;
        normal.z = 0;
        return normal;
    }

    public consumeImpactSpeed(): number {
        const speed = this._impactSpeed;
        this._impactSpeed = 0;
        return speed;
    }

    public resetImpactSpeed(): void {
        this._impactSpeed = 0;
    }

    public clear(): void {
        this._groundContacts.clear();
        this._impactSpeed = 0;
    }

    public dispose(): void {
        this.clear();
        this._shape = null;
        this._rigidBody = null;
        this._disposed = true;
    }

    private _classifyContact(contact: Contact): void {
        if (this._disposed || !this._shape) return;

        let nx: number, ny: number, nz: number;
        if (contact.shape1 === this._shape) {
            const normal = contact.manifold.normal;
            nx = normal[0]; ny = normal[1]; nz = normal[2];
        } else if (contact.shape2 === this._shape) {
            const normal = contact.manifold.normal;
            nx = -normal[0]; ny = -normal[1]; nz = -normal[2];
        } else {
            this._groundContacts.delete(contact);
            return;
        }

        const length = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (length <= 1e-8) {
            this._groundContacts.delete(contact);
            return;
        }
        const invLength = 1 / length;
        nx *= invLength; ny *= invLength; nz *= invLength;

        if (ny < this._minNormalY) {
            this._groundContacts.delete(contact);
            return;
        }

        let groundNormal = this._groundContacts.get(contact);
        if (!groundNormal) {
            groundNormal = new Vec3();
            this._groundContacts.set(contact, groundNormal);
        }
        groundNormal.x = nx;
        groundNormal.y = ny;
        groundNormal.z = nz;

        const rigidBody = this._rigidBody;
        if (rigidBody) {
            const vy = rigidBody.vel[1];
            if (vy < 0) {
                const impact = -vy;
                if (impact > this._impactSpeed) this._impactSpeed = impact;
            }
        }
    }
}

export { CharacterGroundSensor };
export default CharacterGroundSensor;
