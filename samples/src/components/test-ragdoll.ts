import { Color3, Vector3 } from '@fubojiao/render';
import type { Engine } from '@fubojiao/render';
import {
    RagdollJoint,
    RagdollJointConfig,
    Vec3,
} from '@fubojiao/physics';
import type { RigidBody, World } from '@fubojiao/physics';
import { TestClass } from './test-class';
import { attachOrbitControls } from '../sample-controls';
import { attachPhysicsStep } from '../physics-bridge';
import {
    createBoxBody,
    createGround,
    createHintOverlay,
    createSampleEngine,
    createSampleScene,
    createSphereBody,
} from '../sample-scene';
import { createSampleWorld } from '../app-services';

interface RagdollJointOptions {
    maxSwingAngle1: number;
    maxSwingAngle2: number;
    twistLimits?: [number, number];
    springFrequency?: number;
    springDampingRatio?: number;
}

function addRagdollJoint(
    world: World,
    body1: RigidBody,
    body2: RigidBody,
    anchor: { x: number; y: number; z: number },
    twistAxis: { x: number; y: number; z: number },
    swingAxis: { x: number; y: number; z: number },
    options: RagdollJointOptions
): void {
    const config = new RagdollJointConfig().init(
        body1,
        body2,
        new Vec3(anchor.x, anchor.y, anchor.z),
        new Vec3(twistAxis.x, twistAxis.y, twistAxis.z),
        new Vec3(swingAxis.x, swingAxis.y, swingAxis.z)
    );
    config.maxSwingAngle1 = options.maxSwingAngle1;
    config.maxSwingAngle2 = options.maxSwingAngle2;
    if (options.twistLimits) {
        config.twistLimitMotor.setLimits(options.twistLimits[0], options.twistLimits[1]);
    }
    if (options.springFrequency !== undefined) {
        const frequency = options.springFrequency;
        const dampingRatio = options.springDampingRatio ?? 0.4;
        config.twistSpringDamper.frequency = frequency;
        config.twistSpringDamper.dampingRatio = dampingRatio;
        config.swingSpringDamper.frequency = frequency;
        config.swingSpringDamper.dampingRatio = dampingRatio;
    }
    world.addJoint(new RagdollJoint(config));
}

export class TestRagdoll extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(0, 5.6, 11.5));
        const world = createSampleWorld();

        createGround(scene, world, { width: 24, height: 0.5, depth: 24 });

        const torso = createBoxBody(scene, world, {
            width: 0.8,
            height: 1.1,
            depth: 0.4,
            position: { x: 0, y: 5, z: 0 },
            friction: 0.6,
            restitution: 0.05,
            linearDamping: 0.05,
            angularDamping: 0.15,
            autoSleep: false,
            color: new Color3(0.34, 0.58, 0.92),
            name: 'RagdollTorso',
        }).body;
        const head = createSphereBody(scene, world, {
            radius: 0.3,
            position: { x: 0, y: 6.05, z: 0 },
            friction: 0.6,
            restitution: 0.05,
            linearDamping: 0.05,
            angularDamping: 0.15,
            autoSleep: false,
            color: new Color3(0.76, 0.5, 0.98),
            name: 'RagdollHead',
        }).body;
        const armLeft = createBoxBody(scene, world, {
            width: 0.24,
            height: 0.9,
            depth: 0.24,
            position: { x: -0.62, y: 5.05, z: 0 },
            friction: 0.6,
            restitution: 0.05,
            linearDamping: 0.05,
            angularDamping: 0.15,
            autoSleep: false,
            color: new Color3(0.94, 0.62, 0.34),
            name: 'RagdollArmLeft',
        }).body;
        const armRight = createBoxBody(scene, world, {
            width: 0.24,
            height: 0.9,
            depth: 0.24,
            position: { x: 0.62, y: 5.05, z: 0 },
            friction: 0.6,
            restitution: 0.05,
            linearDamping: 0.05,
            angularDamping: 0.15,
            autoSleep: false,
            color: new Color3(0.94, 0.62, 0.34),
            name: 'RagdollArmRight',
        }).body;
        const legLeft = createBoxBody(scene, world, {
            width: 0.28,
            height: 1.1,
            depth: 0.28,
            position: { x: -0.25, y: 3.78, z: 0 },
            friction: 0.6,
            restitution: 0.05,
            linearDamping: 0.05,
            angularDamping: 0.15,
            autoSleep: false,
            color: new Color3(0.42, 0.86, 0.62),
            name: 'RagdollLegLeft',
        }).body;
        const legRight = createBoxBody(scene, world, {
            width: 0.28,
            height: 1.1,
            depth: 0.28,
            position: { x: 0.25, y: 3.78, z: 0 },
            friction: 0.6,
            restitution: 0.05,
            linearDamping: 0.05,
            angularDamping: 0.15,
            autoSleep: false,
            color: new Color3(0.42, 0.86, 0.62),
            name: 'RagdollLegRight',
        }).body;

        const twistAxis = { x: 0, y: 1, z: 0 };
        const swingAxis = { x: 0, y: 0, z: 1 };

        addRagdollJoint(world, torso, head, { x: 0, y: 5.65, z: 0 }, twistAxis, swingAxis, {
            maxSwingAngle1: Math.PI / 5,
            maxSwingAngle2: Math.PI / 5,
            twistLimits: [-0.6, 0.6],
            springFrequency: 4,
            springDampingRatio: 0.4,
        });
        addRagdollJoint(world, torso, armLeft, { x: -0.45, y: 5.35, z: 0 }, twistAxis, swingAxis, {
            maxSwingAngle1: Math.PI / 1.8,
            maxSwingAngle2: Math.PI / 2.2,
            twistLimits: [-1.0, 1.0],
            springFrequency: 4,
            springDampingRatio: 0.4,
        });
        addRagdollJoint(world, torso, armRight, { x: 0.45, y: 5.35, z: 0 }, twistAxis, swingAxis, {
            maxSwingAngle1: Math.PI / 1.8,
            maxSwingAngle2: Math.PI / 2.2,
            twistLimits: [-1.0, 1.0],
            springFrequency: 4,
            springDampingRatio: 0.4,
        });
        addRagdollJoint(world, torso, legLeft, { x: -0.25, y: 4.4, z: 0 }, twistAxis, swingAxis, {
            maxSwingAngle1: Math.PI / 2.4,
            maxSwingAngle2: Math.PI / 3,
            twistLimits: [-0.5, 0.5],
            springFrequency: 4,
            springDampingRatio: 0.4,
        });
        addRagdollJoint(world, torso, legRight, { x: 0.25, y: 4.4, z: 0 }, twistAxis, swingAxis, {
            maxSwingAngle1: Math.PI / 2.4,
            maxSwingAngle2: Math.PI / 3,
            twistLimits: [-0.5, 0.5],
            springFrequency: 4,
            springDampingRatio: 0.4,
        });

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(0, 2.2, 0),
            minDistance: 4,
            maxDistance: 42,
        });
        this.trackDisposer(controls.dispose);
        this.trackHook(attachPhysicsStep(viewport, world));
        this.trackDisposer(createHintOverlay(
            '布娃娃关节（RagdollJoint）\n' +
            '颈部/双肩/双髋共 5 个扭转+摆动限位关节（带弹簧阻尼），人体自由落体后受关节约束瘫倒在地'
        ));

        engine.start();
        return engine;
    }
}
