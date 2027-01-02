import { Color3, Vector3 } from '@fubojiao/render';
import type { Engine } from '@fubojiao/render';
import {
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
    createBoxBody,
    createHintOverlay,
    createSampleEngine,
    createSampleScene,
    createSphereBody,
} from '../sample-scene';
import { createSampleWorld } from '../app-services';
import { createTerrainMeshEntity } from '../debug/terrain-mesh';

const TERRAIN_SIZE = 20;
const TERRAIN_SEGMENTS = 32;

function baseHeight(localX: number, localZ: number): number {
    return 0.5 * Math.sin(localX * 0.45) * Math.cos(localZ * 0.45)
        + 0.25 * Math.sin(localX * 0.2 + localZ * 0.3);
}

export class TestTerrain extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(0, 8, 14));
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
            name: 'TerrainBody',
        }));
        terrainBody.addShape(new Shape(new ShapeConfig({
            geometry: terrain,
            friction: 0.7,
            restitution: 0.1,
        })));
        world.addRigidBody(terrainBody);

        let terrainEntity = createTerrainMeshEntity(scene, terrain).entity;

        const sphereColors = [
            new Color3(0.95, 0.55, 0.32),
            new Color3(0.36, 0.58, 0.98),
            new Color3(0.36, 0.82, 0.55),
            new Color3(0.76, 0.48, 0.96),
            new Color3(0.96, 0.82, 0.3),
        ];
        for (let i = 0; i < 6; i++) {
            const x = -5 + i * 2;
            const z = -2 + (i % 2) * 2;
            const y = terrain.sampleHeightLocal(x, z) + 3 + (i % 3) * 0.8;
            createSphereBody(scene, world, {
                radius: 0.35 + (i % 2) * 0.12,
                position: { x, y, z },
                color: sphereColors[i % sphereColors.length],
                density: 1,
                friction: 0.65,
                restitution: 0.2,
                name: `TerrainSphere${i}`,
            });
        }
        for (let i = 0; i < 4; i++) {
            const x = -4 + i * 2.6;
            const z = 3;
            const y = terrain.sampleHeightLocal(x, z) + 3.5 + (i % 2) * 0.6;
            createBoxBody(scene, world, {
                width: 0.85,
                height: 0.85,
                depth: 0.85,
                position: { x, y, z },
                color: new Color3(0.82, 0.58, 0.42),
                density: 1,
                friction: 0.6,
                restitution: 0.15,
                name: `TerrainBox${i}`,
            });
        }

        let phase = 1;
        this.loops.push(setInterval(() => {
            phase = -phase;
            for (let x = 0; x <= n; x++) {
                for (let z = 0; z <= n; z++) {
                    const lx = -half + x * step;
                    const lz = -half + z * step;
                    const bump = phase * 1.2 * Math.exp(-(lx * lx + lz * lz) / 6);
                    terrain.updateHeight(x, z, baseHeight(lx, lz) + bump);
                }
            }
            scene.remove(terrainEntity);
            terrainEntity = createTerrainMeshEntity(scene, terrain).entity;
        }, 2500));

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(0, 0.6, 0),
            minDistance: 5,
            maxDistance: 48,
        });
        this.trackDisposer(controls.dispose);
        this.trackHook(attachPhysicsStep(viewport, world));
        this.trackDisposer(createHintOverlay(
            '高度场地形（TerrainGeometry）\n' +
            '球体与盒体在坡面滚动；每 2.5 秒通过 updateHeight 动态抬升/回落中央地形'
        ));

        engine.start();
        return engine;
    }
}
