import { Color3, Vector3 } from '@fubojiao/render';
import type { Engine } from '@fubojiao/render';
import {
    PrismaticJoint,
    PrismaticJointConfig,
    RIGID_BODY_TYPE,
    RevoluteJoint,
    RevoluteJointConfig,
    SphericalJoint,
    SphericalJointConfig,
    Vec3,
} from '@fubojiao/physics';
import type { RigidBody } from '@fubojiao/physics';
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

export class TestJoints extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(0, 6, 12));
        const world = createSampleWorld();

        createGround(scene, world, { width: 24, height: 0.5, depth: 24 });

        const anchorColor = new Color3(0.42, 0.46, 0.56);
        const chainY = 6.6;

        // 1. 旋转关节链（水平展开，受重力摆动）
        const chainAnchor = createBoxBody(scene, world, {
            width: 0.5,
            height: 0.5,
            depth: 0.5,
            position: { x: -4.4, y: chainY, z: 0 },
            type: RIGID_BODY_TYPE.STATIC,
            color: anchorColor,
            name: 'ChainAnchor',
        }).body;

        let previousBody: RigidBody = chainAnchor;
        const barColor = new Color3(0.9, 0.62, 0.35);
        for (let i = 0; i < 3; i++) {
            const centerX = -3.35 + i * 1.6;
            const bar = createBoxBody(scene, world, {
                width: 1.6,
                height: 0.28,
                depth: 0.5,
                position: { x: centerX, y: chainY, z: 0 },
                color: barColor,
                density: 1,
                friction: 0.5,
                restitution: 0,
                autoSleep: false,
                name: `ChainBar${i + 1}`,
            }).body;
            const jointX = -4.15 + i * 1.6;
            const joint = new RevoluteJoint(
                new RevoluteJointConfig().init(previousBody, bar, new Vec3(jointX, chainY, 0), new Vec3(0, 0, 1))
            );
            world.addJoint(joint);
            previousBody = bar;
        }

        // 2. 带马达的旋转关节（绕 Y 轴旋转）
        const motorPost = createBoxBody(scene, world, {
            width: 0.45,
            height: 2.2,
            depth: 0.45,
            position: { x: 3.5, y: 1.1, z: 0 },
            type: RIGID_BODY_TYPE.STATIC,
            color: anchorColor,
            name: 'MotorPost',
        }).body;
        const motorRotor = createBoxBody(scene, world, {
            width: 1.5,
            height: 0.25,
            depth: 0.35,
            position: { x: 4.25, y: 2.3, z: 0 },
            color: new Color3(0.42, 0.72, 0.96),
            density: 1,
            friction: 0.5,
            restitution: 0,
            autoSleep: false,
            name: 'MotorRotor',
        }).body;
        const motorConfig = new RevoluteJointConfig().init(
            motorPost,
            motorRotor,
            new Vec3(3.5, 2.3, 0),
            new Vec3(0, 1, 0)
        );
        motorConfig.limitMotor.setMotor(2.0, 15);
        world.addJoint(new RevoluteJoint(motorConfig));

        // 3. 球关节摆锤
        const sphericalAnchor = createBoxBody(scene, world, {
            width: 0.35,
            height: 0.35,
            depth: 0.35,
            position: { x: 3.5, y: 4.6, z: -2.6 },
            type: RIGID_BODY_TYPE.STATIC,
            color: anchorColor,
            name: 'SphericalAnchor',
        }).body;
        const sphericalBody = createSphereBody(scene, world, {
            radius: 0.38,
            position: { x: 3.1, y: 3.0, z: -2.6 },
            linearVelocity: { x: 1.0, y: 0, z: 0 },
            color: new Color3(0.76, 0.48, 0.96),
            density: 1,
            friction: 0.5,
            restitution: 0.1,
            autoSleep: false,
            name: 'SphericalPendulum',
        }).body;
        world.addJoint(
            new SphericalJoint(
                new SphericalJointConfig().init(sphericalAnchor, sphericalBody, new Vec3(3.5, 4.4, -2.6))
            )
        );

        // 4. 棱柱关节滑块（沿 X 轴往返）
        const sliderBase = createBoxBody(scene, world, {
            width: 0.4,
            height: 0.4,
            depth: 0.4,
            position: { x: -3.0, y: 1.2, z: -2.6 },
            type: RIGID_BODY_TYPE.STATIC,
            color: anchorColor,
            name: 'SliderBase',
        }).body;
        const slider = createBoxBody(scene, world, {
            width: 0.8,
            height: 0.8,
            depth: 0.8,
            position: { x: -2.0, y: 1.2, z: -2.6 },
            color: new Color3(0.42, 0.85, 0.66),
            density: 1,
            friction: 0,
            restitution: 0,
            autoSleep: false,
            name: 'PrismaticSlider',
        }).body;
        const prismaticConfig = new PrismaticJointConfig().init(
            sliderBase,
            slider,
            new Vec3(-2.0, 1.2, -2.6),
            new Vec3(1, 0, 0)
        );
        prismaticConfig.limitMotor.setLimits(-1.5, 1.5);
        prismaticConfig.limitMotor.setMotor(1.0, 5);
        world.addJoint(new PrismaticJoint(prismaticConfig));

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(0, 3.2, -0.4),
            minDistance: 4,
            maxDistance: 42,
        });
        this.trackDisposer(controls.dispose);
        this.trackHook(attachPhysicsStep(viewport, world));
        this.trackDisposer(createHintOverlay(
            '关节与约束\n' +
            '左侧：3 段旋转关节链（受重力摆动）  右侧：带马达/限位的旋转关节\n' +
            '后方：球关节摆锤与棱柱关节滑块（平移限位 + 马达）'
        ));

        engine.start();
        return engine;
    }
}
