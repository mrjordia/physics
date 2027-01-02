import { Vec3, World } from '@fubojiao/physics';

export function createSampleWorld(gravityY = -9.8): World {
    return new World({
        gravity: new Vec3(0, gravityY, 0),
        intervalInSecond: 1 / 60,
    });
}
