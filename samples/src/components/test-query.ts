import {
    Color3,
    Entity,
    MeshBasicMaterial,
    MeshComponent,
    Ray,
    SphereGeometry as RenderSphereGeometry,
    Vector3,
} from '@fubojiao/render';
import type { Engine } from '@fubojiao/render';
import {
    PreciseRayCaster,
    RIGID_BODY_TYPE,
} from '@fubojiao/physics';
import type { Vec3 as PhysicsVec3 } from '@fubojiao/physics';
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
    normalizeRenderGeometry,
} from '../sample-scene';
import { createSampleWorld } from '../app-services';
import { createDebugLine } from '../debug/physics-debug';

export class TestQuery extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(4.5, 4.8, 9));
        const world = createSampleWorld();

        createGround(scene, world, { width: 24, height: 0.5, depth: 24 });

        createSphereBody(scene, world, {
            radius: 0.75,
            position: { x: 0, y: 1.25, z: 0 },
            type: RIGID_BODY_TYPE.STATIC,
            color: new Color3(0.46, 0.62, 0.96),
            name: 'QuerySphere',
        });
        createBoxBody(scene, world, {
            width: 1.2,
            height: 1.4,
            depth: 1.2,
            position: { x: -2.4, y: 0.7, z: 0.4 },
            type: RIGID_BODY_TYPE.STATIC,
            color: new Color3(0.92, 0.58, 0.34),
            name: 'QueryBoxA',
        });
        createBoxBody(scene, world, {
            width: 1.0,
            height: 1.0,
            depth: 1.0,
            position: { x: 2.2, y: 0.5, z: -1.0 },
            type: RIGID_BODY_TYPE.STATIC,
            color: new Color3(0.36, 0.82, 0.56),
            name: 'QueryBoxB',
        });
        createSphereBody(scene, world, {
            radius: 0.5,
            position: { x: 1.8, y: 4.0, z: 1.6 },
            color: new Color3(0.82, 0.48, 0.96),
            density: 1,
            friction: 0.5,
            restitution: 0.35,
            name: 'QueryDynamicSphere',
        });

        const preciseRayCaster = new PreciseRayCaster(world);

        const markerMaterial = new MeshBasicMaterial({ albedoColor: new Color3(1.0, 0.86, 0.26) });
        const markerEntity = new Entity('RayHitMarker');
        markerEntity.addComponent(new MeshComponent(
            normalizeRenderGeometry(new RenderSphereGeometry({ radius: 0.09, widthSegments: 12, heightSegments: 8 })),
            markerMaterial
        ));
        markerEntity.enabled = false;
        scene.add(markerEntity);

        const debugLine = createDebugLine(scene, 2, 'RayDebugLine');
        debugLine.setSegmentColor(0, new Color3(0.3, 0.86, 1.0));
        debugLine.setSegmentColor(1, new Color3(1.0, 0.62, 0.22));
        debugLine.commitColors();
        this.trackDisposer(debugLine.dispose);

        const ray = new Ray();
        const rayDistance = 80;

        const paintResult = (
            start: { x: number; y: number; z: number },
            end: { x: number; y: number; z: number },
            hit: boolean,
            hitPoint?: PhysicsVec3,
            hitNormal?: PhysicsVec3
        ): void => {
            if (hit && hitPoint && hitNormal) {
                debugLine.setSegment(0, start, { x: hitPoint.x, y: hitPoint.y, z: hitPoint.z });
                debugLine.setSegment(1, { x: hitPoint.x, y: hitPoint.y, z: hitPoint.z }, {
                    x: hitPoint.x + hitNormal.x * 0.8,
                    y: hitPoint.y + hitNormal.y * 0.8,
                    z: hitPoint.z + hitNormal.z * 0.8,
                });
                markerEntity.enabled = true;
                markerEntity.transformComponent.position = new Vector3(hitPoint.x, hitPoint.y, hitPoint.z);
            } else {
                debugLine.setSegment(0, start, end);
                debugLine.setSegment(1, end, end);
                markerEntity.enabled = false;
            }
            debugLine.commitPositions();
        };

        const castFromNdc = (ndcX: number, ndcY: number): void => {
            cameraComponent.createRay(ndcX, ndcY, ray);
            const start = { x: ray.origin.x, y: ray.origin.y, z: ray.origin.z };
            const end = {
                x: start.x + ray.direction.x * rayDistance,
                y: start.y + ray.direction.y * rayDistance,
                z: start.z + ray.direction.z * rayDistance,
            };
            const result = preciseRayCaster.rayCast(start, end);
            paintResult(start, end, result.hit, result.hitPoint, result.hitNormal);
        };

        const onPointerDown = (event: PointerEvent): void => {
            if (event.button !== 0) return;
            const rect = canvas.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;
            const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            const ndcY = 1 - ((event.clientY - rect.top) / rect.height) * 2;
            castFromNdc(ndcX, ndcY);
        };
        canvas.addEventListener('pointerdown', onPointerDown);
        this.trackDisposer(() => canvas.removeEventListener('pointerdown', onPointerDown));

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(0, 1.3, 0),
            minDistance: 4,
            maxDistance: 36,
        });
        this.trackDisposer(controls.dispose);
        this.trackHook(attachPhysicsStep(viewport, world));
        this.loops.push(setInterval(() => castFromNdc(0, 0), 1200));
        this.trackDisposer(createHintOverlay(
            '物理查询（PreciseRayCaster）\n' +
            '点击画面发射射线并高亮命中点与法线；每 1.2 秒从相机中心自动发射一条射线'
        ));

        engine.start();
        return engine;
    }
}
