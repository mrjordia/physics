import { Color3, Vector3 } from '@fubojiao/render';
import type { Engine, MeshStandardMaterial } from '@fubojiao/render';
import { ContactCallback } from '@fubojiao/physics';
import type { Contact } from '@fubojiao/physics';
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
    createStandardMaterial,
} from '../sample-scene';
import { createSampleWorld } from '../app-services';

const GROUP_GROUND = 0x1;
const GROUP_SOLID = 0x2;
const GROUP_GHOST = 0x4;
const MASK_GROUND = GROUP_GROUND | GROUP_SOLID | GROUP_GHOST;
const MASK_SOLID = GROUP_GROUND | GROUP_SOLID;
const MASK_GHOST = GROUP_GROUND | GROUP_GHOST;

class HighlightContactCallback extends ContactCallback {
    private _contactCount = 0;

    constructor(
        private readonly material: MeshStandardMaterial,
        private readonly normalColor: Color3,
        private readonly highlightColor: Color3
    ) {
        super();
    }

    public beginContact(_contact: Contact): void {
        this._contactCount++;
        this.material.albedoColor = this.highlightColor;
    }

    public preSolve(_contact: Contact): void {
    }

    public postSolve(_contact: Contact): void {
    }

    public endContact(_contact: Contact): void {
        this._contactCount = Math.max(0, this._contactCount - 1);
        if (this._contactCount === 0) {
            this.material.albedoColor = this.normalColor;
        }
    }
}

export class TestContactFilter extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(0, 5.5, 11));
        const world = createSampleWorld();

        createGround(scene, world, {
            width: 24,
            height: 0.5,
            depth: 24,
            collisionGroup: GROUP_GROUND,
            collisionMask: MASK_GROUND,
        });

        const solidColor = new Color3(0.96, 0.56, 0.3);
        const solidHighlight = new Color3(1.0, 0.93, 0.55);
        const solidMaterial = createStandardMaterial(solidColor);
        const solidCallback = new HighlightContactCallback(solidMaterial, solidColor, solidHighlight);

        createBoxBody(scene, world, {
            width: 1.2,
            height: 1.2,
            depth: 1.2,
            position: { x: -1.2, y: 3.2, z: 0 },
            color: solidColor,
            material: solidMaterial,
            density: 1,
            friction: 0.7,
            restitution: 0.2,
            collisionGroup: GROUP_SOLID,
            collisionMask: MASK_SOLID,
            contactCallback: solidCallback,
            name: 'SolidBox',
        });

        const solidSphereMaterial = createStandardMaterial(solidColor);
        const solidSphereCallback = new HighlightContactCallback(solidSphereMaterial, solidColor, solidHighlight);
        createSphereBody(scene, world, {
            radius: 0.6,
            position: { x: 1.2, y: 6.2, z: 0 },
            color: solidColor,
            material: solidSphereMaterial,
            density: 1,
            friction: 0.6,
            restitution: 0.35,
            collisionGroup: GROUP_SOLID,
            collisionMask: MASK_SOLID,
            contactCallback: solidSphereCallback,
            name: 'SolidSphere',
        });

        const ghostColor = new Color3(0.62, 0.48, 0.98);
        const ghostMaterial = createStandardMaterial(ghostColor, { opacity: 0.42, transparent: true });
        createSphereBody(scene, world, {
            radius: 0.45,
            position: { x: -1.2, y: 6.2, z: 0 },
            color: ghostColor,
            material: ghostMaterial,
            density: 1,
            friction: 0.6,
            restitution: 0.3,
            collisionGroup: GROUP_GHOST,
            collisionMask: MASK_GHOST,
            name: 'GhostSphere',
        });

        const ghostBoxMaterial = createStandardMaterial(ghostColor, { opacity: 0.42, transparent: true });
        createBoxBody(scene, world, {
            width: 0.95,
            height: 0.95,
            depth: 0.95,
            position: { x: 1.2, y: 3.0, z: 0 },
            color: ghostColor,
            material: ghostBoxMaterial,
            density: 1,
            friction: 0.6,
            restitution: 0.15,
            collisionGroup: GROUP_GHOST,
            collisionMask: MASK_GHOST,
            name: 'GhostBox',
        });

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(0, 2.2, 0),
            minDistance: 4,
            maxDistance: 40,
        });
        this.trackDisposer(controls.dispose);
        this.trackHook(attachPhysicsStep(viewport, world));
        this.trackDisposer(createHintOverlay(
            '接触事件与碰撞过滤\n' +
            '橙色 SOLID 组（mask=ground|solid）：与地面和其他 SOLID 接触时高亮\n' +
            '紫色半透明 GHOST 组（mask=ground|ghost）：穿过 SOLID，只与地面和同组碰撞'
        ));

        engine.start();
        return engine;
    }
}
