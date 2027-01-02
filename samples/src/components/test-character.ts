import {
    CapsuleGeometry as RenderCapsuleGeometry,
    Color3,
    Entity,
    MeshComponent,
    Vector3,
} from '@fubojiao/render';
import type { Engine } from '@fubojiao/render';
import {
    CharacterController,
    RIGID_BODY_TYPE,
    RigidBody,
    RigidBodyConfig,
    Shape,
    ShapeConfig,
    TerrainGeometry,
    Vec3,
} from '@fubojiao/physics';
import { TestClass } from './test-class';
import { attachOrbitControls } from '../sample-controls';
import { attachPhysicsStep } from '../physics-bridge';
import {
    createHintOverlay,
    createSampleEngine,
    createSampleScene,
    createStandardMaterial,
    normalizeRenderGeometry,
} from '../sample-scene';
import { createSampleWorld } from '../app-services';
import { createTerrainMeshEntity } from '../debug/terrain-mesh';

const TERRAIN_SIZE = 24;
const TERRAIN_SEGMENTS = 24;
const CAPSULE_RADIUS = 0.4;
const CAPSULE_HALF_HEIGHT = 0.6;

function baseHeight(localX: number, localZ: number): number {
    return 0.25 * Math.sin(localX * 0.4) * Math.cos(localZ * 0.4)
        + 0.12 * Math.sin(localZ * 0.55);
}

export class TestCharacter extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(0, 5.5, 10));
        const world = createSampleWorld();

        const n = TERRAIN_SEGMENTS;
        const step = TERRAIN_SIZE / n;
        const half = TERRAIN_SIZE / 2;
        const heights = new Float64Array((n + 1) * (n + 1));
        for (let x = 0; x <= n; x++) {
            for (let z = 0; z <= n; z++) {
                const lx = -half + x * step;
                const lz = -half + z * step;
                heights[x * (n + 1) + z] = baseHeight(lx, lz);
            }
        }

        const terrain = new TerrainGeometry(TERRAIN_SIZE, TERRAIN_SIZE, n, n, heights);
        const terrainBody = new RigidBody(new RigidBodyConfig({
            type: RIGID_BODY_TYPE.STATIC,
            position: new Vec3(0, 0, 0),
            name: 'CharacterTerrain',
        }));
        terrainBody.addShape(new Shape(new ShapeConfig({
            geometry: terrain,
            friction: 0.8,
            restitution: 0,
        })));
        world.addRigidBody(terrainBody);
        createTerrainMeshEntity(scene, terrain);

        const characterEntity = new Entity('Character');
        characterEntity.addComponent(new MeshComponent(
            normalizeRenderGeometry(new RenderCapsuleGeometry({
                radius: CAPSULE_RADIUS,
                height: (CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS) * 2,
                radialSegments: 20,
                capSegments: 10,
            })),
            createStandardMaterial(new Color3(0.3, 0.72, 1.0), { roughness: 0.4 })
        ));
        scene.add(characterEntity);

        const startX = 0;
        const startZ = 0;
        const startY = terrain.sampleHeightLocal(startX, startZ) + CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS + 0.4;

        const character = new CharacterController({
            physicsWorld: world,
            characterPosition: { x: startX, y: startY, z: startZ },
            capsuleRadius: CAPSULE_RADIUS,
            capsuleHalfHeight: CAPSULE_HALF_HEIGHT,
            moveSpeed: 5.5,
            jumpForce: 5.5,
            maxSlopeAngle: 50,
            transformTarget: {
                position: characterEntity.position,
                quaternion: characterEntity.rotation,
            },
            listener: {
                onJump: () => console.info('[character] jump'),
                onLand: (event) => console.info('[character] land', event.impactSpeed.toFixed(2)),
            },
            name: 'CharacterController',
        });
        this.trackDisposer(() => character.dispose());

        const keys = new Set<string>();
        const onKeyDown = (event: KeyboardEvent) => {
            keys.add(event.code);
            if (event.code === 'Space') {
                event.preventDefault();
                character.jump();
            }
        };
        const onKeyUp = (event: KeyboardEvent) => {
            keys.delete(event.code);
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        this.trackDisposer(() => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        });

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(startX, startY + 0.2, startZ),
            minDistance: 4,
            maxDistance: 24,
        });
        this.trackDisposer(controls.dispose);

        const position = { x: startX, y: startY, z: startZ };
        const track = (): void => {
            character.getPositionTo(position);
            controls.controls.target.x = position.x;
            controls.controls.target.y = position.y + 0.4;
            controls.controls.target.z = position.z;
        };

        const applyInput = (): void => {
            const forward = keys.has('KeyW') || keys.has('ArrowUp');
            const backward = keys.has('KeyS') || keys.has('ArrowDown');
            const left = keys.has('KeyA') || keys.has('ArrowLeft');
            const right = keys.has('KeyD') || keys.has('ArrowRight');
            const x = (right ? 1 : 0) - (left ? 1 : 0);
            const z = (backward ? 1 : 0) - (forward ? 1 : 0);
            const length = Math.hypot(x, z);
            if (length > 0) {
                character.move(1, { x: x / length, y: 0, z: z / length });
            } else {
                character.stop();
            }
        };

        this.trackHook(attachPhysicsStep(viewport, world, {
            onBeforeStep: applyInput,
            onStep: (dt) => {
                character.update(dt);
                track();
            },
        }));
        this.trackDisposer(createHintOverlay(
            '角色控制器（CharacterController）\n' +
            'W/A/S/D 或方向键移动，空格跳跃；相机跟随角色（可拖拽旋转 / 滚轮缩放）'
        ));

        engine.start();
        return engine;
    }
}
