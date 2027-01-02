import { Color3, Vector3 } from '@fubojiao/render';
import type { Engine } from '@fubojiao/render';
import { RIGID_BODY_TYPE } from '@fubojiao/physics';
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

export class TestKinematicForce extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(0, 5.4, 10.5));
        const world = createSampleWorld();

        createGround(scene, world, { width: 24, height: 0.5, depth: 24 });

        // 1. 运动学平台：由速度驱动往返，顶部箱体靠摩擦被带动
        const platformSpeed = 1.6;
        const platformLimit = 2.1;
        const platform = createBoxBody(scene, world, {
            width: 4.2,
            height: 0.3,
            depth: 2.0,
            position: { x: 0, y: 1.2, z: -2.2 },
            type: RIGID_BODY_TYPE.KINEMATIC,
            linearVelocity: { x: platformSpeed, y: 0, z: 0 },
            friction: 0.9,
            restitution: 0,
            autoSleep: false,
            color: new Color3(0.34, 0.6, 0.92),
            name: 'KinematicPlatform',
        }).body;

        createBoxBody(scene, world, {
            width: 0.8,
            height: 0.8,
            depth: 0.8,
            position: { x: -1.0, y: 1.8, z: -2.2 },
            friction: 0.85,
            restitution: 0.1,
            autoSleep: false,
            color: new Color3(0.94, 0.66, 0.36),
            name: 'RiderCrateA',
        });
        createBoxBody(scene, world, {
            width: 0.7,
            height: 0.7,
            depth: 0.7,
            position: { x: 0.6, y: 1.75, z: -2.2 },
            friction: 0.85,
            restitution: 0.1,
            autoSleep: false,
            color: new Color3(0.42, 0.86, 0.62),
            name: 'RiderCrateB',
        });

        // 2. 弹簧力小球：每步 applyForceToCenter
        const springCenterZ = 2.6;
        const springSphere = createSphereBody(scene, world, {
            radius: 0.5,
            position: { x: 0, y: 0.55, z: springCenterZ },
            linearVelocity: { x: 1.8, y: 0, z: 0 },
            friction: 0.25,
            restitution: 0.2,
            linearDamping: 0.1,
            angularDamping: 0.2,
            autoSleep: false,
            color: new Color3(0.76, 0.5, 0.98),
            name: 'SpringSphere',
        }).body;

        // 3. 周期冲量箱体：定时 applyLinearImpulse 起跳
        const jumpBox = createBoxBody(scene, world, {
            width: 0.8,
            height: 0.8,
            depth: 0.8,
            position: { x: 2.7, y: 0.4, z: 2.4 },
            friction: 0.5,
            restitution: 0.1,
            autoSleep: false,
            color: new Color3(0.94, 0.45, 0.45),
            name: 'ImpulseCrate',
        }).body;

        // 4. 零重力悬浮长条：持续 applyTorque 绕 Y 轴旋转
        const spinner = createBoxBody(scene, world, {
            width: 1.9,
            height: 0.22,
            depth: 0.22,
            position: { x: 0, y: 4.2, z: -0.4 },
            angularDamping: 0.4,
            autoSleep: false,
            color: new Color3(0.96, 0.84, 0.3),
            name: 'FloatingSpinner',
        }).body;
        spinner.gravityScale = 0;

        const position = { x: 0, y: 0, z: 0 };
        const velocity = { x: 0, y: 0, z: 0 };
        let jumpTimer = 0;
        let jumpQueued = false;

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(0, 1.9, 0),
            minDistance: 4,
            maxDistance: 42,
        });
        this.trackDisposer(controls.dispose);
        this.trackHook(attachPhysicsStep(viewport, world, {
            onBeforeStep: () => {
                springSphere.getPositionTo(position);
                springSphere.getLinearVelocityTo(velocity);
                springSphere.applyForceToCenter({
                    x: -2.4 * position.x - 0.6 * velocity.x,
                    y: 0,
                    z: -2.4 * (position.z - springCenterZ) - 0.6 * velocity.z,
                });
                if (jumpQueued) {
                    jumpBox.applyLinearImpulse({ x: 0, y: jumpBox.mass * 4.5, z: 0 });
                    jumpQueued = false;
                }
                spinner.applyTorque({ x: 0, y: 2.2, z: 0 });
            },
            onStep: (dt) => {
                platform.getPositionTo(position);
                if (position.x > platformLimit) {
                    platform.setLinearVelocity({ x: -platformSpeed, y: 0, z: 0 });
                } else if (position.x < -platformLimit) {
                    platform.setLinearVelocity({ x: platformSpeed, y: 0, z: 0 });
                }
                jumpTimer += dt;
                if (jumpTimer >= 1.8) {
                    jumpTimer = 0;
                    jumpQueued = true;
                }
            },
        }));
        this.trackDisposer(createHintOverlay(
            '运动学刚体与施力 API\n' +
            '前方：KINEMATIC 平台由速度驱动往返，顶部箱体靠摩擦被带动\n' +
            '右前：弹簧力小球（每步 applyForceToCenter）  右侧：周期起跳箱（applyLinearImpulse）\n' +
            '上方：零重力悬浮长条（持续 applyTorque 旋转）'
        ));

        engine.start();
        return engine;
    }
}
