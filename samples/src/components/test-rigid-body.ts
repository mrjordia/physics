import { Color3, Vector3 } from '@fubojiao/render';
import type { Engine } from '@fubojiao/render';
import { TestClass } from './test-class';
import { attachOrbitControls } from '../sample-controls';
import { attachPhysicsStep } from '../physics-bridge';
import {
    createBoxBody,
    createCapsuleBody,
    createConeBody,
    createCylinderBody,
    createGround,
    createHintOverlay,
    createSampleEngine,
    createSampleScene,
    createSphereBody,
} from '../sample-scene';
import { createSampleWorld } from '../app-services';

export class TestRigidBody extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(0, 5.5, 11));
        const world = createSampleWorld();

        createGround(scene, world, { width: 24, depth: 24, height: 0.5 });

        createBoxBody(scene, world, {
            width: 1.1,
            height: 1.1,
            depth: 1.1,
            position: { x: -4.2, y: 4.5, z: 0 },
            color: new Color3(0.95, 0.55, 0.32),
            friction: 0.6,
            restitution: 0.25,
            name: 'Box',
        });
        createSphereBody(scene, world, {
            radius: 0.55,
            position: { x: -2.3, y: 5.8, z: 0 },
            color: new Color3(0.36, 0.58, 0.98),
            friction: 0.5,
            restitution: 0.45,
            name: 'Sphere',
        });
        createCapsuleBody(scene, world, {
            radius: 0.35,
            halfHeight: 0.65,
            position: { x: -0.4, y: 5.3, z: 0 },
            angularVelocity: { x: 0, y: 0, z: 1.2 },
            color: new Color3(0.36, 0.82, 0.55),
            friction: 0.6,
            restitution: 0.15,
            name: 'Capsule',
        });
        createCylinderBody(scene, world, {
            radius: 0.48,
            halfHeight: 0.6,
            position: { x: 1.4, y: 5.6, z: 0 },
            angularVelocity: { x: 0.8, y: 0, z: 0 },
            color: new Color3(0.72, 0.48, 0.96),
            friction: 0.6,
            restitution: 0.15,
            name: 'Cylinder',
        });
        createConeBody(scene, world, {
            radius: 0.55,
            height: 1.3,
            position: { x: 3.1, y: 5.2, z: 0 },
            color: new Color3(0.96, 0.82, 0.3),
            friction: 0.65,
            restitution: 0.15,
            name: 'Cone',
        });

        createBoxBody(scene, world, {
            width: 0.9,
            height: 0.9,
            depth: 0.9,
            position: { x: -1.4, y: 8, z: -2.2 },
            color: new Color3(0.93, 0.42, 0.62),
            friction: 0.5,
            restitution: 0.3,
            name: 'DroppedBoxA',
        });
        createBoxBody(scene, world, {
            width: 0.9,
            height: 0.9,
            depth: 0.9,
            position: { x: -1.25, y: 10, z: -2.1 },
            color: new Color3(0.98, 0.62, 0.42),
            friction: 0.5,
            restitution: 0.3,
            name: 'DroppedBoxB',
        });
        createSphereBody(scene, world, {
            radius: 0.45,
            position: { x: 1.4, y: 9, z: -2.4 },
            color: new Color3(0.42, 0.88, 0.88),
            friction: 0.45,
            restitution: 0.55,
            name: 'DroppedSphere',
        });

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(0, 1.6, 0),
            minDistance: 4,
            maxDistance: 42,
        });
        this.trackDisposer(controls.dispose);
        this.trackHook(attachPhysicsStep(viewport, world));
        this.trackDisposer(createHintOverlay('基础刚体与碰撞形状\n5 种内置几何体 + 动态/静态刚体；拖拽可旋转镜头'));

        engine.start();
        return engine;
    }
}
